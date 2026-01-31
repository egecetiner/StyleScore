import React, { useState, useCallback, useRef, useMemo } from "react";
import {
    View,
    StyleSheet,
    ViewToken,
    Text,
    ActivityIndicator,
} from "react-native";
import { FlashList, FlashListRef } from "@shopify/flash-list";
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

    const flashListRef = useRef<FlashListRef<Poll>>(null);

    // Hide list until initial scroll is complete to prevent visual glitches
    const [isReady, setIsReady] = useState(initialScrollIndex === 0);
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

    const onViewableItemsChanged = useCallback(
        ({ viewableItems }: { viewableItems: ViewToken[] }) => {
            const newVisibleIds = viewableItems.map((item) => item.item.id);
            visibleItemIdsRef.current = newVisibleIds;
            setVisibleItemIds(newVisibleIds);
        },
        []
    );

    // Handle initial scroll on load
    const handleOnLoad = useCallback(() => {
        if (initialScrollIndex > 0 && !hasScrolledRef.current && data.length > 0) {
            hasScrolledRef.current = true;
            // Scroll to the target index
            flashListRef.current?.scrollToIndex({
                index: initialScrollIndex,
                animated: false,
            });
            // Small delay to ensure scroll completes before showing
            setTimeout(() => {
                setIsReady(true);
            }, 250);
        }
    }, [initialScrollIndex, data.length]);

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

    return (
        <View style={[styles.container, { backgroundColor }]}>
            <DetailsHeader title={headerTitle || userData?.username || ""} onBackPress={onBack} />

            <View style={{ flex: 1 }}>
                {/* Loading indicator while scrolling to initial position */}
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
                        keyExtractor={(item: Poll) => item.id.toString()}
                        showsVerticalScrollIndicator={false}
                        onViewableItemsChanged={onViewableItemsChanged}
                        viewabilityConfig={viewabilityConfig}
                        extraData={visibleItemIds}
                        // @ts-ignore - FlashList specific prop
                        estimatedItemSize={600}
                        drawDistance={2500}
                        onLoad={handleOnLoad}
                        contentContainerStyle={data.length === 0 ? styles.emptyContentContainer : undefined}
                        ListEmptyComponent={
                            <View style={styles.emptyContainer}>
                                <Text style={[styles.emptyText, { color: text }]}>
                                    {t("noPostsYet")}
                                </Text>
                            </View>
                        }
                    />
                </View>
            </View>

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

