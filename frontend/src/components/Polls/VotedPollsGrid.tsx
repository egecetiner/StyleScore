import {
    Dimensions,
    TouchableOpacity,
    View,
    ActivityIndicator,
    Text,
    StyleSheet,
} from "react-native";
import { useRef, useCallback, useEffect } from "react";
import { Poll } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { styles } from "./Polls.styles";
import SmallGridItem from "../MediaContainer/SmallGridItem";
import { FlashList } from "@shopify/flash-list";
import { useAuthContext } from "@/context/AuthContext";
import { useTranslation } from "react-i18next";
import { useVotedPolls, getAllVotedPollsFromInfiniteData } from "../../api/queries/usePollQueries";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

// Page size for infinite scroll
const PAGE_SIZE = 15;

interface VotedPollsGridProps {
    onItemPress: (item: Poll, index: number) => void;
    onPollsLoaded?: (polls: Poll[]) => void;
    userId?: string;
    isActive?: boolean; // When true, triggers refetch
}

const emptyStyles = StyleSheet.create({
    emptyText: {
        fontSize: 16,
        fontFamily: "ibmplexsans-regular",
        textAlign: "center",
        opacity: 0.6,
    },
});

export default function VotedPollsGrid({ onItemPress, onPollsLoaded, userId, isActive = false }: VotedPollsGridProps) {
    const backgroundColor = useThemeColor("progressBarBackground");
    const borderColor = useThemeColor("borderColor");
    const textColor = useThemeColor("text");
    const { userData } = useAuthContext();
    const { t } = useTranslation();

    const viewabilityConfig = useRef({
        itemVisiblePercentThreshold: 50,
        minimumViewTime: 100,
    }).current;

    // Use TanStack Query infinite query for voted polls
    const queryUserId = userId || userData?.id;
    const {
        data,
        isLoading,
        isFetchingNextPage,
        hasNextPage,
        fetchNextPage,
        refetch,
    } = useVotedPolls(queryUserId, PAGE_SIZE);

    // Refetch when tab becomes active - best practice for TabView
    const wasActiveRef = useRef(false);
    useEffect(() => {
        if (isActive && !wasActiveRef.current) {
            // Tab just became active, refetch fresh data
            refetch();
        }
        wasActiveRef.current = isActive;
    }, [isActive, refetch]);

    // Transform data to Poll array
    const fetchedPollData = getAllVotedPollsFromInfiniteData(data);

    // Notify parent when polls are loaded
    const lastPollsLengthRef = useRef(0);
    useEffect(() => {
        if (fetchedPollData.length !== lastPollsLengthRef.current) {
            lastPollsLengthRef.current = fetchedPollData.length;
            onPollsLoaded?.(fetchedPollData);
        }
    }, [fetchedPollData, onPollsLoaded]);

    const loadMore = useCallback(() => {
        if (hasNextPage && !isLoading && !isFetchingNextPage) {
            fetchNextPage();
        }
    }, [hasNextPage, isLoading, isFetchingNextPage, fetchNextPage]);

    const renderGridItem = useCallback(({ item, index }: { item: Poll; index: number }) => {
        return (
            <TouchableOpacity
                style={styles.gridItemContainer}
                onPress={() => onItemPress(item, index)}
            >
                <SmallGridItem
                    item={item}
                    size={(Dimensions.get("window").width - 2) / 3}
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

    if (isLoading && fetchedPollData.length === 0) {
        return (
            <View style={[styles.container, styles.gridContainer, { backgroundColor, borderColor, justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={textColor} />
            </View>
        );
    }

    // Empty state - no voted polls yet
    if (!isLoading && fetchedPollData.length === 0) {
        return (
            <View style={[styles.container, styles.gridContainer, { backgroundColor, borderColor, justifyContent: 'center', alignItems: 'center' }]}>
                <Text style={[emptyStyles.emptyText, { color: textColor }]}>
                    {t("noVotedPollsYet")}
                </Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, styles.gridContainer, { backgroundColor, borderColor }]}>
            <FlashList
                showsVerticalScrollIndicator={false}
                data={fetchedPollData}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderGridItem}
                numColumns={3}
                // @ts-ignore
                estimatedItemSize={150}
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
