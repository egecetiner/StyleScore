
import { useEffect, useRef } from "react";
import { View, StyleSheet, Dimensions, Animated, Easing } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
// Size calculation matches GridPoll.tsx and VotedPollsGrid.tsx matching (W-2)/3
const ITEM_SIZE = (SCREEN_WIDTH - 2) / 3;
const ITEM_HEIGHT = ITEM_SIZE * 1.25; // 4:5 aspect ratio

interface PollsGridSkeletonProps {
    count?: number;
}

export default function PollsGridSkeleton({ count = 15 }: PollsGridSkeletonProps) {
    const borderColor = useThemeColor("borderColor");
    const backgroundColor = useThemeColor("progressBarBackground"); // Container background

    // Animation for pulse effect
    const opacity = useRef(new Animated.Value(0.3)).current;

    useEffect(() => {
        const pulse = Animated.sequence([
            Animated.timing(opacity, {
                toValue: 0.6,
                duration: 800,
                easing: Easing.ease,
                useNativeDriver: true,
            }),
            Animated.timing(opacity, {
                toValue: 0.3,
                duration: 800,
                easing: Easing.ease,
                useNativeDriver: true,
            })
        ]);

        Animated.loop(pulse).start();
    }, [opacity]);

    return (
        <View style={[styles.container, { borderColor, backgroundColor }]}>
            <View style={styles.gridContainer}>
                {Array.from({ length: count }).map((_, index) => (
                    <Animated.View
                        key={index}
                        style={{
                            width: ITEM_SIZE,
                            height: ITEM_HEIGHT,
                            backgroundColor: borderColor,
                            opacity,
                        }}
                    />
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        // Match GridPoll container styling
        borderTopWidth: 1,
        paddingTop: 1,
    },
    gridContainer: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 1, // 1px gap matching the (W-2)/3 math -> 3 items + 2 gaps = W
    },
});
