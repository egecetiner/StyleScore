import { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  Dimensions,
  ScrollView,
  Platform,
  TouchableOpacity,
} from "react-native";
import { BlurView } from "expo-blur";
import Cross from "@/assets/icons/cross.svg";
import MediaItem from "./MediaItem";
import { styles } from "./MediaContainer.styles";
import { MediaContainerProps } from "@/utils/types";
import { useTranslation } from "react-i18next";
import { FontAwesome6, Octicons } from "@expo/vector-icons";
import { useAppContext } from "@/context/AppContext";
import * as Haptics from "expo-haptics";

const { width } = Dimensions.get("window");

function MediaContainer({
  medias,
  selectedStars,
  setSelectedStars,
  overlayOpacity,
  isVoted,
  isVisible,
  selectMedia,
  orderIndex,
  rateMedias,
}: MediaContainerProps) {
  const { t } = useTranslation();
  const { isMuted, setIsMuted } = useAppContext();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isStop, setIsStop] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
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
  const selectCondition = selectMedia && !isVoted && orderIndex !== -1;

  const onPressContainer = () => {
    if (medias[currentIndex].type === "video" && !selectedStars) {
      if (Platform.OS === "ios") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      setIsStop((prev) => !prev);
    }
  };

  const onSelectMedia = () => {
    selectCondition && selectMedia(medias[currentIndex]);
    const newRateMedias = [...rateMedias!, medias[currentIndex]];
    const ratedUris = newRateMedias.map((item) => item.uri);

    const nextUnratedIndex = medias.findIndex(
      (item) => !ratedUris?.includes(item.uri)
    );
    if (nextUnratedIndex !== -1) {
      scrollViewRef.current?.scrollTo({
        x: nextUnratedIndex * width,
        animated: true,
      });
    }
  };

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

      {medias[currentIndex].type === "video" && isStop && (
        <BlurView
          intensity={100}
          tint={tintCondition}
          style={styles.muteContainer}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => {
              if (Platform.OS === "ios") {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              }
              setIsMuted((prev) => !prev);
              setIsStop(false);
            }}
            style={styles.mutePressable}
          >
            {isMuted ? (
              <Octicons name="mute" size={16} color="white" />
            ) : (
              <Octicons name="unmute" size={16} color="white" />
            )}
          </TouchableOpacity>
        </BlurView>
      )}

      {medias[currentIndex].type === "video" && isStop && (
        <BlurView
          intensity={100}
          tint={tintCondition}
          style={styles.playContainer}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => {
              if (Platform.OS === "ios") {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              }
              setIsStop(false);
            }}
            style={styles.playPressable}
          >
            <FontAwesome6 name="play" size={20} color="white" />
          </TouchableOpacity>
        </BlurView>
      )}

      {selectCondition && (
        <View style={styles.selectWrapper}>
          <BlurView
            intensity={100}
            tint="systemChromeMaterialDark"
            style={styles.selectContainer}
          >
            <TouchableOpacity
              activeOpacity={1}
              onPress={onSelectMedia}
              style={styles.selectPressable}
            >
              <Text style={styles.selectText}>{t("select")}</Text>
            </TouchableOpacity>
          </BlurView>
        </View>
      )}

      {canRemoveOverlay && (
        <View style={styles.removeOverlayWrapper}>
          <BlurView intensity={80} tint="light" style={styles.removeContainer}>
            <TouchableOpacity
              activeOpacity={1}
              disabled={isVoted}
              onPress={() => setSelectedStars?.(0)}
              style={styles.removePressable}
            >
              <Cross color={"white"} />
            </TouchableOpacity>
          </BlurView>
        </View>
      )}

      {isSingleMedia ? (
        <TouchableOpacity
          activeOpacity={1}
          onLongPress={onPressContainer}
          delayLongPress={200}
          style={styles.container}
        >
          <MediaItem
            isStop={isStop}
            media={medias[0]}
            overlayStyle={overlayStyle}
            selectedStars={selectedStars || 0}
            currentIndex={0}
            itemIndex={0}
            isVisible={isVisible}
          />
        </TouchableOpacity>
      ) : (
        <ScrollView
          ref={scrollViewRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          scrollEventThrottle={16}
        >
          {medias.map((media, index) => (
            <TouchableOpacity
              activeOpacity={1}
              onLongPress={onPressContainer}
              delayLongPress={200}
              key={index}
              style={[styles.imageWrapper, { width }]}
            >
              <MediaItem
                isStop={isStop}
                media={media}
                overlayStyle={overlayStyle}
                selectedStars={selectedStars || 0}
                currentIndex={currentIndex}
                itemIndex={index}
                isVisible={isVisible}
              />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

export default MediaContainer;
