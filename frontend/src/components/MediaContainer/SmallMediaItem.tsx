import { memo } from "react";
import { View, Text, StyleSheet } from "react-native";
import VideoItem from "./VideoItem";
import { styles } from "./MediaContainer.styles";
import { MediaItemProps } from "@/utils/types";
import { Image } from "expo-image";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";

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

  if (media.type === "video") {
    return <VideoItem uri={media.uri} isSmall={true} size={size} />;
  }

  return (
    <Image
      contentFit="cover"
      style={[styles.smallImage, { width: size, height: size }]}
      source={typeof media.uri === "number" ? media.uri : { uri: media.uri }}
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

