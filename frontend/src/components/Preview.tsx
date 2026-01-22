import MediaContainer from "@/components/MediaContainer";
import TitleContainer from "@/components/TitleContainer";
import { PollType } from "@/utils/types";
import { useNavigation } from "expo-router";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import GenericButton from "@/components/GenericButton";
import { routerPathnames } from "@/utils/constants/routes";
import { resetToPath } from "@/utils/helpers/navigationDispatch";
import { createPoll, uploadMedia, CreatePollParams } from "@/api/client";
import { useToast } from "@/context/ToastContext";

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
  const navigation = useNavigation();
  const { showToast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const parsedMedia = JSON.parse(params.media as string);
  const media = parsedMedia.map((mediaItem: any) => {
    return {
      uri: mediaItem.uri,
      type: mediaItem.type,
    };
  });

  const handlePress = async () => {
    setIsLoading(true);
    try {
      // Upload all media files first
      const uploadedMedia = await Promise.all(
        parsedMedia.map(async (mediaItem: any, index: number) => {
          // Determine mime type
          const mimeType = mediaItem.type === 'video' ? 'video/mp4' : 'image/jpeg';
          
          // Convert to base64
          const base64WithPrefix = await uriToBase64(mediaItem.uri, mimeType);

          // Upload to server
          const uploadResult = await uploadMedia(base64WithPrefix);
          
          return {
            url: uploadResult.url,
            type: mediaItem.type === 'video' ? 'VIDEO' : 'IMAGE' as const,
            order: index,
          };
        })
      );

      // Create the poll
      const pollData: CreatePollParams = {
        type: pollTypeToBackend(params.type as PollType),
        title: params.title || undefined,
        commentsAllowed: true,
        messagesAllowed: true,
        media: uploadedMedia,
      };

      await createPoll(pollData);
      
      showToast(t("pollCreatedSuccess"), { variant: "success" });
      resetToPath(navigation, routerPathnames.profile);
    } catch (error) {
      console.error("Error creating poll:", error);
      showToast(t("pollCreatedError"), { variant: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View>
      <TitleContainer title={params.title as string} pollType={params.type as PollType} />
      <MediaContainer
        medias={media}
        isVoted={true}
      />
      <GenericButton
        handlePress={handlePress}
        disabled={isLoading}
        text={isLoading ? t("creating") : t("createThePoll")}
      />
    </View>
  );
}
