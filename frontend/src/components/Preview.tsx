import MediaContainer from "@/components/MediaContainer";
import TitleContainer from "@/components/TitleContainer";
import { PollType } from "@/utils/types";
import { useNavigation } from "expo-router";
import { View, AppState, AppStateStatus } from "react-native";
import { useTranslation } from "react-i18next";
import GenericButton from "@/components/GenericButton";
import { routerPathnames } from "@/utils/constants/routes";
import { resetToPath } from "@/utils/helpers/navigationDispatch";
import { CreatePollParams, UploadError, UploadMediaProcessingResult, MediaStatusResult, checkMediaStatus } from "@/api/client";
import { useToast } from "@/context/ToastContext";
import { useCreatePoll, useUploadMedia } from "@/api/queries/usePollQueries";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/api/queries/queryKeys";
import { useAuthContext } from "@/context/AuthContext";
import { useSocket } from "@/context/SocketContext";
import { Image } from "expo-image";
import { convertToWebP } from "@/utils/imageUtils";
import { compressVideo } from "@/utils/videoCompressor";
import * as FileSystem from "expo-file-system/legacy";
import { cleanFiles as cleanVideoTrimFiles } from 'react-native-video-trim';

// Map frontend PollType to backend PollType
const pollTypeToBackend = (type: PollType): CreatePollParams['type'] => {
  switch (type) {
    case PollType.HotOrNot:
      return 'HOT_OR_NOT';
    case PollType.BestPiece:
      return 'BEST_PIECE';
    case PollType.RateIt:
      return 'RATE_IT';
    case PollType.Competition:
      return 'COMPETITION';
    default:
      return 'HOT_OR_NOT';
  }
};

// Cleanup temporary files to release memory
const cleanupTempFiles = async (filePaths: string[]): Promise<void> => {
  await Promise.all(
    filePaths.map(async (filePath) => {
      try {
        const fileInfo = await FileSystem.getInfoAsync(filePath);
        if (fileInfo.exists) {
          await FileSystem.deleteAsync(filePath, { idempotent: true });
        }
      } catch (error) {
        console.warn('Failed to cleanup temp file:', filePath, error);
      }
    })
  );
};

/** Helper: check if upload result is an async processing response */
function isProcessingResult(result: any): result is UploadMediaProcessingResult {
  return result && result.status === 'processing' && result.mediaId;
}

/**
 * Wait for video processing via Socket.IO with fallback recovery.
 *
 * Strategy:
 * 1. PRIMARY: Listen for `media:processed` socket event
 * 2. FALLBACK (socket disconnect): Single HTTP check when socket reconnects
 * 3. FALLBACK (app backgrounded): Single HTTP check when app returns to foreground
 * 4. TIMEOUT: 60s hard limit
 */
