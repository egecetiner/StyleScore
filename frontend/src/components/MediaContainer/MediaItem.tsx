import { memo } from "react";
import { View, Text, Animated, StyleSheet } from "react-native";
import VideoItem from "./VideoItem";
import { styles } from "./MediaContainer.styles";
import { MediaItemProps } from "@/utils/types";
import { Image } from "expo-image";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";
import { optimizePollImageUrl } from "@/utils/optimizeImageUrl";

// Blurhash placeholder for better UX while loading
const blurhash = '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6teleAWj[ayfRazfQfQayj[ayjn%NWFo#aeV}o2aeWCj@ayjkayjibHj]ayjnj]ayj]';

function MediaItem({
  media,
  overlayStyle,
  selectedStars,
  currentIndex,
  itemIndex,
  isVisible,
  isStop,
}: MediaItemProps) {
  const { t } = useTranslation();
  const textColor = useThemeColor("text");
  const competitionLayoutColor = useThemeColor("progressBarBackground");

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

  if (media.type === "video") {
    return (
      <VideoItem
        isStop={isStop}
        uri={media.uri}
        overlayStyle={overlayStyle}
        selectedStars={selectedStars}
        currentIndex={currentIndex}
        itemIndex={itemIndex}
        isVisible={isVisible}
      />
    );
  }
  return (
    <View style={styles.container}>
      <Image
        contentFit="cover"
        style={styles.image}
        source={typeof media.uri === "number" ? media.uri : { uri: optimizePollImageUrl(media.uri) }}
        placeholder={{ blurhash }}
        cachePolicy="memory-disk"
        recyclingKey={media.uri}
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
});

export default memo(MediaItem);

