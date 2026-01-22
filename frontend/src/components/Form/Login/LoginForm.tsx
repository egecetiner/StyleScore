import { useMemo } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    ActivityIndicator,
    Keyboard,
} from "react-native";
import { useNavigation, useRouter } from "expo-router";
import { useAuthContext } from "@/context/AuthContext";
import { routerPathnames } from "@/utils/constants/routes";
import { useTranslation } from "react-i18next";
import { resetToPath } from "@/utils/helpers/navigationDispatch";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";
import PasswordField from "@/components/Form/PasswordField";
import EmailField from "@/components/Form/EmailField";
import { usePostHog } from "posthog-react-native";
import { useThemeColor } from "@/hooks/useThemeColor";

type LoginFormValues = {
    email: string;
    password: string;
};

interface EmailLoginFormProps {
    styles: any;
    setIsEmailLogin: (value: boolean) => void;
}

export default function EmailLoginForm({ styles, setIsEmailLogin }: EmailLoginFormProps) {
    const { login } = useAuthContext();
    const navigation = useNavigation();
    const router = useRouter();
    const { t } = useTranslation();
    const posthog = usePostHog();

    // Theme colors
    const textColor = useThemeColor("text");
    const buttonBackground = useThemeColor("buttonBackground");
    const buttonText = useThemeColor("buttonText");
    const buttonDisabledBackground = useThemeColor("buttonDisabledBackground");
    const buttonDisabledText = useThemeColor("buttonDisabledText");
    const continueButtonText = useThemeColor("continueButtonText");
    const inputBackground = useThemeColor("inputBackground");
    const borderColor = useThemeColor("borderColor");
    const continueGoogle = useThemeColor("continueGoogle");

    // Validation schema
    const LoginSchema = useMemo(
        () =>
            Yup.object({
                email: Yup.string()
                    .email(t("auth.validation.invalidEmail"))
                    .required(t("auth.validation.required")),
                password: Yup.string()
                    .min(6, t("auth.validation.tooShort"))
                    .required(t("auth.validation.required")),
            }),
        [t]
    );

    // Form setup
    const {
        control,
        handleSubmit,
        setError,
        formState: { isValid, isSubmitting },
    } = useForm<LoginFormValues>({
        resolver: yupResolver(LoginSchema),
        mode: "onChange",
        defaultValues: {
            email: "",
            password: "",
        },
    });

    const isDisabled = !isValid || isSubmitting;

    // Handle login errors
    const handleLoginError = (error: any, email: string) => {
        let errorMessage = t("auth.errors.networkError");

        const invalidCredentialCodes = [
            "auth/invalid-credential",
            "auth/user-not-found",
            "auth/wrong-password",
        ];

        if (invalidCredentialCodes.includes(error.code)) {
            errorMessage = t("auth.errors.invalidCredentials");
            posthog?.capture("login_failed", {
                email,
                reason: "invalid_credentials",
            });
        } else if (error.code === "auth/invalid-email") {
            errorMessage = t("auth.validation.invalidEmail");
        }

        setError("email", {
            type: "manual",
            message: errorMessage,
        });
    };

    // Handle login submission
    const onSubmit = async (values: LoginFormValues) => {
        posthog?.capture("login_attempt", { email: values.email });

        try {
            await login(values.email, values.password);

            const firebaseAuth = require("@react-native-firebase/auth").default;
            const currentUser = firebaseAuth().currentUser;

            if (currentUser && !currentUser.emailVerified) {
                const { logout } = useAuthContext();
                await logout();

                posthog?.capture("login_failed", {
                    email: values.email,
                    reason: "email_not_verified",
                });

                setError("email", {
                    type: "manual",
                    message: t("pleaseVerifyEmail"),
                });
                return;
            }

            posthog?.capture("login_success", { email: values.email });
            Keyboard.dismiss();
            resetToPath(navigation, routerPathnames.home);
        } catch (error: any) {
            console.error(error);
            handleLoginError(error, values.email);
        }
    };

    // Navigate to reset password
    const navigateToResetPassword = () => {
        router.navigate(routerPathnames.resetPassword);
    };

    return (
        <>
            <TouchableOpacity
                style={[
                    styles.socialButton,
                    { backgroundColor: continueGoogle },
                ]}
                onPress={() => setIsEmailLogin(false)}
            >
                <Text style={[styles.socialText, { color: continueButtonText }]}>
                    {t("continueSocial")}
                </Text>
            </TouchableOpacity>

            <View style={styles.orWrapper}>
                <View style={[styles.separator, { borderColor }]} />
                <Text style={[styles.orText, { color: textColor }]}>{t("or")}</Text>
                <View style={[styles.separator, { borderColor }]} />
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
                style={styles.forgotPasswordWrapper}
                onPress={navigateToResetPassword}
            >
                <Text style={styles.forgotPasswordText}>{t("forgotPassword")}</Text>
            </TouchableOpacity>

            <TouchableOpacity
                onPress={handleSubmit(onSubmit)}
                disabled={isDisabled}
                style={[
                    styles.loginButton,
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
                            styles.loginButtonText,
                            {
                                color: isDisabled ? buttonDisabledText : buttonText,
                            },
                        ]}
                    >
                        {t("login")}
                    </Text>
                )}
            </TouchableOpacity>
        </>
    );
}