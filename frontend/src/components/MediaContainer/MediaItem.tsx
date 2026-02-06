import { memo, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import Animated from "react-native-reanimated";
import VideoItem from "./VideoItem";
import { styles } from "./MediaContainer.styles";
import { MediaItemProps } from "@/utils/types";
import { Image } from "expo-image";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";
import { optimizePollImageUrl } from "@/utils/optimizeImageUrl";
import { BLURHASH } from "@/utils/constants/basicConstants";

function MediaItem({
  media,
  overlayStyle,
  selectedStars,
  currentIndex,
  itemIndex,
  isStop,
  videoId, // Poll/item ID for video registry
}: MediaItemProps & { videoId?: string | number }) {
  const { t } = useTranslation();
  const textColor = useThemeColor("text");
  const competitionLayoutColor = useThemeColor("progressBarBackground");
  const [isLoading, setIsLoading] = useState(true);

  // If slot is waiting for participant
  if (media.isWaiting) {
    return (
      <View style={[styles.container, localStyles.leftContainer, { backgroundColor: competitionLayoutColor }]}>
        <Text style={[localStyles.leftText, { color: textColor, opacity: 0.4 }]}>
          {t("competitionWaiting")}
        </Text>
      </View>
    );
  }

  // If contestant has left the competition, show placeholder
  if (media.hasLeft) {
    return (
      <View style={[styles.container, localStyles.leftContainer, { backgroundColor: competitionLayoutColor }]}>
        <Text style={[localStyles.leftText, { color: textColor, opacity: 0.4 }]}>
          {t("contestantLeft")}
        </Text>
      </View>
    );
  }

  if (media.type?.toLowerCase() === "video") {
    return (
      <VideoItem
        isStop={isStop}
        uri={media.uri}
        thumbnailUrl={media.thumbnailUrl}
        overlayStyle={overlayStyle}
        selectedStars={selectedStars}
        currentIndex={currentIndex}
        itemIndex={itemIndex}
        videoId={media.id ?? videoId}
      />
    );
  }

  return (
    <View style={styles.container}>
      {/* Loading placeholder - shows immediately while image loads */}
      {isLoading && (
        <View style={[localStyles.loadingContainer, { backgroundColor: competitionLayoutColor }]}>
          <ActivityIndicator size="large" color={textColor} style={{ opacity: 0.4 }} />
        </View>
      )}
      <Image
        contentFit="cover"
        style={styles.image}
        source={typeof media.uri === "number" ? media.uri : { uri: optimizePollImageUrl(media.uri) }}
        placeholder={{ blurhash: BLURHASH }}
        cachePolicy="disk"
        recyclingKey={media.uri}
        onLoad={() => setIsLoading(false)}
      />
      {(selectedStars as number) > 0 && (
        <Animated.View style={overlayStyle}>
          <Text style={styles.text}>{String(selectedStars)}</Text>
        </Animated.View>
      )}
    </View>
  );
}

const localStyles = StyleSheet.create({
  leftContainer: {
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  leftText: {
    fontFamily: "sen-bold",
    fontSize: 18,
    textAlign: "center",
    lineHeight: 28,
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
});

const MemoizedMediaItem = memo(MediaItem);
MemoizedMediaItem.displayName = "MediaItem";

export default MemoizedMediaItem;
