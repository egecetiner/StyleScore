import { View, Text, StyleSheet, Pressable } from "react-native";
import { Image } from "expo-image";
import { useState } from "react";

import RandomGirl from "@/assets/images/randomGirl.png";
import { useThemeColor } from "@/hooks/useThemeColor";
import ProfileStats from "./ProfileStats";
import { BottomSheetType } from "@/utils/types";

interface Props {
    isOtherProfile?: boolean;
    openSheet: (type: BottomSheetType) => void
}

export default function ProfileRow({ isOtherProfile = false, openSheet }: Props) {
    const [isFollowed, setIsFollowed] = useState(false);

    const textColor = useThemeColor("text");
    const buttonBg = useThemeColor("buttonBackground");
    const followBg = useThemeColor("rateColor");

    const renderButton = (
        label: string,
        backgroundColor: string,
        onPress?: () => void,
        flex = false
    ) => (
        <Pressable
            onPress={onPress}
            style={[
                styles.button,
                flex && styles.flexButton,
                { backgroundColor },
            ]}
        >
            <Text style={[styles.buttonText, { color: textColor }]}>
                {label}
            </Text>
        </Pressable>
    );

    return (
        <View style={styles.profileRow}>
            <Image source={RandomGirl} contentFit="cover" style={styles.avatar} />

            <View style={styles.profileContent}>
                <ProfileStats
                    textColor={textColor}
                    stats={[
                        { value: 15, label: "anket" },
                        { value: 15, label: "takipçi" },
                        { value: 15, label: "takip" },
                    ]}
                />

                {isOtherProfile ? (
                    <View style={styles.actionRow}>
                        {renderButton(
                            isFollowed ? "Takibi Bırak" : "Takip Et",
                            isFollowed ? buttonBg : followBg,
                            () => setIsFollowed(p => !p),
                            true
                        )}
                        {renderButton("Mesaj", buttonBg, ()=> openSheet(BottomSheetType.Message), true)}
                    </View>
                ) : (
                    renderButton("Düzenle", buttonBg)
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    profileRow: {
        marginTop: 10,
        marginLeft: 21,
        flexDirection: "row",
    },

    avatar: {
        width: 85,
        height: 85,
        borderRadius: 100,
    },

    profileContent: {
        flex: 1,
        marginLeft: 25,
        marginRight: 30,
    },

    actionRow: {
        flexDirection: "row",
        gap: 10,
        marginTop: 16,
    },

    flexButton: {
        flex: 1,
    },

    button: {
        height: 32,
        paddingVertical: 6,
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center",
    },

    buttonText: {
        opacity: 0.6,
        fontFamily: "IBMPlexSansBold",
    },
});