function waitForMediaProcessed(
  socket: any,
  mediaId: string,
  timeoutMs: number = 60000
): Promise<MediaStatusResult> {
  return new Promise((resolve, reject) => {
    let resolved = false;

    const cleanup = () => {
      resolved = true;
      clearTimeout(timeout);
      socket?.off('media:processed', socketHandler);
      socket?.off('connect', reconnectHandler);
      appStateSubscription?.remove();
    };

    // ─── 1. Socket listener (primary) ───
    const socketHandler = (data: MediaStatusResult & { mediaId: string }) => {
      if (resolved || data.mediaId !== mediaId) return;
      cleanup();

      if (data.status === 'ready') {
        resolve(data);
      } else {
        reject(new UploadError('Video processing failed', 'PROCESSING_FAILED'));
      }
    };

    socket?.on('media:processed', socketHandler);

    // ─── 2. Socket reconnect fallback ───
    // If socket disconnects and reconnects, the event may have been emitted
    // while we were disconnected → do a single HTTP recovery check
    const reconnectHandler = async () => {
      if (resolved) return;
      console.log('[VideoProcessing] Socket reconnected, checking status via HTTP...');
      try {
        const result = await checkMediaStatus(mediaId);
        if (resolved) return;

        if (result.status === 'ready') {
          cleanup();
          resolve(result);
        } else if (result.status === 'failed') {
          cleanup();
          reject(new UploadError('Video processing failed', 'PROCESSING_FAILED'));
        }
        // If still 'processing', stay listening on socket
      } catch (err) {
        console.warn('[VideoProcessing] Recovery check failed:', err);
        // Don't reject — keep waiting for socket event
      }
    };

    socket?.on('connect', reconnectHandler);

    // ─── 3. App foreground fallback ───
    // If app was backgrounded, socket might have missed the event
    const appStateSubscription = AppState.addEventListener('change', async (nextState: AppStateStatus) => {
      if (resolved) return;
      if (nextState === 'active') {
        console.log('[VideoProcessing] App returned to foreground, checking status via HTTP...');
        try {
          const result = await checkMediaStatus(mediaId);
          if (resolved) return;

          if (result.status === 'ready') {
            cleanup();
            resolve(result);
          } else if (result.status === 'failed') {
            cleanup();
            reject(new UploadError('Video processing failed', 'PROCESSING_FAILED'));
          }
          // If still 'processing', stay listening on socket
        } catch (err) {
          console.warn('[VideoProcessing] Foreground recovery check failed:', err);
        }
      }
    });

    // ─── 4. Timeout ───
    const timeout = setTimeout(() => {
      if (resolved) return;
      cleanup();
      reject(new UploadError('Video processing timed out', 'PROCESSING_TIMEOUT'));
    }, timeoutMs);
  });
}

