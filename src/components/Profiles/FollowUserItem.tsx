import { View, Text, StyleSheet, Pressable } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import RandomGirl from "@/assets/images/randomGirl.png";
import { useThemeColor } from "@/hooks/useThemeColor";

type FollowUser = {
    id: number;
    username: string;
    name: string;
    gender: string;
    isFollowing?: boolean;
};

type Props = {
    user: FollowUser;
    showFollowButton?: boolean;
    buttonLabel?: string;
    following?: boolean
};

export default function FollowUserItem({ user, showFollowButton = true, buttonLabel, following=false }: Props) {
    const textColor = useThemeColor("text");
    const buttonBg = useThemeColor("buttonBackground");
    const backgroundColor = useThemeColor("background");
 const followBg = useThemeColor("rateColor");
    const handlePress = () => {
        // Navigate to other profile
        router.navigate({
            pathname: "/otherProfile",
            params: { userId: user.id },
        });
    };

    const getButtonLabel = () => {
        if (buttonLabel) return buttonLabel;
        if (user.isFollowing === undefined) return "Takipten Çık";
        return user.isFollowing ? "Takipten Çık" : "Takip Et";
    };
    return (
        <Pressable
            style={[styles.container, { backgroundColor }]}
            onPress={handlePress}
        >
            <View style={styles.leftContent}>
                <Image
                    source={RandomGirl}
                    contentFit="cover"
                    style={styles.avatar}
                />
                <View style={styles.userInfo}>
                    <Text style={[styles.username, { color: textColor }]}>
                        {user.username}
                    </Text>
                    <Text style={[styles.name, { color: textColor }]}>
                        {user.name}
                    </Text>
                </View>
            </View>

            {showFollowButton && (
                <Pressable
                    style={[styles.followButton, { backgroundColor: user.isFollowing || following ? buttonBg : followBg }]}
                    onPress={(e) => {
                        e.stopPropagation();
                        // Handle follow/unfollow action
                    }}
                >
                    <Text style={[styles.followButtonText, { color: textColor }]}>
                        {getButtonLabel()}
                    </Text>
                </Pressable>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 12,
        paddingHorizontal: 16,
    },

    leftContent: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
    },

    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
    },

    userInfo: {
        marginLeft: 12,
        flex: 1,
    },

    username: {
        fontFamily: "IBMPlexSansSemiBold",
        fontSize: 16,
    },

    name: {
        fontFamily: "IBMPlexSansRegular",
        fontSize: 14,
        opacity: 0.7,
        marginTop: 2,
    },

    followButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
        marginLeft: 12,
    },

    followButtonText: {
        fontFamily: "IBMPlexSansSemiBold",
        fontSize: 14,
        width: 90,
        textAlign: "center"
    },
});
