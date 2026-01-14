import { View, Text, StyleSheet, FlatList } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import BackIcon from "@/assets/icons/back.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { userData } from "@/utils/mockData";
import ProfileHeader from "@/components/Headers/ProfileHeader";
import FollowUserItem from "@/components/Profiles/FollowUserItem";

export default function Followers() {
    const { userId } = useLocalSearchParams();
    const backgroundColor = useThemeColor("background");
    const textColor = useThemeColor("text");

    // In a real app, use userId to fetch data. For now, we use global mock data.

    return (
        <View style={[styles.container, { backgroundColor }]}>
            <FlatList
                data={userData.followers}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                    <FollowUserItem
                        user={item}
                        showFollowButton={true}
                    />
                )}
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
