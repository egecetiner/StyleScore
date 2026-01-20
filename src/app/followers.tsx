import React from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import { FlashList } from "@shopify/flash-list";

import { useThemeColor } from "@/hooks/useThemeColor";
import { userData } from "@/utils/mockData";
import FollowUserItem from "@/components/Profiles/FollowUserItem";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function Followers() {

    const backgroundColor = useThemeColor("background");
    const textColor = useThemeColor("text");
    const buttonBg = useThemeColor("buttonDisabledBackground");
    const followBg = useThemeColor("rateColor");

    const colors = React.useMemo(() => ({
        textColor,
        buttonBg,
        backgroundColor,
        followBg
    }), [textColor, buttonBg, backgroundColor, followBg]);

    const renderItem = React.useCallback(({ item }: { item: any }) => (
        <FollowUserItem
            user={item}
            showFollowButton={true}
            colors={colors}
        />
    ), [colors]);

    // In a real app, use userId to fetch data. For now, we use global mock data.

    return (
        <View style={[styles.container, { backgroundColor }]}>
            <FlashList
                data={userData.followers}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                // @ts-ignore
                estimatedItemSize={70}
                drawDistance={400}
                estimatedListSize={{
                    height: SCREEN_HEIGHT,
                    width: SCREEN_WIDTH
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },

    listContent: {
        paddingVertical: 8,
    },
});
