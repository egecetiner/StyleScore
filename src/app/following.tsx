import { View, Text, StyleSheet, FlatList } from "react-native";
import { router } from "expo-router";
import BackIcon from "@/assets/icons/back.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { userData } from "@/utils/mockData";
import ProfileHeader from "@/components/Headers/ProfileHeader";
import FollowUserItem from "@/components/Profiles/FollowUserItem";

export default function Following() {
    const backgroundColor = useThemeColor("background");
    const textColor = useThemeColor("text");

    return (
        <View style={[styles.container, { backgroundColor }]}>
            <FlatList
                data={userData.following}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                    <FollowUserItem
                        user={item}
                        showFollowButton={true}
                        buttonLabel="Takipten Çık"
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
