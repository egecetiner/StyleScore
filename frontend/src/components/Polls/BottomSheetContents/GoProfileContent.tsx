import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { MediaItemType, Poll } from "@/utils/types";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import { BottomSheetView } from "@gorhom/bottom-sheet";
import SmallMediaItem from "@/components/MediaContainer/SmallMediaItem";
import GenericButton from "@/components/GenericButton";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";
import { useTranslation } from "react-i18next";
import { useAuthContext } from "@/context/AuthContext";

const GoProfileContent = ({
    bottomSheetPollItem,
    handleDismiss,
}: {
    bottomSheetPollItem: Poll | undefined;
    handleDismiss: any
}) => {

    const [selectedIndex, setSelectedIndex] = useState<number | undefined>(undefined);
    const competitionBorderColor = useThemeColor("competitionBorderColor");
    const textColor = useThemeColor("text");
    const borderColor = useThemeColor("borderColor");
    const { t } = useTranslation();
    const { userData } = useAuthContext();

    return (
        <BottomSheetView>
            <View style={[styles.headerContainer, { borderColor }]}>
                <Text style={[styles.headerText, { color: textColor }]}>
                    {t("goProfileHeader")}
                </Text>
            </View>
            <View>
                <Text style={[styles.labelText, { color: textColor }]}>
                    {t("selectProfileToVisit")}
                </Text>

                <View style={[styles.mediaContainer, { justifyContent: bottomSheetPollItem?.medias.filter((media: MediaItemType) => !media.hasLeft && media.userId !== userData?.id && (media.goProfileAllowed ?? true)).length === 4 ? 'space-between' : 'space-evenly' }]}>
                    {bottomSheetPollItem?.medias
                        .filter((media: MediaItemType) => !media.hasLeft && media.userId !== userData?.id && (media.goProfileAllowed ?? true))
                        .map(
                            (media: MediaItemType, index: number) => (
                                <TouchableOpacity
                                    key={index}
                                    activeOpacity={1}
                                    style={[
                                        styles.mediaItem,
                                        {
                                            borderWidth:
                                                selectedIndex === index
                                                    ? 1.5
                                                    : 0,
                                            borderColor: competitionBorderColor,
                                        },
                                    ]}
                                    onPress={() => setSelectedIndex(index)}
                                >
                                    <SmallMediaItem
                                        media={media}
                                        isVisible={true}
                                        size={75}
                                    />
                                </TouchableOpacity>
                            )
                        )}
                </View>

                <GenericButton
                    disabled={selectedIndex === undefined}
                    containerStyle={styles.buttonContainer}
                    handlePress={() => {
                        handleDismiss()
                        if (selectedIndex !== undefined && bottomSheetPollItem?.medias) {
                            // Since we filtered out left users in map, we need to map back to original array if needed
                            // But actually filtered list indices might not match!
                            // Wait, the map index is from the filtered list.
                            // So we just need to get the media object from the filtered list.
                            const filteredMedias = bottomSheetPollItem?.medias.filter((media: MediaItemType) => !media.hasLeft && media.userId !== userData?.id && (media.goProfileAllowed ?? true));
                            const selectedMedia = filteredMedias[selectedIndex];
                            if (selectedMedia?.userId) {
                                router.navigate({
                                    pathname: routerPathnames.otherProfile,
                                    params: { id: selectedMedia.userId },
                                })
                            }
                        }
                    }

                    }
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
        justifyContent: "space-between",
        marginHorizontal: 24,
    },
    mediaItem: {
        borderRadius: 12,
        height: 78,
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
    infoContainer: {
        justifyContent: "center",
    },
    infoText: {
        marginTop: 20,
        textAlign: "center",
        fontFamily: "sen-regular",
        fontSize: 16,
        marginHorizontal: 24,
        marginBottom: 10,
        lineHeight: 25,
    },
});

export default GoProfileContent;
