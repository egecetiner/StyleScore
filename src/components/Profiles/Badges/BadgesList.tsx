import { Dimensions, StyleSheet } from "react-native";
import { Badge, BadgeCategory, BadgeRank, BadgeTimeframe } from "@/utils/types";
import BadgeItem from "./BadgeItem";
import { useMemo, useCallback } from "react";
import { FlashList } from "@shopify/flash-list";

interface Props {
    badges?: Badge[];
}

// Canonical list of all possible badges
const ALL_BADGE_TYPES: { category: BadgeCategory; timeframe: BadgeTimeframe; rank: BadgeRank }[] = [];
const categories: BadgeCategory[] = ['Stylist', 'Champion', 'Style'];
const timeframes: BadgeTimeframe[] = ['Daily', 'Weekly', 'Monthly'];
const ranks: BadgeRank[] = [1, 2, 3];

categories.forEach(cat => {
    timeframes.forEach(tf => {
        ranks.forEach(r => {
            ALL_BADGE_TYPES.push({ category: cat, timeframe: tf, rank: r });
        });
    });
});

export default function BadgesList({ badges = [] }: Props) {
    const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

    const itemWidth = SCREEN_WIDTH / 3;

    // Aggregate user badges
    const badgeCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        badges.forEach(b => {
            const key = `${b.category}-${b.timeframe}-${b.rank}`;
            counts[key] = (counts[key] || 0) + 1;
        });
        return counts;
    }, [badges]);

    const renderItem = useCallback(({ item }: { item: typeof ALL_BADGE_TYPES[0] }) => {
        const key = `${item.category}-${item.timeframe}-${item.rank}`;
        const count = badgeCounts[key] || 0;
        const isEarned = count > 0;

        // If earned, use one of the user's badges (mostly for date if needed, though we might just show latest or generic)
        // For now, we construct a display object.
        const displayBadge: Badge = {
            id: -1, // Dummy ID
            category: item.category,
            timeframe: item.timeframe,
            rank: item.rank,
            date: '', // Date might vary if multiple, we can perhaps show latest date or omit
        };

        return (
            <BadgeItem
                badge={displayBadge}
                width={itemWidth}
                isEarned={isEarned}
                count={count}
            />
        );
    }, [badgeCounts, itemWidth]);

    return (
        <FlashList
            data={ALL_BADGE_TYPES}
            keyExtractor={(item) => `${item.category}-${item.timeframe}-${item.rank}`}
            renderItem={renderItem}
            numColumns={3}
            contentContainerStyle={styles.listContent}
            // @ts-ignore
            estimatedItemSize={120}
            drawDistance={400}
            estimatedListSize={{
                height: SCREEN_HEIGHT,
                width: SCREEN_WIDTH
            }}
        />
    );
}

const styles = StyleSheet.create({
    listContent: {
        paddingBottom: 16,
        paddingTop: 8
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 50
    },
    emptyText: {
        fontSize: 16,
        opacity: 0.5,
        fontFamily: 'ibmplexsans-regular'
    }
});
