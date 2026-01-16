import React from "react";
import { View, StyleSheet, FlatList } from "react-native";
import {  useLocalSearchParams } from "expo-router";
import { useThemeColor } from "@/hooks/useThemeColor";
import { userData } from "@/utils/mockData";
import FollowUserItem from "@/components/Profiles/FollowUserItem";

export default function Followers() {
    const { userId } = useLocalSearchParams();
    const backgroundColor = useThemeColor("background");
    const textColor = useThemeColor("text");
    const buttonBg = useThemeColor("buttonBackground");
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
            <FlatList
                data={userData.followers}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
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
