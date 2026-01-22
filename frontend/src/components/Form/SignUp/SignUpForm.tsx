import { useThemeColor } from "@/hooks/useThemeColor";
import { useMemo } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    ActivityIndicator,
} from "react-native";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";
import { useNavigation } from "expo-router";
import { useAuthContext } from "@/context/AuthContext";
import { routerPathnames } from "@/utils/constants/routes";
import { resetToPath } from "@/utils/helpers/navigationDispatch";
import PasswordField from "@/components/Form/PasswordField";
import EmailField from "@/components/Form/EmailField";
import { useTranslation } from "react-i18next";
import { useToast } from "@/context/ToastContext";
import { usePostHog } from "posthog-react-native";

type FormValues = {
    email: string;
    password: string;
};

interface EmailSignUpFormProps {
    styles: any;
    setIsEmailSignUp: (value: boolean) => void;
}

export default function EmailSignUpForm({ styles, setIsEmailSignUp }: EmailSignUpFormProps) {
    const { t } = useTranslation();
    const { showToast } = useToast();
    const navigation = useNavigation();
    const posthog = usePostHog();
    const { signup } = useAuthContext();

    // Theme colors
    const buttonDisabledBackground = useThemeColor("buttonDisabledBackground");
    const buttonDisabledText = useThemeColor("buttonDisabledText");
    const continueGoogle = useThemeColor("continueGoogle");
    const textColor = useThemeColor("text");
    const buttonBackground = useThemeColor("buttonBackground");
    const buttonText = useThemeColor("buttonText");
    const continueButtonText = useThemeColor("continueButtonText");
    const inputBackground = useThemeColor("inputBackground");
    const borderColor = useThemeColor("borderColor");

    // Validation schema
    const SignUpSchema = useMemo(
        () =>
            Yup.object({
                email: Yup.string()
                    .email(t("auth.validation.invalidEmail"))
                    .required(t("auth.validation.required")),
                password: Yup.string()
                    .min(6, t("auth.validation.minChars", { count: 6 }))
                    .required(t("auth.validation.required")),
            }),
        [t]
    );

    // Form setup
    const {
        control,
        handleSubmit,
        setError,
        formState: { isSubmitting, isValid, isDirty },
    } = useForm<FormValues>({
        resolver: yupResolver(SignUpSchema),
        mode: "onChange",
        defaultValues: {
            email: "",
            password: "",
        },
    });

    const isDisabled = !(isValid && isDirty) || isSubmitting;

    // Handle signup submission
    const onSubmit = async (values: FormValues) => {
        posthog?.capture("signup_attempt", { email: values.email });

        try {
            await signup(values.email, values.password);

            posthog?.capture("signup_success", { email: values.email });
            showToast(t("signupSuccessVerification"), {
                title: t("congrats"),
                variant: "success",
                duration: 3500,
            });

            // Navigate to lastStep after successful signup
            resetToPath(navigation, routerPathnames.lastStep);
        } catch (error: any) {
            console.error(error);
            let errorMessage = t("auth.errors.networkError");

            if (error.code === "auth/email-already-in-use") {
                errorMessage = t("auth.errors.userExists");
                posthog?.capture("signup_failed", {
                    email: values.email,
                    reason: "user_exists",
                });
            } else if (error.code === "auth/weak-password") {
                errorMessage = t("auth.validation.minChars", { count: 6 });
            } else if (error.code === "auth/invalid-email") {
                errorMessage = t("auth.validation.invalidEmail");
            }

            setError("email", {
                type: "manual",
                message: errorMessage,
            });
        }
    };

    return (
        <>
            <TouchableOpacity
                style={[
                    styles.socialButton,
                    { backgroundColor: continueGoogle },
                ]}
                onPress={() => setIsEmailSignUp(false)}
            >
                <Text style={[styles.socialText, { color: continueButtonText }]}>
                    {t("continueSocial")}
                </Text>
            </TouchableOpacity>


            <View style={styles.dividerRow}>
                <View style={[styles.divider, { borderColor }]} />
                <Text style={[styles.orText, { color: textColor }]}>{t("or")}</Text>
                <View style={[styles.divider, { borderColor }]} />
            </View>

            <EmailField
                control={control}
                styles={styles}
                textColor={textColor}
                inputBackground={inputBackground}
                borderColor={borderColor}
            />

            <PasswordField
                control={control}
                styles={styles}
                textColor={textColor}
                inputBackground={inputBackground}
                borderColor={borderColor}
                buttonDisabledText={buttonDisabledText}
            />

            <TouchableOpacity
                disabled={isDisabled}
                onPress={handleSubmit(onSubmit)}
                style={[
                    styles.submitButton,
                    {
                        backgroundColor: isDisabled
                            ? buttonDisabledBackground
                            : buttonBackground,
                    },
                ]}
            >
                {isSubmitting ? (
                    <ActivityIndicator color={buttonText} />
                ) : (
                    <Text
                        style={[
                            styles.submitText,
                            { color: isDisabled ? buttonDisabledText : buttonText },
                        ]}
                    >
                        {t("signup")}
                    </Text>
                )}
            </TouchableOpacity>
        </>
    );
}