import { useThemeColor } from "@/hooks/useThemeColor";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
    StyleSheet,
    View,
    Text,
    ActivityIndicator,
    useWindowDimensions,
} from "react-native";
import { useNavigation } from "expo-router";
import { useAuthContext } from "@/context/AuthContext";
import { SelectableList } from "@/components/SelectableList";
import {
    useGenderSingularLabels,
    genderTypes,
} from "@/utils/constants/basicConstants";
import ScrollWrapper from "@/components/ScrollWrapper";
import { routerPathnames } from "@/utils/constants/routes";
import { resetToPath } from "@/utils/helpers/navigationDispatch";

export default function LastStepComponent() {
    const { t } = useTranslation();
    const buttonDisabledText = useThemeColor("buttonDisabledText");
    const textColor = useThemeColor("text");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const fetchGenders = useGenderSingularLabels();
    const navigation = useNavigation();
    const { updateUserStatus } = useAuthContext();
    const { height } = useWindowDimensions();

    // Cihaz yüksekliğine göre dinamik değerler
    const getResponsiveValues = () => {
        if (height < 700) {
            // Küçük ekranlar (iPhone SE, iPhone 8, vb.)
            return {
                marginTop: -40,
                titleSize: 32,
                descriptionMarginTop: 16,
                descriptionMarginBottom: 24,
            };
        } else if (height < 850) {
            // Orta boy ekranlar (iPhone 13, iPhone 14, vb.)
            return {
                marginTop: -60,
                titleSize: 40,
                descriptionMarginTop: 20,
                descriptionMarginBottom: 32,
            };
        } else {
            // Büyük ekranlar (iPhone 14 Pro Max, iPhone 15 Pro Max, vb.)
            return {
                marginTop: -20,
                titleSize: 44,
                descriptionMarginTop: 24,
                descriptionMarginBottom: 40,
            };
        }
    };

    const responsiveValues = getResponsiveValues();

    const handleGenderSelect = async (gender: string) => {
        if (isSubmitting) return;

        setIsSubmitting(true);
        try {
            // Map frontend gender to backend gender enum
            let backendGender = gender.toUpperCase();
            // Handle special cases
            if (backendGender === "OTHERS") backendGender = "OTHER";

            await updateUserStatus({
                lastStepDone: true,
                gender: backendGender
            });
            resetToPath(navigation, routerPathnames.welcome);
        } catch (error) {
            console.error("Failed to update status", error);
            setIsSubmitting(false);
        }
    };

    if (isSubmitting) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={textColor} />
            </View>
        );
    }

    return (
        <ScrollWrapper>
            <View style={[styles.container, { marginTop: responsiveValues.marginTop }]}>
                <Text style={[styles.title, { color: textColor, fontSize: responsiveValues.titleSize }]}>
                    {t("auth.lastStepTitle")}
                </Text>
                <Text
                    style={[
                        styles.description,
                        {
                            color: buttonDisabledText,
                            marginTop: responsiveValues.descriptionMarginTop,
                            marginBottom: responsiveValues.descriptionMarginBottom,
                        }
                    ]}
                >
                    {t("auth.lastStepDescriptionGender")}
                </Text>

                <View style={styles.listContainer}>
                    <SelectableList
                        containerStyle={{ height: 60, justifyContent: "center", alignItems: "center" }}
                        hasGenderIcons
                        iconFixedLeft
                        activeOpacity={0.5}
                        label={fetchGenders}
                        items={genderTypes}
                        toggleSelection={(item: unknown) => handleGenderSelect(item as string)}
                    />
                </View>
            </View>
        </ScrollWrapper>
    );
}

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    container: {
        flex: 1,
    },
    title: {
        fontFamily: "sen-bold",
        textAlign: "center",
    },
    description: {
        fontFamily: "sen-regular",
        fontSize: 16,
        marginHorizontal: 40,
        textAlign: "justify",
    },
    listContainer: {
        marginHorizontal: 20,
    },
});