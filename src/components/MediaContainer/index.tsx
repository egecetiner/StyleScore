import { useState, useCallback } from "react";
import { View, Text, Dimensions, ScrollView, Pressable } from "react-native";
import { BlurView } from "expo-blur";
import Cross from "@/assets/icons/cross.svg";
import MediaItem from "./MediaItem";
import { styles } from "./MediaContainer.styles";
import { MediaContainerProps } from "@/utils/types";
import { useTranslation } from "react-i18next";

const { width } = Dimensions.get("window");

function MediaContainer({
  medias,
  selectedStars,
  setSelectedStars,
  overlayOpacity,
  isVoted,
  isVisible,
  selectMedia,
  orderIndex
}: MediaContainerProps) {
  const { t } = useTranslation();
  const [currentIndex, setCurrentIndex] = useState(0);
  const handleMomentumScrollEnd = useCallback((event: any) => {
    const newIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    setCurrentIndex(newIndex);
  }, []);

  const overlayStyle = [styles.overlay, { opacity: overlayOpacity }];

  const canRemoveOverlay = Boolean(
    setSelectedStars && !isVoted && selectedStars
  );
  const isSingleMedia = medias.length === 1;
  const tintCondition =
    selectedStars && !isVoted ? "light" : "systemChromeMaterialDark";

  return (
    <View style={styles.carouselContainer}>
      {medias.length > 1 && (
        <BlurView
          intensity={100}
          tint={tintCondition}
          style={styles.countContainer}
        >
          <Text style={styles.count}>
            {`${currentIndex + 1}/${medias.length}`}
          </Text>
        </BlurView>
      )}

{/* {medias[currentIndex].type === "video" && (
        <BlurView
          intensity={100}
          tint={tintCondition}
          style={styles.muteContainer}
        >
          <Text style={styles.count}>
            {`${currentIndex + 1}/${medias.length}`}
          </Text>
        </BlurView>
      )} */}

      {selectMedia && !isVoted && orderIndex !== -1 && (
        <View style={styles.selectWrapper}>
          <BlurView
            intensity={100}
            tint="systemChromeMaterialDark"
            style={styles.selectContainer}
          >
            <Pressable
              onPress={() => selectMedia(medias[currentIndex])}
              style={styles.selectPressable}
            >
              <Text style={styles.selectText}>{t("select")}</Text>
            </Pressable>
          </BlurView>
        </View>
      )}

      {canRemoveOverlay && (
        <View style={styles.removeOverlayWrapper}>
          <BlurView intensity={80} tint="light" style={styles.removeContainer}>
            <Pressable
              disabled={isVoted}
              onPress={() => setSelectedStars?.(0)}
              style={styles.removePressable}
            >
              <Cross color={"white"} />
            </Pressable>
          </BlurView>
        </View>
      )}

      {isSingleMedia ? (
        <View style={styles.container}>
          <MediaItem
            media={medias[0]}
            overlayStyle={overlayStyle}
            selectedStars={selectedStars || 0}
            currentIndex={0}
            itemIndex={0}
            isVisible={isVisible}
          />
        </View>
      ) : (
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          scrollEventThrottle={16}
        >
          {medias.map((media, index) => (
            <View key={index} style={[styles.imageWrapper, { width }]}>
              <MediaItem
                media={media}
                overlayStyle={overlayStyle}
                selectedStars={selectedStars || 0}
                currentIndex={currentIndex}
                itemIndex={index}
                isVisible={isVisible}
              />
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

export default MediaContainer;