export default function PreviewComponent({ params }: any) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { showToast, updateToast, hideToast } = useToast();
  const { reloadUser, userData } = useAuthContext();
  const { socket } = useSocket();
  const queryClient = useQueryClient();

  // TanStack Query mutations
  const uploadMediaMutation = useUploadMedia();
  const createPollMutation = useCreatePoll();

  // Local media passed from AddContent
  const localMedia = JSON.parse(params.media as string);

  // Display purposes
  const displayMedia = localMedia.map((mediaItem: any) => ({
    uri: mediaItem.uri,
    type: mediaItem.type,
  }));

  // Calculate display title with fallback
  let displayTitle = params.title;
  if (!displayTitle) {
    switch (params.type) {
      case PollType.HotOrNot:
        displayTitle = t("hotOrNot");
        break;
      case PollType.BestPiece:
        displayTitle = t("bestPiece");
        break;
      case PollType.RateIt:
        displayTitle = t("rateIt");
        break;
      case PollType.Competition:
        displayTitle = t("rankStyles");
        break;
    }
  }

  const handlePress = () => {
    // Clear memory cache to release local video thumbnails
    Image.clearMemoryCache();

    // Navigate immediately — don't wait for upload
    resetToPath(navigation, routerPathnames.profile);

    // Show persistent toast
    showToast(`${t("uploading")} 0%`, { persistent: true, variant: "info" });

    // Run upload in background
    (async () => {
      const tempFilesToCleanup: string[] = [];

      try {
        // Track progress for each file
        const fileProgressRef = new Array(localMedia.length).fill(0);
        const updateAggregateProgress = () => {
          const total = fileProgressRef.reduce((a: number, b: number) => a + b, 0);
          const aggregate = Math.round(total / localMedia.length);
          if (aggregate < 100) {
            updateToast(`${t("uploading")} ${aggregate}%`);
          }
        };

        const goProfileAllowed = params.goProfileAllowed !== 'false';

        // Upload all media files
        const uploadedMedia = await Promise.all(
          localMedia.map(async (mediaItem: any, index: number) => {
            let processedUri = mediaItem.uri;
            let mimeType = mediaItem.mimeType || (mediaItem.type === 'video' ? 'video/mp4' : 'image/jpeg');

            if (mediaItem.type !== 'video') {
              processedUri = await convertToWebP(mediaItem.uri);
              mimeType = 'image/webp';
              if (processedUri !== mediaItem.uri) {
                tempFilesToCleanup.push(processedUri);
              }
            } else {
              processedUri = await compressVideo(mediaItem.uri);
              if (processedUri !== mediaItem.uri) {
                tempFilesToCleanup.push(processedUri);
              }
            }

            const uploadResult = await uploadMediaMutation.mutateAsync({
              fileUri: processedUri,
              mimeType,
              onProgress: (progress) => {
                fileProgressRef[index] = progress;
                updateAggregateProgress();
              }
            });

            // ───── VIDEO: Wait for async processing ─────
            if (isProcessingResult(uploadResult)) {
              // Show "Processing..." toast while background worker handles video
              updateToast(t("processing"));

              if (!socket) {
                throw new UploadError('Socket not connected', 'PROCESSING_FAILED');
              }

              const processingResult = await waitForMediaProcessed(
                socket,
                uploadResult.mediaId
              );

              return {
                url: processingResult.url!,
                type: 'VIDEO' as const,
                order: index,
                userId: mediaItem.userId,
                goProfileAllowed,
                thumbnail: processingResult.thumbnailUrl,
              };
            }

            // ───── IMAGE: Sync result ─────
            const mediaUrl = mediaItem.type === 'video' && uploadResult.optimizedUrl
              ? uploadResult.optimizedUrl
              : uploadResult.url;

            return {
              url: mediaUrl,
              type: mediaItem.type === 'video' ? 'VIDEO' : 'IMAGE' as const,
              order: index,
              userId: mediaItem.userId,
              goProfileAllowed,
              thumbnail: uploadResult.thumbnailUrl,
            };
          })
        );

        await cleanupTempFiles(tempFilesToCleanup);

        // Create the poll
        updateToast(t("creating"));

        const pollData: CreatePollParams = {
          type: pollTypeToBackend(params.type as PollType),
          title: displayTitle || undefined,
          commentsAllowed: true,
          goProfileAllowed,
          media: uploadedMedia,
        };

        const newPoll = await createPollMutation.mutateAsync(pollData);

        await queryClient.refetchQueries({ queryKey: queryKeys.polls.byUser(newPoll.creatorId) });

        if (userData?.id && userData.id !== newPoll.creatorId) {
          await queryClient.refetchQueries({ queryKey: queryKeys.polls.byUser(userData.id) });
        }

        reloadUser();

        try {
          const deletedCount = await cleanVideoTrimFiles();
          console.log(`Video trim cleanup: deleted ${deletedCount} temp files`);
        } catch (cleanupError) {
          console.warn('Video trim cleanup error:', cleanupError);
        }

        hideToast();
      } catch (error) {
        console.error("Error creating poll:", error);

        await cleanupTempFiles(tempFilesToCleanup);

        try {
          await cleanVideoTrimFiles();
        } catch (cleanupError) {
          // Ignore
        }

        const errorCodeToI18nKey: Record<string, string> = {
          'VIDEO_TOO_LONG': 'videoTimeLimitError',
          'VIDEO_TOO_LARGE': 'videoSizeLimitError',
          'IMAGE_TOO_LARGE': 'photoSizeLimitError',
          'INVALID_FORMAT': 'invalidFormatError',
          'UPLOAD_FAILED': 'uploadFailedError',
          'TIMEOUT_ERROR': 'uploadTimeoutError',
          'PROCESSING_FAILED': 'videoProcessingError',
          'PROCESSING_TIMEOUT': 'uploadTimeoutError',
        };

        hideToast();

        if (error instanceof UploadError && error.errorCode) {
          const i18nKey = errorCodeToI18nKey[error.errorCode];
          if (i18nKey) {
            showToast(t(i18nKey), { variant: "error" });
            return;
          }
        }

        showToast(t("pollCreatedError"), { variant: "error" });
      }
    })();
  };

  return (
    <View>
      <TitleContainer title={displayTitle} pollType={params.type as PollType} />
      <MediaContainer
        medias={displayMedia}
        isVoted={true}
      />
      <GenericButton
        handlePress={handlePress}
        text={t("createThePoll")}
      />
    </View>
  );
}
