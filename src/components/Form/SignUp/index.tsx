import { useThemeColor } from "@/hooks/useThemeColor";
import {
    View,
    Text,
    TouchableOpacity,
    Dimensions,
    ActivityIndicator,
    Alert,
} from "react-native";
import GoogleIcon from "@/assets/icons/google.svg";
import AppleIcon from "@/assets/icons/apple.svg";
import ScrollWrapper from "@/components/ScrollWrapper";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";
import PasswordField from "@/components/Form/PasswordField";
import EmailField from "@/components/Form/EmailField";
import { t } from "i18next";
import { styles } from "./SignUp.styles";

const SignUpSchema = Yup.object({
    email: Yup.string().email("Invalid email").required("Required"),
    password: Yup.string().min(6, "Min 6 chars").required("Required"),
});

type FormValues = {
    email: string;
    password: string;
};

export default function SignUpComponent() {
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

    const onSubmit = async (values: FormValues) => {
        Alert.alert(
            "Congrats",
            "A verification email has been sent. Once you verify, you can log in to your account.",
            [
                {
                    text: t("okay"),
                    onPress: () => {
                        router.replace(routerPathnames.login);
                    },
                },
            ]
        )
    };

    return (
        <ScrollWrapper scrollHeight={160}>
            <View style={[{ bottom: dynamicContainerBottom }]}>
                <Text style={[styles.title, { color: textColor }]}>Sign Up</Text>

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
                    <Text style={[styles.orText, { color: textColor }]}>or</Text>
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
                            Sign Up
                        </Text>
                    )}
                </TouchableOpacity>

                <View style={styles.loginRow}>
                    <Text style={[styles.loginText, { color: textColor }]}>
                        Have an account?
                    </Text>
                    <TouchableOpacity
                        onPress={() => router.replace(routerPathnames.login)}
                    >
                        <Text style={styles.loginLink}>Login</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.policy}>
                    <Text style={[styles.policyText, { color: textColor }]}>
                        By signing up, you consent to our
                    </Text>
                    <TouchableOpacity>
                        <Text style={styles.policyLink}>Terms and Data Policy</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </ScrollWrapper>
    );
}

