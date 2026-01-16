import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { MediaItemType, Poll } from "@/utils/types";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import { BottomSheetView } from "@gorhom/bottom-sheet";
import SmallMediaItem from "@/components/MediaContainer/SmallMediaItem";
import GenericButton from "@/components/GenericButton";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";

const GoProfileContent = ({
    bottomSheetPollItem,
    handleDismiss,
}: {
    bottomSheetPollItem: Poll | undefined;
    handleDismiss: any
}) => {

    const [userId, setUserId] = useState<any>(undefined);
    const competitionBorderColor = useThemeColor("competitionBorderColor");
    const textColor = useThemeColor("text");
    const borderColor = useThemeColor("borderColor");

    return (
        <BottomSheetView>
            <View style={[styles.headerContainer, { borderColor }]}>
                <Text style={[styles.headerText, { color: textColor }]}>
                    Profile Git
                </Text>
            </View>
            <View>
                <Text style={[styles.labelText, { color: textColor }]}>
                    Profiline gitmek istediğin kişiyi seç
                </Text>

                <View style={[styles.mediaContainer, { justifyContent: bottomSheetPollItem?.medias.some(m => m.hasLeft) ? 'space-evenly' : 'space-between' }]}>
                    {bottomSheetPollItem?.medias
                        .filter((media: MediaItemType) => !media.hasLeft)
                        .map(
                            (media: MediaItemType, index: number) => (
                                <TouchableOpacity
                                    key={index}
                                    activeOpacity={1}
                                    style={[
                                        styles.mediaItem,
                                        {
                                            borderWidth:
                                                userId === media.userId
                                                    ? 1.5
                                                    : 0,
                                            borderColor: competitionBorderColor,
                                        },
                                    ]}
                                    onPress={() => setUserId(media.userId)}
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
                    disabled={userId === undefined}
                    containerStyle={styles.buttonContainer}
                    handlePress={() => {
                        handleDismiss()
                        router.navigate({
                            pathname: routerPathnames.otherProfile,
                            params: { id: userId },
                        })
                    }

                    }
                    text="Git"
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
        fontFamily: "SenBold",
        fontSize: 20,
    },
    labelText: {
        fontFamily: "SenBold",
        fontSize: 16,
        marginHorizontal: 24,
        marginBottom: 6,
    },
    mediaContainer: {
        marginTop: 8,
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
        fontFamily: "Sen",
        fontSize: 16,
        marginHorizontal: 24,
        marginBottom: 10,
        lineHeight: 25,
    },
});

export default GoProfileContent;
