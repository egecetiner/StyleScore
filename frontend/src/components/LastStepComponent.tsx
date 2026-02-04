import { useThemeColor } from "@/hooks/useThemeColor";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    Dimensions,
    TextInput,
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
import { useForm, Controller } from "react-hook-form";
import { checkUsernameAvailability } from "@/api/client";

interface FormData {
    username: string;
    gender: string;
}

// Debounce helper
const debounce = <T extends (...args: any[]) => any>(fn: T, delay: number) => {
    let timeoutId: NodeJS.Timeout;
    return (...args: Parameters<T>): Promise<ReturnType<T>> => {
        return new Promise((resolve) => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => resolve(fn(...args)), delay);
        });
    };
};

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
    const errorColor = "#E74C4C";

    const {
        control,
        handleSubmit,
        watch,
        setValue,
        formState: { errors, isSubmitting, isValidating },
    } = useForm<FormData>({
        defaultValues: {
            username: "",
            gender: "",
        },
        mode: "onChange",
    });

    const formData = watch();
    const fetchGenders = useGenderSingularLabels();
    const IconComponent =
        genderIcons[formData.gender as keyof typeof genderIcons];

    const isDisabled = formData.username.trim() === "" || formData.gender === "" || isSubmitting || isValidating;
    const bottomSheetModalRef = useRef<BottomSheetModal>(null);
    const navigation = useNavigation();
    const { updateUserStatus } = useAuthContext();

    // Debounced username availability check (500ms delay)
    const debouncedCheckAvailability = useRef(
        debounce(checkUsernameAvailability, 500)
    ).current;

    const handleSnapPress = useCallback(() => {
        Keyboard.dismiss();
        bottomSheetModalRef.current?.present();
    }, []);

    const validateUsername = async (value: string): Promise<string | true> => {
        if (!value || value.trim() === "") {
            return t("auth.nicknameRequired");
        }
        if (value.length < 3) {
            return t("auth.nicknameTooShort");
        }
        if (value.length > 20) {
            return t("auth.nicknameTooLong");
        }
        // Only allow letters, numbers, and underscores
        if (!/^[a-zA-Z0-9_]+$/.test(value)) {
            return t("auth.usernameInvalidChars");
        }

        // Check availability from backend with debounce
        try {
            const isAvailable = await debouncedCheckAvailability(value);
            if (!isAvailable) {
                return t("auth.nicknameAlreadyTaken");
            }
        } catch (error) {
            console.warn("Username availability check failed:", error);
            // Fail validation to prevent user from thinking it's fine
            // But maybe we want to allow retry?
            // Returning a string message fails validation.
            return "Network error checking username availability.";
        }
        return true;
    };

    const onSubmit = async (data: FormData) => {
        try {
            // Map frontend gender to backend gender enum
            let backendGender = data.gender.toUpperCase();
            // Handle special cases
            if (backendGender === "OTHERS") backendGender = "OTHER";

            await updateUserStatus({
                lastStepDone: true,
                username: data.username,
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
                        {t("auth.lastStepDescription")}
                    </Text>

                    <Controller
                        control={control}
                        name="username"
                        rules={{
                            validate: validateUsername,
                        }}
                        render={({ field, fieldState }) => (
                            <View>
                                <View style={styles.inputContainer}>
                                    <TextInput
                                        placeholder={t("auth.nicknamePlaceholder")}
                                        onChangeText={field.onChange}
                                        onBlur={field.onBlur}
                                        value={field.value}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        style={[
                                            styles.textInput,
                                            {
                                                color: textColor,
                                                backgroundColor: inputBackground,
                                                borderColor: fieldState.error ? errorColor : borderColor,
                                            },
                                        ]}
                                        placeholderTextColor={placeholderColor}
                                    />
                                    {isValidating && (
                                        <ActivityIndicator
                                            size="small"
                                            color={textColor}
                                            style={styles.loadingIndicator}
                                        />
                                    )}
                                </View>
                                {fieldState.error && (
                                    <Text style={[styles.errorText, { color: errorColor }]}>
                                        {fieldState.error.message}
                                    </Text>
                                )}
                            </View>
                        )}
                    />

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
                        disabled={isDisabled || !!errors.username}
                        style={[
                            styles.continueButton,
                            {
                                backgroundColor: (isDisabled || !!errors.username)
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
                                        color: (isDisabled || !!errors.username) ? buttonDisabledText : buttonText,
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
    textInput: {
        fontSize: 14,
        fontFamily: "sen-regular",
        paddingVertical: "auto",
        alignSelf: "stretch",
        marginHorizontal: 40,
        marginBottom: 16,
        borderWidth: 0.5,
        borderRadius: 8,
        display: "flex",
        paddingRight: 16,
        paddingLeft: 16,
        paddingBottom: 8,
        paddingTop: 8,
        height: 48,
    },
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
    inputContainer: {
        position: "relative",
    },
    loadingIndicator: {
        position: "absolute",
        right: 56,
        top: 14,
    },
    errorText: {
        fontSize: 12,
        fontFamily: "sen-regular",
        marginHorizontal: 40,
        marginTop: -12,
        marginBottom: 12,
    },
});
