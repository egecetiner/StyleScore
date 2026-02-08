import {
    Dimensions,
    TouchableOpacity,
    View,
    ActivityIndicator,
    Text,
    StyleSheet,
} from "react-native";
import { useRef, useCallback, useEffect, useMemo } from "react";
import { Poll } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { styles } from "./Polls.styles";
import SmallGridItem from "../MediaContainer/SmallGridItem";
import { FlashList } from "@shopify/flash-list";
import { useAuthContext } from "@/context/AuthContext";
import { useTranslation } from "react-i18next";
import { useUserPolls, getAllPollsFromInfiniteData } from "../../api/queries/usePollQueries";
import PollsGridSkeleton from "./PollsGridSkeleton";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

// Item size calculation - 3 columns with 2px total gap
const ITEM_WIDTH = (SCREEN_WIDTH - 3) / 3;
const ITEM_HEIGHT = ITEM_WIDTH * 1.25; // 4:5 aspect ratio

// Page size for infinite scroll
const PAGE_SIZE = 15;

interface GridPollProps {
    onItemPress: (item: Poll, index: number) => void;
    onPollsLoaded?: (polls: Poll[]) => void;
    refreshTrigger?: number; // Increment to trigger refresh
    userId?: string;
    onPaginationInfo?: (info: { loadMore: () => void; hasMore: boolean; isLoading: boolean }) => void;
}

const emptyStyles = StyleSheet.create({
    emptyText: {
        fontSize: 16,
        fontFamily: "ibmplexsans-regular",
        textAlign: "center",
        opacity: 0.6,
    },
});

export default function GridPoll({ onItemPress, onPollsLoaded, refreshTrigger, userId, onPaginationInfo }: GridPollProps) {
    const backgroundColor = useThemeColor("progressBarBackground");
    const borderColor = useThemeColor("borderColor");
    const textColor = useThemeColor("text");
    const { userData } = useAuthContext();
    const { t } = useTranslation();

    const viewabilityConfig = useRef({
        itemVisiblePercentThreshold: 50,
        minimumViewTime: 100,
    }).current;

    // Use TanStack Query infinite query for user polls
    const queryUserId = userId || userData?.id;
    const {
        data,
        isLoading,
        isFetchingNextPage,
        hasNextPage,
        fetchNextPage,
        refetch,
        isRefetching,
    } = useUserPolls(queryUserId, PAGE_SIZE);

    // Transform data to Poll array
    const fetchedPollData = useMemo(() => getAllPollsFromInfiniteData(data), [data]);
    // Notify parent when polls data changes (including vote updates)
    // Use `data` as dependency since it has a stable reference from React Query
    useEffect(() => {
        onPollsLoaded?.(fetchedPollData);
    }, [fetchedPollData, onPollsLoaded]);

    // Handle refresh trigger from parent
    const lastRefreshTrigger = useRef(refreshTrigger);
    useEffect(() => {
        if (refreshTrigger !== undefined && refreshTrigger !== lastRefreshTrigger.current) {
            lastRefreshTrigger.current = refreshTrigger;
            refetch();
        }
    }, [refreshTrigger, refetch]);

    const loadMore = useCallback(() => {
        if (hasNextPage && !isLoading && !isFetchingNextPage) {
            fetchNextPage();
        }
    }, [hasNextPage, isLoading, isFetchingNextPage, fetchNextPage]);

    // Notify parent about pagination state
    useEffect(() => {
        onPaginationInfo?.({
            loadMore,
            hasMore: !!hasNextPage,
            isLoading: isFetchingNextPage
        });
    }, [loadMore, hasNextPage, isFetchingNextPage, onPaginationInfo]);

    const renderGridItem = useCallback(({ item, index }: { item: Poll; index: number }) => {
        return (
            <TouchableOpacity
                style={[styles.gridItemContainer, { width: ITEM_WIDTH, height: ITEM_HEIGHT }]}
                onPress={() => onItemPress(item, index)}
            >
                <SmallGridItem
                    item={item}
                    width={ITEM_WIDTH}
                    height={ITEM_HEIGHT}
                    profileUserId={queryUserId}
                />
            </TouchableOpacity>
        )
    }, [onItemPress]);

    const renderFooter = useCallback(() => {
        if (!isFetchingNextPage) return null;
        return (
            <View style={{ padding: 16, alignItems: 'center' }}>
                <ActivityIndicator size="small" color={textColor} />
            </View>
        );
    }, [isFetchingNextPage, textColor]);

    // Show skeleton on initial load AND any subsequent refetch (except pagination)
    // This allows the skeleton to show "every time it opens" or updates, masking stale data.
    if (isLoading || (isRefetching && !isFetchingNextPage)) {
        return (
            <PollsGridSkeleton />
        );
    }

    // Empty state - no polls yet
    if (!isLoading && fetchedPollData.length === 0) {
        return (
            <View style={[styles.container, styles.gridContainer, { backgroundColor, borderColor, justifyContent: 'center', alignItems: 'center' }]}>
                <Text style={[emptyStyles.emptyText, { color: textColor }]}>
                    {t("noPostsYet")}
                </Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, styles.gridContainer, { backgroundColor, borderColor }]}>
            <FlashList
                showsVerticalScrollIndicator={false}
                data={fetchedPollData}
                keyExtractor={(item) => item.medias?.[0]?.id ?? item.id.toString()}
                renderItem={renderGridItem}
                numColumns={3}
                // @ts-ignore - FlashList types may not include this prop
                estimatedItemSize={ITEM_HEIGHT}
                drawDistance={400}
                estimatedListSize={{
                    height: SCREEN_HEIGHT,
                    width: SCREEN_WIDTH
                }}
                viewabilityConfig={viewabilityConfig}
                onEndReached={loadMore}
                onEndReachedThreshold={0.5}
                ListFooterComponent={renderFooter}
            />
        </View>
    )
}



