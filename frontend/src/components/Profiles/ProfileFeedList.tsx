import React, { useState, useCallback, useRef, useMemo, useEffect } from "react";
import {
    View,
    StyleSheet,
    Text,
    ActivityIndicator,
    Platform,
    Dimensions,
} from "react-native";
import { FlashList, FlashListRef } from "@shopify/flash-list";
import { Image } from "expo-image";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useTranslation } from "react-i18next";
import { useIsFocused } from "@react-navigation/native";

import { BottomSheetType, Poll, PollType } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { genderTypes } from "@/utils/constants/basicConstants";

import CustomBottomSheet from "@/components/CustomBottomSheet";
import PollItem from "@/components/Polls/PollItem";
import { PollsBottomSheetContent } from "@/components/Polls/BottomSheetContents";

import DetailsHeader from "../Headers/DetailsHeader";
import { useAuthContext } from "@/context/AuthContext";
import { VideoPlayerRefsProvider, useVideoPlayerRefs } from "@/context/VideoVisibilityContext";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const ESTIMATED_ITEM_HEIGHT = 600;

interface ProfileFeedListProps {
    data: Poll[];
    initialScrollIndex: number;
    onBack: () => void;
    isOtherProfile?: boolean;
    allowProfileNavigation?: boolean;
    headerTitle?: string;
    onLoadMore?: () => void;
    hasMore?: boolean;
    isLoadingMore?: boolean;
}

