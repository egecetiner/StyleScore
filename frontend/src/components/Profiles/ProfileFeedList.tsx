import React, { useState, useCallback, useRef, useMemo, useEffect } from "react";
import {
    FlatList,
    View,
    StyleSheet,
    ViewToken,
} from "react-native";
import { BottomSheetModal } from "@gorhom/bottom-sheet";

import { BottomSheetType, Poll } from "@/utils/types";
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
            return (
                <PollItem
                    visibleItemIds={visibleItemIdsRef.current}
                    item={{ ...item, goProfileAllowed: allowProfileNavigation ?? false }}
                    isVoteRequired={!!isOtherProfile}
                    openBottomSheet={openBottomSheet}
                    resultGender={genderTypes}
                    colors={colors}
                    isHomeFeed={false}
                    isOtherProfile={isOtherProfile}
                />
            );
        },
        [openBottomSheet, colors, allowProfileNavigation]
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
                windowSize={15}
                removeClippedSubviews={false}
                onScrollToIndexFailed={onScrollToIndexFailed}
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
});
