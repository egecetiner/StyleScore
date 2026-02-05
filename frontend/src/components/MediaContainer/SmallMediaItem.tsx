import { memo, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { styles } from "./MediaContainer.styles";
import VideoItem from "./VideoItem";
import { MediaItemProps } from "@/utils/types";
import { Image } from "expo-image";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";
import { getVideoThumbnailUrl } from "@/utils/optimizeVideoUrl";
import { optimizePollImageUrl } from "@/utils/optimizeImageUrl";
import { BLURHASH } from "@/utils/constants/basicConstants";

function SmallMediaItem({ media, size, width, height }: MediaItemProps) {
  const { t } = useTranslation();
  const textColor = useThemeColor("text");
  const competitionLayoutColor = useThemeColor("progressBarBackground");
  const [isLoading, setIsLoading] = useState(true);

  // Use width/height if provided, otherwise fallback to size
  const itemWidth = width ?? size;
  const itemHeight = height ?? size;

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
            width: itemWidth,
            height: itemHeight,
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
            width: itemWidth,
            height: itemHeight,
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
        <View style={[localStyles.smallLoadingWrapper, { width: itemWidth, height: itemHeight }]}>
          {isLoading && (
            <View style={[localStyles.smallLoadingContainer, { backgroundColor: competitionLayoutColor }]}>
              <ActivityIndicator size="small" color={textColor} style={{ opacity: 0.4 }} />
            </View>
          )}
          <Image
            contentFit="cover"
            style={[styles.smallImage, { width: itemWidth, height: itemHeight }]}
            source={typeof thumbnailUri === 'string' ? { uri: thumbnailUri } : thumbnailUri}
            placeholder={{ blurhash: BLURHASH }}
            cachePolicy="disk"
            recyclingKey={typeof media.uri === 'string' ? media.uri : undefined}
            onLoad={() => setIsLoading(false)}
          />
        </View>
      );
    }

    // Local video (preview) - play it (isSmall automatically bypasses MAX_PLAYERS limit)
    return <VideoItem uri={media.uri} isSmall={true} size={itemWidth} smallStyle={{ width: itemWidth, height: itemHeight, borderRadius: 10 }} />;
  }

  return (
    <View style={[localStyles.smallLoadingWrapper, { width: itemWidth, height: itemHeight }]}>
      {isLoading && (
        <View style={[localStyles.smallLoadingContainer, { backgroundColor: competitionLayoutColor }]}>
          <ActivityIndicator size="small" color={textColor} style={{ opacity: 0.4 }} />
        </View>
      )}
      <Image
        contentFit="cover"
        style={[styles.smallImage, { width: itemWidth, height: itemHeight }]}
        source={typeof media.uri === "number" ? media.uri : { uri: optimizePollImageUrl(media.uri) }}
        placeholder={{ blurhash: BLURHASH }}
        cachePolicy="disk"
        recyclingKey={media.uri}
        onLoad={() => setIsLoading(false)}
      />
    </View>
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
  smallLoadingWrapper: {
    position: 'relative',
    borderRadius: 10,
    overflow: 'hidden',
  },
  smallLoadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
    borderRadius: 10,
  },
});


SmallMediaItem.displayName = "SmallMediaItem";

export default memo(SmallMediaItem);

