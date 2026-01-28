import MediaContainer from "@/components/MediaContainer";
import { useState } from "react";
import TitleContainer from "@/components/TitleContainer";
import { PollType } from "@/utils/types";
import { useNavigation } from "expo-router";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import GenericButton from "@/components/GenericButton";
import { routerPathnames } from "@/utils/constants/routes";
import { resetToPath } from "@/utils/helpers/navigationDispatch";
import { CreatePollParams } from "@/api/client";
import { useToast } from "@/context/ToastContext";
import { useCreatePoll, useUploadMedia } from "@/api/queries/usePollQueries";
import { useAuthContext } from "@/context/AuthContext";
import { Text } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";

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
  const response = await fetch(uri);
  // Fetch blob and read as base64
  const blob = await response.blob();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export default function PreviewComponent({ params }: any) {
  const { t } = useTranslation();
  const text = useThemeColor("text");
  const navigation = useNavigation();
  const { showToast } = useToast();
  const { reloadUser } = useAuthContext();

  // TanStack Query mutations
  const uploadMediaMutation = useUploadMedia();
  const createPollMutation = useCreatePoll();
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isLoading = isSubmitting || isSuccess;

  // Local media passed from AddContent
  const localMedia = JSON.parse(params.media as string);

  // Display purposes
  const displayMedia = localMedia.map((mediaItem: any) => {
    return {
      uri: mediaItem.uri,
      type: mediaItem.type,
    };
  });

  const [uploadProgress, setUploadProgress] = useState(0);

  const handlePress = async () => {
    try {
      setIsSubmitting(true);
      setUploadProgress(0); // Reset progress

      // Track progress for each file
      const fileProgressRef = new Array(localMedia.length).fill(0);
      const updateAggregateProgress = () => {
        const total = fileProgressRef.reduce((a, b) => a + b, 0);
        const aggregate = Math.round(total / localMedia.length);
        setUploadProgress(aggregate);
      };

      // Parse goProfileAllowed from params (string 'true'/'false')
      const goProfileAllowed = params.goProfileAllowed !== 'false';

      // Upload all media files first
      const uploadedMedia = await Promise.all(
        localMedia.map(async (mediaItem: any, index: number) => {
          // Determine mime type
          const mimeType = mediaItem.type === 'video' ? 'video/mp4' : 'image/jpeg';

          // Convert to base64
          const base64WithPrefix = await uriToBase64(mediaItem.uri, mimeType);

          // Upload to server using mutation
          const uploadResult = await uploadMediaMutation.mutateAsync({
            base64Image: base64WithPrefix,
            onProgress: (progress) => {
              fileProgressRef[index] = progress;
              updateAggregateProgress();
            }
          });

          return {
            url: uploadResult.url,
            type: mediaItem.type === 'video' ? 'VIDEO' : 'IMAGE' as const,
            order: index,
            userId: mediaItem.userId, // preserve userId if present
            goProfileAllowed, // Add goProfileAllowed to media for competition
          };
        })
      );

      // Create the poll using mutation
      // We use the computed displayTitle, unless it's a Competition which might allow empty title intentionally? 
      // The original code said: "Competition doesn't get a default title as per requirements"
      // So if params.title is empty and it IS competition, displayTitle is also empty/undefined (based on my previous edit's logic 
      // 'if (!displayTitle && params.type !== PollType.Competition)'). 
      // So displayTitle is safe to use.

      const pollData: CreatePollParams = {
        type: pollTypeToBackend(params.type as PollType),
        title: displayTitle || undefined,
        commentsAllowed: true,
        goProfileAllowed,
        media: uploadedMedia,
      };

      await createPollMutation.mutateAsync(pollData);
      setIsSuccess(true);

      // Reload user to update profile stats (e.g. polls count)
      await reloadUser();

      showToast(t("pollCreatedSuccess"), { variant: "success" });
      resetToPath(navigation, routerPathnames.profile);
    } catch (error) {
      setIsSubmitting(false);
      setIsSuccess(false);
      setUploadProgress(0);
      console.error("Error creating poll:", error);

      // Handle upload errors specific to Preview
      const errorCodeToI18nKey: Record<string, string> = {
        'VIDEO_TOO_LONG': 'videoTimeLimitError',
        'VIDEO_TOO_LARGE': 'videoSizeLimitError',
        'IMAGE_TOO_LARGE': 'photoSizeLimitError',
        'INVALID_FORMAT': 'invalidFormatError',
        'UPLOAD_FAILED': 'uploadFailedError',
      };

      // We need to import UploadError in Preview.tsx or use loose Check
      if ((error as any).errorCode) {
        const i18nKey = errorCodeToI18nKey[(error as any).errorCode];
        if (i18nKey) {
          showToast(t(i18nKey), { variant: "error" });
          return;
        }
      }

      showToast(t("pollCreatedError"), { variant: "error" });
    }
  };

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

  return (
    <View>
      <TitleContainer title={displayTitle} pollType={params.type as PollType} />
      <MediaContainer
        medias={displayMedia}
        isVoted={true}
      />
      <GenericButton
        handlePress={handlePress}
        disabled={isLoading}
        text={
          isLoading
            ? uploadProgress > 0 && uploadProgress < 100
              ? `${t("uploading")} ${uploadProgress}%`
              : uploadProgress === 100
                ? t("processing")
                : t("creating")
            : t("createThePoll")
        }
      />
      {isLoading && (
        <Text style={{ textAlign: 'center', marginTop: 10, color: text, paddingHorizontal: 20 }}>
          {t("doNotCloseScreen")}
        </Text>
      )}
    </View>
  );
}
