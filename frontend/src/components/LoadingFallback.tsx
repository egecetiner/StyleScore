import React from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";

/**
 * Reusable loading fallback component for React.lazy Suspense boundaries.
 * Displays a centered ActivityIndicator with the current theme's colors.
 */
export function LoadingFallback() {
    const backgroundColor = useThemeColor("background");
    const textColor = useThemeColor("text");

    return (
        <View style={[styles.container, { backgroundColor }]}>
            <ActivityIndicator size="large" color={textColor} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
});

export default LoadingFallback;
