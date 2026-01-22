import {
    Dimensions,
    TouchableOpacity,
    View,
    ActivityIndicator,
    Text,
    StyleSheet,
} from "react-native";
import { useState, useRef, useCallback, useEffect } from "react";
import { Poll, PollType } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { styles } from "./Polls.styles";
import SmallGridItem from "../MediaContainer/SmallGridItem";
import { FlashList } from "@shopify/flash-list";
import { getUserPolls, PollResponse } from "@/api/client";
import { useAuthContext } from "@/context/AuthContext";
import { useTranslation } from "react-i18next";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

// Initial page size - just enough for visible grid (4 rows x 3 columns)
const INITIAL_PAGE_SIZE = 12;
const LOAD_MORE_SIZE = 12;

interface GridPollProps {
    onItemPress: (item: Poll, index: number) => void;
    onPollsLoaded?: (polls: Poll[]) => void;
    refreshTrigger?: number; // Increment to trigger refresh
}

// Transform API response to frontend Poll type
const transformPollResponse = (poll: PollResponse): Poll => {
    const medias = poll.media.map(m => ({
        uri: m.url,
        type: m.type.toLowerCase() as 'image' | 'video',
        userId: m.userId || undefined,
    }));

    const basePoll = {
        id: poll.id as any,
        medias,
        createdAt: poll.createdAt,
        commentsAllowed: poll.commentsAllowed,
        messagesAllowed: poll.messagesAllowed,
        messageCount: poll.messageCount,
        comments: [],
        creatorId: poll.creatorId as any,
    };

    // Return appropriate poll type based on backend type
    switch (poll.type) {
        case 'HOT_OR_NOT':
            return {
                ...basePoll,
                pollType: PollType.HotOrNot,
                title: poll.title || '',
                votes: { all: poll.voteCount, hot: {}, not: {} },
            } as Poll;
        case 'BEST_PIECE':
            return {
                ...basePoll,
                pollType: PollType.BestPiece,
                title: poll.title || '',
                votes: { all: poll.voteCount, first: {}, second: {}, third: {}, fourth: {} },
            } as Poll;
        case 'RATE_IT':
            return {
                ...basePoll,
                pollType: PollType.RateIt,
                title: poll.title || '',
                votes: { all: { totalVotes: poll.voteCount, totalScore: 0 } },
            } as Poll;
        case 'COMPETITION':
            return {
                ...basePoll,
                pollType: PollType.Competition,
                isReady: poll.isReady,
                participants: poll.participants,
                votes: {
                    all: { first: 0, second: 0, third: 0, fourth: 0, total: poll.voteCount, count: poll.voteCount }
                },
            } as Poll;
        default:
            // Default to HotOrNot type
            return {
                ...basePoll,
                pollType: PollType.HotOrNot,
                title: poll.title || '',
                votes: { all: poll.voteCount, hot: {}, not: {} },
            } as Poll;
    }
};

export default function GridPoll({ onItemPress, onPollsLoaded, refreshTrigger }: GridPollProps) {
    const backgroundColor = useThemeColor("progressBarBackground");
    const borderColor = useThemeColor("borderColor");
    const textColor = useThemeColor("text");
    const { userData } = useAuthContext();
    const { t } = useTranslation();

    const [fetchedPollData, setFetchedPollData] = useState<Poll[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [nextCursor, setNextCursor] = useState<string | null>(null);
    const [hasMore, setHasMore] = useState(true);

    const viewabilityConfig = useRef({
        itemVisiblePercentThreshold: 50,
        minimumViewTime: 100,
    }).current;

    const fetchPolls = useCallback(async (cursor?: string) => {
        if (!userData?.id) return;
        
        const isInitialLoad = !cursor;
        if (!isInitialLoad) setIsLoadingMore(true);
        
        try {
            const limit = isInitialLoad ? INITIAL_PAGE_SIZE : LOAD_MORE_SIZE;
            const response = await getUserPolls(userData.id, cursor, limit);
            const transformedPolls = response.data.map(transformPollResponse);
            
            if (cursor) {
                setFetchedPollData(prev => {
                    const newPolls = [...prev, ...transformedPolls];
                    onPollsLoaded?.(newPolls);
                    return newPolls;
                });
            } else {
                setFetchedPollData(transformedPolls);
                onPollsLoaded?.(transformedPolls);
            }
            
            setNextCursor(response.nextCursor);
            setHasMore(response.hasMore);
        } catch (error) {
            console.error('Error fetching user polls:', error);
        } finally {
            setIsLoading(false);
            setIsLoadingMore(false);
        }
    }, [userData?.id, onPollsLoaded]);

    // Initial fetch - only runs once when component mounts or userId changes
    const hasFetchedRef = useRef(false);
    const lastRefreshTrigger = useRef(refreshTrigger);
    
    useEffect(() => {
        // Initial load
        if (userData?.id && !hasFetchedRef.current) {
            hasFetchedRef.current = true;
            fetchPolls();
            return;
        }
        
        // Refresh when trigger changes
        if (refreshTrigger !== undefined && refreshTrigger !== lastRefreshTrigger.current) {
            lastRefreshTrigger.current = refreshTrigger;
            setIsLoading(true);
            setFetchedPollData([]);
            setNextCursor(null);
            setHasMore(true);
            fetchPolls();
        }
    }, [userData?.id, fetchPolls, refreshTrigger]);

    const loadMore = useCallback(() => {
        if (hasMore && nextCursor && !isLoading && !isLoadingMore) {
            fetchPolls(nextCursor);
        }
    }, [hasMore, nextCursor, isLoading, isLoadingMore, fetchPolls]);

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
        if (!isLoadingMore) return null;
        return (
            <View style={{ padding: 16, alignItems: 'center' }}>
                <ActivityIndicator size="small" color={textColor} />
            </View>
        );
    }, [isLoadingMore, textColor]);

    if (isLoading && fetchedPollData.length === 0) {
        return (
            <View style={[styles.container, styles.gridContainer, { backgroundColor, borderColor, justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={textColor} />
            </View>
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

const emptyStyles = StyleSheet.create({
    emptyText: {
        fontSize: 16,
        fontFamily: "ibmplexsans-regular",
        textAlign: "center",
        opacity: 0.6,
    },
});

