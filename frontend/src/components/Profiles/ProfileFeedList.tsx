import React, { useState, useCallback, useRef, useMemo, useEffect } from "react";
import {
    FlatList,
    View,
    StyleSheet,
    ViewToken,
    Text,
} from "react-native";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useTranslation } from "react-i18next";

import { BottomSheetType, Poll, PollType } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { genderTypes } from "@/utils/constants/basicConstants";

import CustomBottomSheet from "@/components/CustomBottomSheet";
import PollItem from "@/components/Polls/PollItem";
import { PollsBottomSheetContent } from "@/components/Polls/BottomSheetContents";

import DetailsHeader from "../Headers/DetailsHeader";
import { useAuthContext } from "@/context/AuthContext";

interface ProfileFeedListProps {
    data: Poll[];
    initialScrollIndex: number;
    onBack: () => void;
    isOtherProfile?: boolean;
    allowProfileNavigation?: boolean;
    headerTitle?: string;
}

export default function ProfileFeedList({
    data,
    initialScrollIndex,
    onBack,
    isOtherProfile,
    allowProfileNavigation,
    headerTitle,
}: ProfileFeedListProps) {
    const backgroundColor = useThemeColor("background");
    const borderColor = useThemeColor("borderColor");
    const text = useThemeColor("text");
    const { userData } = useAuthContext();
    const { t } = useTranslation();

    const flatListRef = useRef<FlatList<Poll>>(null);
    const hasScrolledRef = useRef(false);

    const colors = useMemo(
        () => ({
            borderColor,
            text,
        }),
        [borderColor, text]
    );

    const [visibleItemIds, setVisibleItemIds] = useState<number[]>([]);
    const visibleItemIdsRef = useRef<number[]>([]);

    const [bottomSheetType, setBottomSheetType] = useState<BottomSheetType | "">(
        ""
    );
    const [bottomSheetPollItem, setBottomSheetPollItem] = useState<
        Poll | undefined
    >(undefined);
    const [bottomSheetPollItemIsVoted, setBottomSheetPollItemIsVoted] =
        useState(false);

    const bottomSheetModalRef = useRef<BottomSheetModal>(null);
    const isSheetOpenRef = useRef(false);
    const pendingOpenRef = useRef<null | { type: BottomSheetType }>(null);

    const viewabilityConfig = useRef({
        itemVisiblePercentThreshold: 50,
    }).current;

    // Scroll to initial index after layout is ready
    useEffect(() => {
        if (initialScrollIndex > 0 && !hasScrolledRef.current && data.length > 0) {
            // Use requestAnimationFrame to ensure layout is complete
            requestAnimationFrame(() => {
                flatListRef.current?.scrollToIndex({
                    index: initialScrollIndex,
                    animated: false,
                    viewPosition: 0,
                });
                hasScrolledRef.current = true;
            });
        }
    }, [initialScrollIndex, data.length]);

    const onViewableItemsChanged = useCallback(
        ({ viewableItems }: { viewableItems: ViewToken[] }) => {
            const newVisibleIds = viewableItems.map((item) => item.item.id);
            visibleItemIdsRef.current = newVisibleIds;
            setVisibleItemIds(newVisibleIds);
        },
        []
    );

    const openBottomSheet = useCallback(
        (pollItem: Poll, type: BottomSheetType, isVoted: boolean) => {
            if (isSheetOpenRef.current) {
                pendingOpenRef.current = { type };
                bottomSheetModalRef.current?.dismiss();
                return;
            }

            isSheetOpenRef.current = true;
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
            // Create display item with overridden goProfileAllowed for PollItem display
            // but keep original item for settings bottom sheet
            const displayItem = {
                ...item,
                goProfileAllowed: item.pollType === PollType.Competition
                    ? true
                    : (allowProfileNavigation ? item.goProfileAllowed : false)
            };

            // Wrapper to pass original item to bottom sheet (for settings)
            const handleOpenBottomSheet = (pollItem: Poll, type: BottomSheetType, isVoted: boolean) => {
                // Use original item for settings, so goProfileAllowed reflects database value
                openBottomSheet(item, type, isVoted);
            };

            return (
                <PollItem
                    visibleItemIds={visibleItemIdsRef.current}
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

    // Handle scrollToIndex failure for items not yet rendered
    const onScrollToIndexFailed = useCallback((info: {
        index: number;
        highestMeasuredFrameIndex: number;
        averageItemLength: number;
    }) => {
        const wait = new Promise(resolve => setTimeout(resolve, 100));
        wait.then(() => {
            flatListRef.current?.scrollToIndex({
                index: info.index,
                animated: false,
                viewPosition: 0,
            });
        });
    }, []);

    return (
        <View style={[styles.container, { backgroundColor }]}>
            <DetailsHeader title={headerTitle || userData?.username || ""} onBackPress={onBack} />

            <FlatList
                ref={flatListRef}
                data={data}
                renderItem={renderPollItem}
                keyExtractor={(item) => item.id.toString()}
                showsVerticalScrollIndicator={false}
                onViewableItemsChanged={onViewableItemsChanged}
                viewabilityConfig={viewabilityConfig}
                extraData={visibleItemIds}
                initialNumToRender={Math.max(initialScrollIndex + 2, 5)}
                maxToRenderPerBatch={5}
                windowSize={5} // Memory optimization: Keep fewer items (videos) in memory
                removeClippedSubviews={false}
                onScrollToIndexFailed={onScrollToIndexFailed}
                contentContainerStyle={data.length === 0 ? styles.emptyContentContainer : undefined}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={[styles.emptyText, { color: text }]}>
                            {t("noPostsYet")}
                        </Text>
                    </View>
                }
            />

            <CustomBottomSheet
                ref={bottomSheetModalRef}
                containerStyle={styles.contentContainer}
                onDismiss={onSheetDismiss}
            >
                <PollsBottomSheetContent
                    bottomSheetType={bottomSheetType}
                    bottomSheetPollItem={bottomSheetPollItem}
                    bottomSheetPollItemIsVoted={bottomSheetPollItemIsVoted}
                    handleDismiss={handleDismiss}
                />
            </CustomBottomSheet>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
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
});
