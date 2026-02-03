import { useState, useCallback, useRef, useMemo, memo, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Platform,
  useWindowDimensions,
} from "react-native";
import { BlurView } from "expo-blur";
import Cross from "@/assets/icons/cross.svg";
import MediaItem from "./MediaItem";
import { styles } from "./MediaContainer.styles";
import { MediaContainerProps } from "@/utils/types";
import { useTranslation } from "react-i18next";
import { useVideoPlayerRefsOptional } from "@/context/VideoVisibilityContext";

function MediaContainer({
  medias,
  selectedStars,
  setSelectedStars,
  overlayOpacity,
  isVoted,
  isVisible = true,
  selectMedia,
  orderIndex,
  rateMedias,
  pollId,
}: MediaContainerProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const playerRefs = useVideoPlayerRefsOptional();

  // Get all media IDs for this poll - generate fallback IDs if not present
  const mediaIds = useMemo(() =>
    medias.map((m, index) => m.id ?? `${pollId}_${index}`) as (string | number)[],
    [medias, pollId]
  );
  const firstMediaId = mediaIds[0];

  // Register initial carousel state and update on index change
  // This allows parent (Polls/index.tsx) to know which media to play
  useEffect(() => {
    if (playerRefs && firstMediaId && mediaIds.length > 0) {
      playerRefs.setCarouselIndex(firstMediaId, currentIndex, mediaIds);
    }
  }, [playerRefs, firstMediaId, currentIndex, mediaIds]);

  // Handle horizontal carousel scroll
  // Updates local state and global context with the active media id
  // IMPORTANT: Only update if index actually changed (avoid initial render triggering this)
  // Handle horizontal carousel scroll
  // Updates local state and global context with the active media id
  // IMPORTANT: Only update if index actually changed (avoid initial render triggering this)
  const handleMomentumScrollEnd = useCallback((event: any) => {
    const newIndex = Math.round(event.nativeEvent.contentOffset.x / width);

    // Only update if index actually changed (skip initial render triggers)
    if (newIndex === currentIndex) {
      return;
    }

    setCurrentIndex(newIndex);

    // Update global context with the new active media id
    const newMedia = medias[newIndex];
    if (newMedia?.id && playerRefs) {
      playerRefs.setCurrentPlaying(newMedia.id);
    }
  }, [width, medias, playerRefs, pollId, currentIndex]);

  const overlayStyle = useMemo(
    () => [styles.overlay, { opacity: overlayOpacity }],
    [overlayOpacity]
  );

  const canRemoveOverlay = useMemo(
    () => Boolean(setSelectedStars && !isVoted && selectedStars),
    [setSelectedStars, isVoted, selectedStars]
  );

  const isSingleMedia = useMemo(() => medias.length === 1, [medias.length]);

  const tintCondition = useMemo(
    () => (selectedStars && !isVoted ? "light" : "systemChromeMaterialDark"),
    [selectedStars, isVoted]
  );

  const selectCondition = useMemo(
    () => selectMedia && !isVoted && orderIndex !== -1,
    [selectMedia, isVoted, orderIndex]
  );

  const isSelectingRef = useRef(false);

  const onSelectMedia = useCallback(() => {
    if (!selectCondition || !selectMedia) return;

    // Prevent rapid selections
    if (isSelectingRef.current) return;
    isSelectingRef.current = true;

    const selectedMediaItem = medias[currentIndex];
    if (!selectedMediaItem) return;

    selectMedia(selectedMediaItem);
    const newRateMedias = [...(rateMedias || []), selectedMediaItem];
    const isRated = (target: any) => {
      return newRateMedias.some((rated: any) => {
        if (target.userId && rated.userId) {
          return target.userId === rated.userId;
        }
        return target.uri === rated.uri;
      });
    };

    // Prioritize finding next unrated item AFTER the current one
    let nextUnratedIndex = -1;
    for (let i = currentIndex + 1; i < medias.length; i++) {
      if (!isRated(medias[i])) {
        nextUnratedIndex = i;
        break;
      }
    }

    // Fallback: search from the beginning if no future items found
    if (nextUnratedIndex === -1) {
      nextUnratedIndex = medias.findIndex((item) => !isRated(item));
    }

    if (nextUnratedIndex !== -1 && nextUnratedIndex !== currentIndex) {
      setCurrentIndex(nextUnratedIndex);
      scrollViewRef.current?.scrollTo({
        x: nextUnratedIndex * width,
        animated: true,
      });
    }

    // Allow next selection after 500ms
    setTimeout(() => {
      isSelectingRef.current = false;
    }, 500);
  }, [selectCondition, selectMedia, medias, currentIndex, rateMedias, width]);

  const renderMediaItem = useCallback(
    (media: any, index: number) => (
      <TouchableOpacity
        activeOpacity={1}
        delayLongPress={200}
        key={index}
        style={[styles.imageWrapper, { width }]}
      >
        <MediaItem
          media={media}
          overlayStyle={overlayStyle}
          selectedStars={selectedStars || 0}
          currentIndex={currentIndex}
          itemIndex={index}
          isVisible={isVisible}
          videoId={media.id ?? `${pollId}_${index}`}
        />
      </TouchableOpacity>
    ),
    [overlayStyle, selectedStars, currentIndex, isVisible, width, pollId]
  );

  return (
    <View
      style={styles.carouselContainer}
    >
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
          delayLongPress={200}
          style={styles.container}
        >
          <MediaItem
            media={medias[0]}
            overlayStyle={overlayStyle}
            selectedStars={selectedStars || 0}
            currentIndex={0}
            itemIndex={0}
            isVisible={isVisible}
            videoId={pollId}
          />
        </TouchableOpacity>
      ) : (
        <ScrollView
          ref={scrollViewRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          scrollEventThrottle={32} // Reduced from 16 for better performance
          nestedScrollEnabled={Platform.OS === "android"}
          removeClippedSubviews={false} // Enable for memory optimization
          style={{ width }}
          contentContainerStyle={{ width: width * medias.length }}
          decelerationRate="fast" // Faster deceleration for snappier feel
        >
          {medias.map((media, index) => renderMediaItem(media, index))}
        </ScrollView>
      )}
    </View>
  );
}

// Custom comparison function for React.memo
function areEqual(prevProps: MediaContainerProps, nextProps: MediaContainerProps) {
  return (
    prevProps.medias === nextProps.medias &&
    prevProps.selectedStars === nextProps.selectedStars &&
    prevProps.overlayOpacity === nextProps.overlayOpacity &&
    prevProps.isVoted === nextProps.isVoted &&
    prevProps.isVisible === nextProps.isVisible &&
    prevProps.orderIndex === nextProps.orderIndex &&
    prevProps.rateMedias === nextProps.rateMedias &&
    prevProps.pollId === nextProps.pollId
  );
}

export default memo(MediaContainer, areEqual);
