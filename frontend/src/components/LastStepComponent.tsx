import { useThemeColor } from "@/hooks/useThemeColor";
import { useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    Dimensions,
    Keyboard,
    ActivityIndicator,
} from "react-native";
import { useNavigation } from "expo-router";
import { useAuthContext } from "@/context/AuthContext";
import CustomBottomSheet from "@/components/CustomBottomSheet";
import { SelectableList } from "@/components/SelectableList";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import {
    genderIcons,
    useGenderSingularLabels,
    genderTypes,
} from "@/utils/constants/basicConstants";
import ScrollWrapper from "@/components/ScrollWrapper";
import { routerPathnames } from "@/utils/constants/routes";
import { resetToPath } from "@/utils/helpers/navigationDispatch";
import { useForm } from "react-hook-form";

interface FormData {
    gender: string;
}

export default function LastStepComponent() {
    const { t } = useTranslation();
    const buttonDisabledBackground = useThemeColor("buttonDisabledBackground");
    const buttonDisabledText = useThemeColor("buttonDisabledText");
    const textColor = useThemeColor("text");
    const placeholderColor = useThemeColor("placeholderColor");
    const buttonBackground = useThemeColor("buttonBackground");
    const buttonText = useThemeColor("buttonText");
    const inputBackground = useThemeColor("inputBackground");
    const borderColor = useThemeColor("borderColor");

    const {
        handleSubmit,
        watch,
        setValue,
        formState: { isSubmitting },
    } = useForm<FormData>({
        defaultValues: {
            gender: "",
        },
        mode: "onChange",
    });

    const formData = watch();
    const fetchGenders = useGenderSingularLabels();
    const IconComponent =
        genderIcons[formData.gender as keyof typeof genderIcons];

    const isDisabled = formData.gender === "" || isSubmitting;
    const bottomSheetModalRef = useRef<BottomSheetModal>(null);
    const navigation = useNavigation();
    const { updateUserStatus } = useAuthContext();

    const handleSnapPress = useCallback(() => {
        Keyboard.dismiss();
        bottomSheetModalRef.current?.present();
    }, []);

    const onSubmit = async (data: FormData) => {
        try {
            // Map frontend gender to backend gender enum
            let backendGender = data.gender.toUpperCase();
            // Handle special cases
            if (backendGender === "OTHERS") backendGender = "OTHER";

            await updateUserStatus({
                lastStepDone: true,
                gender: backendGender
            });
            resetToPath(navigation, routerPathnames.welcome);
        } catch (error) {
            console.error("Failed to update status", error);
        }
    };
    return (
        <>
            <ScrollWrapper>
                <View
                    style={{
                        bottom:
                            800 - Dimensions.get("window").height > 0
                                ? 100
                                : 940 - Dimensions.get("window").height,
                    }}
                >
                    <Text
                        style={[styles.title, { color: textColor }]}
                    >
                        {t("auth.lastStepTitle")}
                    </Text>
                    <Text
                        style={[styles.description, { color: buttonDisabledText }]}
                    >
                        {t("auth.lastStepDescriptionGender")}
                    </Text>

                    <TouchableOpacity
                        style={[
                            styles.menuText,
                            { backgroundColor: inputBackground, borderColor: borderColor },
                        ]}
                        onPress={handleSnapPress}
                    >
                        <View style={styles.menuContent}>
                            {IconComponent && (
                                <IconComponent
                                    width={18}
                                    height={18}
                                    style={styles.icon}
                                />
                            )}

                            <Text
                                style={[
                                    styles.menuTextLabel,
                                    { color: formData.gender ? textColor : placeholderColor },
                                ]}
                            >
                                {formData.gender ? (fetchGenders as any)[formData.gender] : t("auth.genderPlaceholder")}
                            </Text>
                        </View>

                    </TouchableOpacity>

                    <CustomBottomSheet
                        ref={bottomSheetModalRef}
                        containerStyle={styles.contentContainer}
                    >
                        <SelectableList
                            hasGenderIcons
                            label={fetchGenders}
                            items={genderTypes}
                            toggleSelection={(item: any) => {
                                setValue("gender", item);
                                bottomSheetModalRef.current?.dismiss();
                            }}
                        />
                    </CustomBottomSheet>

                    <TouchableOpacity
                        onPress={handleSubmit(onSubmit)}
                        disabled={isDisabled}
                        style={[
                            styles.continueButton,
                            {
                                backgroundColor: isDisabled
                                    ? buttonDisabledBackground
                                    : buttonBackground,
                            }
                        ]}
                    >
                        {isSubmitting ? (
                            <ActivityIndicator size="small" color={buttonText} />
                        ) : (
                            <Text
                                style={[
                                    styles.continueButtonText,
                                    {
                                        color: isDisabled ? buttonDisabledText : buttonText,
                                    }
                                ]}
                            >
                                {t("auth.continue")}
                            </Text>
                        )}
                    </TouchableOpacity>
                </View>
            </ScrollWrapper >
        </>
    );
}

const styles = StyleSheet.create({
    contentContainer: {
        marginTop: 10,
        paddingBottom: 20,
    },
    itemContainer: {
        marginLeft: 32,
        marginRight: 32,
        paddingBottom: 15,
        paddingTop: 15,
    },
    itemText: {
        fontSize: 16,
    },
    menuText: {
        paddingRight: 16,
        paddingLeft: 16,
        height: 46,
        marginBottom: 24,
        borderRadius: 8,
        borderWidth: 0.5,
        marginHorizontal: 40,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexDirection: "row",
    },
    menuTextLabel: {
        fontSize: 14,
        fontFamily: "sen-regular",
    },
    title: {
        fontFamily: "sen-bold",
        fontSize: 40,
        textAlign: "center",
    },
    description: {
        fontFamily: "sen-regular",
        fontSize: 16,
        marginTop: 20,
        marginBottom: 32,
        marginHorizontal: 40,
        textAlign: "justify",
    },
    menuContent: {
        flexDirection: "row",
        alignItems: "center"
    },
    icon: {
        marginRight: 12
    },
    continueButton: {
        marginHorizontal: 40,
        height: 48,
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center",
    },
    continueButtonText: {
        fontFamily: "ibmplexsans-bold",
        fontSize: 14,
    },
});
