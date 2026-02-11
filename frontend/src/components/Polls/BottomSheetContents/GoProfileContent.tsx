import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { MediaItemType, Poll } from "@/utils/types";
import { useState, useMemo, useCallback } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import { BottomSheetView } from "@gorhom/bottom-sheet";
import SmallMediaItem from "@/components/MediaContainer/SmallMediaItem";
import GenericButton from "@/components/GenericButton";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";
import { useTranslation } from "react-i18next";
import { useAuthContext } from "@/context/AuthContext";
import { useProfileContext } from "@/context/ProfileContext";

interface GoProfileContentProps {
    bottomSheetPollItem: Poll | undefined;
    handleDismiss: () => void;
}

const GoProfileContent = ({ bottomSheetPollItem, handleDismiss }: GoProfileContentProps) => {
    const [selectedIndex, setSelectedIndex] = useState<number | undefined>(undefined);

    // Theme colors
    const competitionBorderColor = useThemeColor("competitionBorderColor");
    const textColor = useThemeColor("text");
    const borderColor = useThemeColor("borderColor");

    // Hooks
    const { t } = useTranslation();
    const { userData } = useAuthContext();
    const { resetOtherProfileToGrid, currentViewingProfileId } = useProfileContext();

    // Filter media items: exclude left users, current user, currently viewed profile, and users with goProfileAllowed=false
    const filteredMedias = useMemo(() => {
        if (!bottomSheetPollItem?.medias) return [];

        return bottomSheetPollItem.medias.filter((media: MediaItemType) => {
            if (media.hasLeft) return false;
            if (media.userId === userData?.id) return false;
            if (media.userId?.toString() === currentViewingProfileId) return false;
            if (!(media.goProfileAllowed ?? true)) return false;
            return true;
        });
    }, [bottomSheetPollItem?.medias, userData?.id, currentViewingProfileId]);

    // Determine layout based on item count
    const containerJustify = filteredMedias.length === 4 ? "space-between" : "space-evenly";

    // Handle navigation to selected profile
    const handleGoPress = useCallback(() => {
        handleDismiss();

        if (selectedIndex === undefined) return;

        const selectedMedia = filteredMedias[selectedIndex];
        if (!selectedMedia?.userId) return;

        resetOtherProfileToGrid();
        router.navigate({
            pathname: routerPathnames.otherProfile,
            params: { id: selectedMedia.userId },
        });
    }, [selectedIndex, filteredMedias, handleDismiss, resetOtherProfileToGrid]);

    return (
        <BottomSheetView>
            {/* Header */}
            <View style={[styles.headerContainer, { borderColor }]}>
                <Text style={[styles.headerText, { color: textColor }]}>
                    {t("goProfileHeader")}
                </Text>
            </View>

            <View>
                {/* Label */}
                <Text style={[styles.labelText, { color: textColor }]}>
                    {t("selectProfileToVisit")}
                </Text>

                {/* Media Grid */}
                <View style={[styles.mediaContainer, { justifyContent: containerJustify }]}>
                    {filteredMedias.map((media, index) => {
                        const isSelected = selectedIndex === index;

                        return (
                            <TouchableOpacity
                                key={media.id ?? index}
                                activeOpacity={1}
                                style={[
                                    styles.mediaItem,
                                    {
                                        borderWidth: isSelected ? 1.5 : 0,
                                        borderColor: competitionBorderColor,
                                    },
                                ]}
                                onPress={() => setSelectedIndex(index)}
                            >
                                <SmallMediaItem
                                    media={media}
                                    width={75}
                                    height={94}
                                />
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Go Button */}
                <GenericButton
                    disabled={selectedIndex === undefined}
                    containerStyle={styles.buttonContainer}
                    handlePress={handleGoPress}
                    text={t("go")}
                />
            </View>
        </BottomSheetView>
    );
};

const styles = StyleSheet.create({
    headerContainer: {
        marginTop: 10,
        paddingHorizontal: 24,
        paddingBottom: 15,
        borderBottomWidth: 1,
        marginBottom: 20,
    },
    headerText: {
        textAlign: "center",
        fontFamily: "sen-bold",
        fontSize: 20,
    },
    labelText: {
        fontFamily: "sen-regular",
        fontSize: 16,
        marginHorizontal: 24,
        marginBottom: 6,
    },
    mediaContainer: {
        marginTop: 16,
        flexDirection: "row",
        marginHorizontal: 24,
    },
    mediaItem: {
        borderRadius: 12,
        height: 97,
        width: 78,
    },
    buttonContainer: {
        marginHorizontal: 24,
        height: 48,
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center",
        marginTop: 20,
        marginBottom: 20,
    },
});

export default GoProfileContent;
