import { memo, useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { PollType } from "@/utils/types";
import { Image } from "expo-image";
import EvilIcons from "@expo/vector-icons/EvilIcons";
import { useTranslation } from "react-i18next";
import { BLURHASH } from "@/utils/constants/basicConstants";

function SmallGridItem({ item, size, width, height, profileUserId }: any) {
  const { t } = useTranslation();

  // Use width/height if provided, otherwise fallback to size
  const itemWidth = width ?? size;
  const itemHeight = height ?? size;

  let showIndex = 0;

  // If this is a competition poll, try to find the profile owner's media
  if (item.pollType === PollType.Competition && profileUserId) {
    const userIndex = item.medias?.findIndex((m: any) => m.userId?.toString() === profileUserId?.toString());
    if (userIndex !== -1) {
      showIndex = userIndex;
    }
  }
  const media = item.medias[showIndex]
  const containerStyle = useMemo(() => ({ width: itemWidth, height: itemHeight }), [itemWidth, itemHeight]);

  // Check if this is a competition poll that's still waiting for participants
  const isAccumulatingCompetition = item.pollType === PollType.Competition && !item.isReady;
  const participantCount = item.medias?.length || 0;

  if (!media) return null;

  const renderContent = () => {
    // Use thumbnail for videos, or the uri for images
    const isVideo = media.type === 'video';
    const imageUri = isVideo
      ? (media.thumbnailUrl || media.uri)
      : media.uri;
    return (
      <Image
        contentFit="cover"
        style={containerStyle}
        source={{ uri: imageUri }}
        placeholder={{ blurhash: BLURHASH }}
        cachePolicy="disk"
        recyclingKey={imageUri}
      />
    );
  };

  // If competition is still accumulating, show overlay
  if (isAccumulatingCompetition) {
    return (
      <View style={containerStyle}>
        {renderContent()}
        <View style={styles.accumulatingOverlay}>
          <EvilIcons name="clock" size={28} color="white" />
          <Text style={styles.accumulatingText}>{participantCount}/4</Text>
          <Text style={styles.waitingText}>{t("competitionWaiting")}</Text>
        </View>
      </View>
    );
  }

  return renderContent();
}

const styles = StyleSheet.create({
  accumulatingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },
  accumulatingText: {
    color: "white",
    fontSize: 16,
    fontFamily: "ibmplexsans-semibold",
  },
  waitingText: {
    color: "white",
    fontSize: 10,
    fontFamily: "ibmplexsans-regular",
    textAlign: "center",
    paddingHorizontal: 4,
  },
});

export default memo(SmallGridItem);

