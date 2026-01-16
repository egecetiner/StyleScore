import React from "react";
import { View, StyleSheet, FlatList } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";
import { userData } from "@/utils/mockData";
import FollowUserItem from "@/components/Profiles/FollowUserItem";
import { useLocalSearchParams } from "expo-router";

export default function Following() {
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
            buttonLabel="Takipten Çık"
            following={true}
            colors={colors}
        />
    ), [colors]);

    return (
        <View style={[styles.container, { backgroundColor }]}>
            <FlatList
                data={userData.following}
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
