import { View, StyleSheet, FlatList } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";
import { userData } from "@/utils/mockData";
import FollowUserItem from "@/components/Profiles/FollowUserItem";
import { useLocalSearchParams } from "expo-router";

export default function Following() {
    const { userId } = useLocalSearchParams();
    const backgroundColor = useThemeColor("background");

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
                        following={true}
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
