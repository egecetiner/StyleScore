import { useThemeColor } from "@/hooks/useThemeColor";
import { useMemo } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    Dimensions,
    ActivityIndicator,
} from "react-native";
import GoogleIcon from "@/assets/icons/google.svg";
import AppleIcon from "@/assets/icons/apple.svg";
import ScrollWrapper from "@/components/ScrollWrapper";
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
import { styles } from "./SignUp.styles";
import { useToast } from "@/context/ToastContext";
import { usePostHog } from "posthog-react-native";

type FormValues = {
    email: string;
    password: string;
};

export default function SignUpComponent() {
    const { t } = useTranslation();
    const { showToast } = useToast();
    const navigation = useNavigation();
    const posthog = usePostHog();

    const SignUpSchema = useMemo(() => Yup.object({
        email: Yup.string().email(t("auth.validation.invalidEmail")).required(t("auth.validation.required")),
        password: Yup.string().min(6, t("auth.validation.minChars", { count: 6 })).required(t("auth.validation.required")),
    }), [t]);

    const buttonDisabledBackground = useThemeColor("buttonDisabledBackground");
    const buttonDisabledText = useThemeColor("buttonDisabledText");
    const continueGoogle = useThemeColor("continueGoogle");
    const textColor = useThemeColor("text");
    const buttonBackground = useThemeColor("buttonBackground");
    const buttonText = useThemeColor("buttonText");
    const continueButtonText = useThemeColor("continueButtonText");
    const inputBackground = useThemeColor("inputBackground");
    const borderColor = useThemeColor("borderColor");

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

    const dynamicContainerBottom =
        800 - Dimensions.get("window").height > 0
            ? 100
            : 940 - Dimensions.get("window").height;

    const { signup } = useAuthContext();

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

            if (error.code === 'auth/email-already-in-use') {
                errorMessage = t("auth.errors.userExists");
                posthog?.capture("signup_failed", { email: values.email, reason: "user_exists" });
            } else if (error.code === 'auth/weak-password') {
                errorMessage = t("auth.validation.minChars", { count: 6 });
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = t("auth.validation.invalidEmail");
            }

            setError("email", {
                type: "manual",
                message: errorMessage,
            });
        }
    };

    return (
        <ScrollWrapper>
            <View style={[{ bottom: dynamicContainerBottom }]}>
                <Text style={[styles.title, { color: textColor }]}>{t("signup")}</Text>

                <View style={styles.socialRow}>
                    <TouchableOpacity
                        style={[styles.socialButton, { backgroundColor: continueGoogle }]}
                    >
                        <GoogleIcon />
                        <Text style={[styles.socialText, { color: continueButtonText }]}>
                            Google
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.socialButton,
                            styles.socialButtonLeft,
                            { backgroundColor: continueGoogle },
                        ]}
                    >
                        <AppleIcon
                            height={20}
                            width={20}
                            color={continueButtonText}
                            style={styles.appleIcon}
                        />
                        <Text style={[styles.socialText, { color: continueButtonText }]}>
                            Apple
                        </Text>
                    </TouchableOpacity>
                </View>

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

                <View style={styles.loginRow}>
                    <Text style={[styles.loginText, { color: textColor }]}>
                        {t("haveAccount")}
                    </Text>
                    <TouchableOpacity
                        onPress={() => resetToPath(navigation, routerPathnames.login)}
                    >
                        <Text style={styles.loginLink}>{t("login")}</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.policy}>
                    <Text style={[styles.policyText, { color: textColor }]}>
                        {t("termsConsent")}
                    </Text>
                    <TouchableOpacity>
                        <Text style={styles.policyLink}>{t("termsLink")}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </ScrollWrapper>
    );
}

