import MediaContainer from "@/components/MediaContainer";
import TitleContainer from "@/components/TitleContainer";
import { PollType } from "@/utils/types";
import { useNavigation } from "expo-router";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import GenericButton from "@/components/GenericButton";
import { routerPathnames } from "@/utils/constants/routes";
import { resetToPath } from "@/utils/helpers/navigationDispatch";
import { CreatePollParams, UploadError } from "@/api/client";
import { useToast } from "@/context/ToastContext";
import { useCreatePoll, useUploadMedia } from "@/api/queries/usePollQueries";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/api/queries/queryKeys";
import { useAuthContext } from "@/context/AuthContext";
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

// Convert file URI to base64
const uriToBase64 = async (uri: string, mimeType: string): Promise<string> => {
  try {
    // Read file as base64 using expo-file-system
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    // Return with data URI prefix
    return `data:${mimeType};base64,${base64}`;
  } catch (error) {
    console.error('Error reading file:', uri, error);
    throw error;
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
        // Silently ignore cleanup errors
        console.warn('Failed to cleanup temp file:', filePath, error);
      }
    })
  );
};

export default function PreviewComponent({ params }: any) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { showToast, updateToast, hideToast } = useToast();
  const { reloadUser, userData } = useAuthContext();
  const queryClient = useQueryClient();

  // TanStack Query mutations
  const uploadMediaMutation = useUploadMedia();
  const createPollMutation = useCreatePoll();

  // Local media passed from AddContent
  const localMedia = JSON.parse(params.media as string);

  // Display purposes
  const displayMedia = localMedia.map((mediaItem: any) => {
    return {
      uri: mediaItem.uri,
      type: mediaItem.type,
    };
  });

  // Calculate display title with fallback (moved up so it's available in handlePress)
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

    // Navigate immediately - don't wait for upload
    resetToPath(navigation, routerPathnames.profile);

    // Show persistent toast with initial progress
    showToast(`${t("uploading")} 0%`, { persistent: true, variant: "info" });

    // Run upload in background
    (async () => {
      // Track temp files to cleanup after upload
      const tempFilesToCleanup: string[] = [];

      try {
        // Track progress for each file
        const fileProgressRef = new Array(localMedia.length).fill(0);
        const updateAggregateProgress = () => {
          const total = fileProgressRef.reduce((a, b) => a + b, 0);
          const aggregate = Math.round(total / localMedia.length);
          if (aggregate < 100) {
            updateToast(`${t("uploading")} ${aggregate}%`);
          } else {
            updateToast(t("processing"));
          }
        };

        // Parse goProfileAllowed from params (string 'true'/'false')
        const goProfileAllowed = params.goProfileAllowed !== 'false';

        // Upload all media files
        const uploadedMedia = await Promise.all(
          localMedia.map(async (mediaItem: any, index: number) => {
            // Compress images before upload
            let processedUri = mediaItem.uri;
            let mimeType = mediaItem.mimeType || (mediaItem.type === 'video' ? 'video/mp4' : 'image/jpeg');

            if (mediaItem.type !== 'video') {
              // Convert to WebP format
              processedUri = await convertToWebP(mediaItem.uri);
              mimeType = 'image/webp';
              // Track temp file for cleanup (only if different from original)
              if (processedUri !== mediaItem.uri) {
                tempFilesToCleanup.push(processedUri);
              }
            } else {
              // Compress video before upload
              processedUri = await compressVideo(mediaItem.uri);
              // Track temp file for cleanup (only if different from original)
              if (processedUri !== mediaItem.uri) {
                tempFilesToCleanup.push(processedUri);
              }
            }

            const base64WithPrefix = await uriToBase64(processedUri, mimeType);

            const uploadResult = await uploadMediaMutation.mutateAsync({
              base64Image: base64WithPrefix,
              onProgress: (progress) => {
                fileProgressRef[index] = progress;
                updateAggregateProgress();
              }
            });

            // For videos: use optimizedUrl if available (pre-generated eager transformation)
            // This prevents on-demand transformations and uses Cloudinary cache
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

        // Cleanup temp files immediately after upload to release memory
        await cleanupTempFiles(tempFilesToCleanup);

        // Create the poll
        const pollData: CreatePollParams = {
          type: pollTypeToBackend(params.type as PollType),
          title: displayTitle || undefined,
          commentsAllowed: true,
          goProfileAllowed,
          media: uploadedMedia,
        };

        const newPoll = await createPollMutation.mutateAsync(pollData);

        // Force refetch profile polls to ensure new poll is visible
        // Use refetchQueries instead of invalidateQueries for guaranteed refetch
        await queryClient.refetchQueries({ queryKey: queryKeys.polls.byUser(newPoll.creatorId) });

        // For competition polls, the creatorId is the original creator, not the joining user
        // So we also need to refetch the current user's polls if they differ
        if (userData?.id && userData.id !== newPoll.creatorId) {
          await queryClient.refetchQueries({ queryKey: queryKeys.polls.byUser(userData.id) });
        }

        // Reload user in background
        reloadUser();

        // Cleanup react-native-video-trim temp files to prevent memory leaks
        try {
          const deletedCount = await cleanVideoTrimFiles();
          console.log(`Video trim cleanup: deleted ${deletedCount} temp files`);
        } catch (cleanupError) {
          console.warn('Video trim cleanup error:', cleanupError);
        }

        // Hide toast - profile now shows the new poll
        hideToast();
      } catch (error) {
        console.error("Error creating poll:", error);

        // Cleanup temp files even on error
        await cleanupTempFiles(tempFilesToCleanup);

        // Also cleanup react-native-video-trim temp files
        try {
          await cleanVideoTrimFiles();
        } catch (cleanupError) {
          // Ignore cleanup errors in error handler
        }

        // Handle upload errors
        const errorCodeToI18nKey: Record<string, string> = {
          'VIDEO_TOO_LONG': 'videoTimeLimitError',
          'VIDEO_TOO_LARGE': 'videoSizeLimitError',
          'IMAGE_TOO_LARGE': 'photoSizeLimitError',
          'INVALID_FORMAT': 'invalidFormatError',
          'UPLOAD_FAILED': 'uploadFailedError',
          'TIMEOUT_ERROR': 'uploadTimeoutError',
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