function ProfileFeedListInner({
    data,
    initialScrollIndex,
    onBack,
    isOtherProfile,
    allowProfileNavigation,
    headerTitle,
    onLoadMore,
    hasMore,
    isLoadingMore,
}: ProfileFeedListProps) {
    const backgroundColor = useThemeColor("background");
    const borderColor = useThemeColor("borderColor");
    const text = useThemeColor("text");
    const { userData } = useAuthContext();
    const { t } = useTranslation();
    const { setCurrentPlaying, getActiveMediaForPoll, getCurrentPlayingId, playVideo, pauseAll } = useVideoPlayerRefs();
    const isFocused = useIsFocused();

    const flashListRef = useRef<FlashListRef<Poll>>(null);

    const [isReady, setIsReady] = useState(initialScrollIndex === 0);
    const hasScrolledRef = useRef(false);

    const currentVisibleIndexRef = useRef<number>(initialScrollIndex);

    // Store data in ref for callback access without stale closures
    const dataRef = useRef<Poll[]>([]);
    dataRef.current = data;

    // Clear memory cache when data length changes (pagination)
    useEffect(() => {
        if (data.length > 0) {
            Image.clearMemoryCache();
        }
    }, [data.length]);

    const colors = useMemo(
        () => ({
            borderColor,
            text,
        }),
        [borderColor, text]
    );

    const [bottomSheetType, setBottomSheetType] = useState<BottomSheetType | "">(
        ""
    );
    const [bottomSheetPollItem, setBottomSheetPollItem] = useState<
        Poll | undefined
    >(undefined);
    const [bottomSheetPollItemIsVoted, setBottomSheetPollItemIsVoted] =
        useState(false);
    const [hasBeenOpened, setHasBeenOpened] = useState(false);

    const bottomSheetModalRef = useRef<BottomSheetModal>(null);
    const isSheetOpenRef = useRef(false);
    const pendingOpenRef = useRef<null | { type: BottomSheetType }>(null);

    // TIKTOK-LEVEL: Direct player control, no state changes
    // Uses getActiveMediaForPoll to get the correct carousel media (not always first)
    const handleVideoChange = useCallback((newIndex: number) => {

        if (newIndex === currentVisibleIndexRef.current) {

            return;
        }
        if (newIndex < 0 || newIndex >= dataRef.current.length) {

            return;
        }

        currentVisibleIndexRef.current = newIndex;

        const poll = dataRef.current[newIndex];
        const firstMedia = poll?.medias?.[0];
        const firstMediaId = firstMedia?.id ?? poll?.id ?? null;

        // Get the active media for this poll (respects carousel index)
        const activeMediaId = firstMediaId ? getActiveMediaForPoll(firstMediaId) : firstMediaId;

        setCurrentPlaying(activeMediaId);
    }, [setCurrentPlaying, getActiveMediaForPoll]);

    // TIKTOK-LEVEL: Direct player control via ViewableItemsChanged
    // Using native viewability guarantees accurate index tracking regardless of item height or offset
    const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: any[] }) => {

        if (viewableItems && viewableItems.length > 0) {
            const visibleItem = viewableItems[0];

            if (visibleItem && typeof visibleItem.index === 'number') {
                handleVideoChange(visibleItem.index);
            }
        }
    }).current;

    // Viewability config: Trigger when item is 60% visible
    const viewabilityConfig = useRef({
        itemVisiblePercentThreshold: 60,
        waitForInteraction: false,
        minimumViewTime: 0,
    }).current;

    const handleOnLoad = useCallback(() => {

        if (initialScrollIndex > 0 && !hasScrolledRef.current && data.length > 0) {
            hasScrolledRef.current = true;

            flashListRef.current?.scrollToIndex({
                index: initialScrollIndex,
                animated: false,
            });

            const poll = data[initialScrollIndex];
            const firstMediaId = poll?.medias?.[0]?.id ?? poll?.id ?? null;
            const activeMediaId = firstMediaId ? getActiveMediaForPoll(firstMediaId) : firstMediaId;

            setCurrentPlaying(activeMediaId);

            setTimeout(() => {
                setIsReady(true);
            }, 200);
        } else if (initialScrollIndex === 0 && data.length > 0) {
            const poll = data[0];
            const firstMediaId = poll?.medias?.[0]?.id ?? poll?.id ?? null;
            const activeMediaId = firstMediaId ? getActiveMediaForPoll(firstMediaId) : firstMediaId;

            setCurrentPlaying(activeMediaId);
        }
    }, [initialScrollIndex, data, setCurrentPlaying, getActiveMediaForPoll]);

    // Handle focus changes - pause when leaving, play when returning
    useEffect(() => {

        if (isFocused) {
            // Screen gained focus - resume current video
            if (dataRef.current.length > 0) {
                const visibleIndex = currentVisibleIndexRef.current;
                const poll = dataRef.current[visibleIndex];
                if (poll) {
                    const firstMediaId = poll.medias?.[0]?.id ?? poll.id;
                    const activeMediaId = getActiveMediaForPoll(firstMediaId);

                    setCurrentPlaying(activeMediaId);
                }
            }
        } else {
            // Screen lost focus - pause all videos and clear image cache

            pauseAll();
            Image.clearMemoryCache();
        }
    }, [isFocused, getActiveMediaForPoll, setCurrentPlaying, pauseAll]);

    const openBottomSheet = useCallback(
        (pollItem: Poll, type: BottomSheetType, isVoted: boolean) => {
            if (isSheetOpenRef.current) {
                pendingOpenRef.current = { type };
                bottomSheetModalRef.current?.dismiss();
                return;
            }

            isSheetOpenRef.current = true;
            setHasBeenOpened(true);
            setBottomSheetPollItem(pollItem);
            setBottomSheetPollItemIsVoted(isVoted);
            setBottomSheetType(type);

            bottomSheetModalRef.current?.present();
        },
        []
    );

    const onSheetDismiss = useCallback(() => {
        if (pendingOpenRef.current) {
            const nextType = pendingOpenRef.current.type;
            pendingOpenRef.current = null;

            setBottomSheetType(nextType);
            bottomSheetModalRef.current?.present();
            return;
        }

        isSheetOpenRef.current = false;
        setBottomSheetType("");
        setBottomSheetPollItem(undefined);
    }, []);

    const handleDismiss = useCallback(() => {
        bottomSheetModalRef.current?.dismiss();
    }, []);

    const renderPollItem = useCallback(
        ({ item }: { item: Poll }) => {
            const displayItem = {
                ...item,
                goProfileAllowed: item.pollType === PollType.Competition
                    ? true
                    : (allowProfileNavigation ? item.goProfileAllowed : false)
            };

            const handleOpenBottomSheet = (pollItem: Poll, type: BottomSheetType, isVoted: boolean) => {
                openBottomSheet(item, type, isVoted);
            };

            return (
                <PollItem
                    item={displayItem}
                    isVoteRequired={!!isOtherProfile}
                    openBottomSheet={handleOpenBottomSheet}
                    resultGender={genderTypes}
                    colors={colors}
                    isHomeFeed={false}
                    isOtherProfile={isOtherProfile}
                />
            );
        },
        [openBottomSheet, colors, allowProfileNavigation, isOtherProfile]
    );

    const renderFooter = useCallback(() => {
        if (!isLoadingMore) return null;
        return (
            <View style={{ padding: 20, alignItems: 'center' }}>
                <ActivityIndicator size="small" color={text} />
            </View>
        );
    }, [isLoadingMore, text]);

    return (
        <View style={[styles.container, { backgroundColor }]}>
            <DetailsHeader title={headerTitle || userData?.username || ""} onBackPress={onBack} />

            <View style={{ flex: 1 }}>
                {!isReady && (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={text} />
                    </View>
                )}

                <View style={[styles.listContainer, !isReady && styles.hidden]}>
                    <FlashList
                        ref={flashListRef}
                        data={data}
                        renderItem={renderPollItem}
                        keyExtractor={(item: Poll) => item.medias?.[0]?.id ?? item.id.toString()}
                        showsVerticalScrollIndicator={false}
                        scrollEventThrottle={16}
                        // @ts-ignore - FlashList specific prop
                        estimatedItemSize={ESTIMATED_ITEM_HEIGHT}
                        removeClippedSubviews={Platform.OS === 'ios'}
                        maxToRenderPerBatch={1}
                        windowSize={2}
                        initialNumToRender={1}
                        estimatedListSize={{
                            height: SCREEN_HEIGHT,
                            width: SCREEN_WIDTH
                        }}
                        onLoad={handleOnLoad}
                        contentContainerStyle={data.length === 0 ? styles.emptyContentContainer : undefined}
                        ListEmptyComponent={
                            <View style={styles.emptyContainer}>
                                <Text style={[styles.emptyText, { color: text }]}>
                                    {t("noPostsYet")}
                                </Text>
                            </View>
                        }
                        onViewableItemsChanged={onViewableItemsChanged}
                        viewabilityConfig={viewabilityConfig}
                        onEndReached={() => {
                            if (hasMore && !isLoadingMore) {
                                onLoadMore?.();
                            }
                        }}
                        onEndReachedThreshold={0.5}
                        ListFooterComponent={renderFooter}
                    />
                </View>
            </View>

            <CustomBottomSheet
                ref={bottomSheetModalRef}
                containerStyle={styles.contentContainer}
                onDismiss={onSheetDismiss}
            >
                {hasBeenOpened && (
                    <PollsBottomSheetContent
                        bottomSheetType={bottomSheetType}
                        bottomSheetPollItem={bottomSheetPollItem}
                        bottomSheetPollItemIsVoted={bottomSheetPollItemIsVoted}
                        handleDismiss={handleDismiss}
                    />
                )}
            </CustomBottomSheet>
        </View>
    );
}

// Wrap with VideoPlayerRefsProvider
export default function ProfileFeedList(props: ProfileFeedListProps) {
    return (
        <VideoPlayerRefsProvider>
            <ProfileFeedListInner {...props} />
        </VideoPlayerRefsProvider>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    listContainer: {
        flex: 1,
    },
    contentContainer: {
        paddingBottom: 20,
    },
    backButton: {
        position: "absolute",
        top: 50,
        left: 16,
        zIndex: 10,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "rgba(0,0,0,0.5)",
        justifyContent: "center",
        alignItems: "center",
    },
    emptyContentContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    emptyContainer: {
        justifyContent: "center",
        alignItems: "center",
    },
    emptyText: {
        fontSize: 16,
        fontFamily: "ibmplexsans-regular",
        textAlign: "center",
        opacity: 0.6,
    },
    loadingContainer: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1,
    },
    hidden: {
        opacity: 0,
    },
});
