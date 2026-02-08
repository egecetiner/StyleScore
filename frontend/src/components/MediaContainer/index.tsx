import { useState, useCallback, useRef, useMemo, memo, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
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
  overlayAnimatedStyle,
  isVoted,
  selectMedia,
  orderIndex,
  rateMedias,
  pollId,
}: MediaContainerProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const playerRefs = useVideoPlayerRefsOptional();

  // Track pollId to detect recycling
  const prevPollIdRef = useRef(pollId);

  // Reset state when pollId changes (recycling detection)
  useEffect(() => {
    if (prevPollIdRef.current !== pollId) {
      prevPollIdRef.current = pollId;
      setCurrentIndex(0);
    }
  }, [pollId]);

  // Get all media IDs for this poll - memoize properly
  const mediaIds = useMemo(() =>
    medias.map((m, index) => m.id ?? `${pollId}_${index}`) as (string | number)[],
    [medias, pollId]
  );
  const firstMediaId = mediaIds[0];

  // Register initial carousel state - run once per pollId
  useEffect(() => {
    if (playerRefs && firstMediaId && mediaIds.length > 0) {
      playerRefs.setCarouselIndex(firstMediaId, currentIndex, mediaIds);
    }
  }, [playerRefs, firstMediaId, currentIndex, mediaIds]);

  // Handle horizontal carousel scroll - optimized
  const handleMomentumScrollEnd = useCallback((event: any) => {
    const newIndex = Math.round(event.nativeEvent.contentOffset.x / width);

    if (newIndex === currentIndex) {
      return;
    }

    setCurrentIndex(newIndex);

    const newMedia = medias[newIndex];
    if (newMedia?.id && playerRefs) {
      playerRefs.setCurrentPlaying(newMedia.id);
    }
  }, [width, medias, playerRefs, currentIndex]);

  // Memoize static values - combine base style with animated style from parent
  const overlayStyle = useMemo(
    () => [styles.overlay, overlayAnimatedStyle],
    [overlayAnimatedStyle]
  );

  const canRemoveOverlay = useMemo(
    () => Boolean(setSelectedStars && !isVoted && selectedStars),
    [setSelectedStars, isVoted, selectedStars]
  );

  const isSingleMedia = medias.length === 1;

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

    let nextUnratedIndex = -1;
    for (let i = currentIndex + 1; i < medias.length; i++) {
      if (!isRated(medias[i])) {
        nextUnratedIndex = i;
        break;
      }
    }

    if (nextUnratedIndex === -1) {
      nextUnratedIndex = medias.findIndex((item) => !isRated(item));
    }

    if (nextUnratedIndex !== -1 && nextUnratedIndex !== currentIndex) {
      setCurrentIndex(nextUnratedIndex);
      flatListRef.current?.scrollToIndex({
        index: nextUnratedIndex,
        animated: true,
      });

      // Programatik scroll sonrasında yeni videoyu oynat (kullanıcı scroll'undaki mantık)
      const nextMedia = medias[nextUnratedIndex];
      if (nextMedia?.id && playerRefs) {
        playerRefs.setCurrentPlaying(nextMedia.id);
        // Carousel index'i de güncelle
        playerRefs.setCarouselIndex(firstMediaId, nextUnratedIndex, mediaIds);
      }
    }

    setTimeout(() => {
      isSelectingRef.current = false;
    }, 500);
  }, [selectCondition, selectMedia, medias, currentIndex, rateMedias, width, playerRefs, firstMediaId, mediaIds]);

  // Render item for FlatList
  const renderItem = useCallback(({ item: media, index }: { item: any; index: number }) => {
    return (
      <TouchableOpacity
        activeOpacity={1}
        delayLongPress={200}
        style={[styles.imageWrapper, { width }]}
      >
        <MediaItem
          media={media}
          overlayStyle={overlayStyle}
          selectedStars={selectedStars || 0}
          currentIndex={currentIndex}
          itemIndex={index}
          videoId={media.id ?? `${pollId}_${index}`}
        />
      </TouchableOpacity>
    );
  }, [width, overlayStyle, selectedStars, currentIndex, pollId]);

  // Key extractor for FlatList
  const keyExtractor = useCallback((item: any, index: number) =>
    String(item.id ?? `${pollId}_${index}`), [pollId]);

  // Get item layout for FlatList
  const getItemLayout = useCallback((_: any, index: number) => ({
    length: width,
    offset: width * index,
    index,
  }), [width]);

  // Memoize clear stars handler
  const clearStars = useCallback(() => setSelectedStars?.(0), [setSelectedStars]);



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
              onPress={clearStars}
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
            videoId={medias[0].id ?? pollId}
          />
        </TouchableOpacity>
      ) : (
        <FlatList
          ref={flatListRef}
          data={medias}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          getItemLayout={getItemLayout}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          scrollEventThrottle={32}
          nestedScrollEnabled={Platform.OS === "android"}
          removeClippedSubviews={false}
          style={{ width }}
          decelerationRate="fast"
          initialNumToRender={4} // İlk seferde hepsi render olur
          maxToRenderPerBatch={4} // Kaydırma anında hepsini tek seferde işler
          windowSize={2}
        />
      )}
    </View>
  );
}

// Optimized comparison function
function areEqual(prevProps: MediaContainerProps, nextProps: MediaContainerProps) {
  // Quick reference check first
  if (prevProps === nextProps) return true;

  // Note: overlayOpacity is intentionally NOT compared here
  // Comparing Animated.Value by reference can cause freeze issues with FlashList recycling
  return (
    prevProps.pollId === nextProps.pollId &&
    prevProps.medias === nextProps.medias &&
    prevProps.selectedStars === nextProps.selectedStars &&
    prevProps.isVoted === nextProps.isVoted &&
    prevProps.orderIndex === nextProps.orderIndex &&
    prevProps.rateMedias === nextProps.rateMedias
  );
}

const MemoizedMediaContainer = memo(MediaContainer, areEqual);
MemoizedMediaContainer.displayName = "MediaContainer";

export default MemoizedMediaContainer;
