import { memo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { styles } from "./MediaContainer.styles";
import VideoItem from "./VideoItem";
import { MediaItemProps } from "@/utils/types";
import { Image } from "expo-image";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";
import { getVideoThumbnailUrl } from "@/utils/optimizeVideoUrl";
import { optimizePollImageUrl } from "@/utils/optimizeImageUrl";

// Blurhash placeholder for better UX
const blurhash = '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6teleAWj[ayfRazfQfQayj[ayjn%NWFo#aeV}o2aeWCj@ayjkayjibHj]ayjnj]ayj]';

function SmallMediaItem({ media, size }: MediaItemProps) {
  const { t } = useTranslation();
  const textColor = useThemeColor("text");
  const competitionLayoutColor = useThemeColor("progressBarBackground");

  // If media is undefined, return null
  if (!media) {
    return null;
  }

  // If slot is waiting for participant
  if (media.isWaiting) {
    return (
      <View
        style={[
          localStyles.leftContainer,
          {
            width: size,
            height: size,
            backgroundColor: competitionLayoutColor,
          },
        ]}
      >
        <Text style={[localStyles.leftText, { color: textColor, opacity: 0.4 }]}>
          {t("competitionWaiting")}
        </Text>
      </View>
    );
  }

  // If contestant has left the competition, show placeholder
  if (media.hasLeft) {
    return (
      <View
        style={[
          localStyles.leftContainer,
          {
            width: size,
            height: size,
            backgroundColor: competitionLayoutColor,
          },
        ]}
      >
        <Text style={[localStyles.leftText, { color: textColor, opacity: 0.4 }]}>
          {t("left")}
        </Text>
      </View>
    );
  }

  // For videos:
  // 1. If it's a remote URL (Cloudinary), show thumbnail to save bandwidth
  // 2. If it's a local file (preview during creation), play the video
  if (media.type === "video") {
    // Check if it's a remote URL
    const isRemote = typeof media.uri === 'string' && media.uri.startsWith('http');

    if (isRemote) {
      const thumbnailUri = getVideoThumbnailUrl(media.uri);
      return (
        <Image
          contentFit="cover"
          style={[styles.smallImage, { width: size, height: size }]}
          source={typeof thumbnailUri === 'string' ? { uri: thumbnailUri } : thumbnailUri}
          placeholder={{ blurhash }}
          cachePolicy="memory-disk"
          recyclingKey={typeof media.uri === 'string' ? media.uri : undefined}
        />
      );
    }

    // Local video (preview) - play it
    return <VideoItem uri={media.uri} isSmall={true} size={size} />;
  }

  return (
    <Image
      contentFit="cover"
      style={[styles.smallImage, { width: size, height: size }]}
      source={typeof media.uri === "number" ? media.uri : { uri: optimizePollImageUrl(media.uri) }}
      placeholder={{ blurhash }}
      cachePolicy="memory-disk"
      recyclingKey={media.uri}
    />
  );
}

const localStyles = StyleSheet.create({
  leftContainer: {
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    padding: 8,
  },
  leftText: {
    fontFamily: "sen-bold",
    fontSize: 11,
    textAlign: "center",
    lineHeight: 15,
  },
});


SmallMediaItem.displayName = "SmallMediaItem";

export default memo(SmallMediaItem);

