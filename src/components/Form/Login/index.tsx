import { useThemeColor } from "@/hooks/useThemeColor";
import { useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Keyboard,
} from "react-native";
import GoogleIcon from "@/assets/icons/google.svg";
import AppleIcon from "@/assets/icons/apple.svg";
import ScrollWrapper from "@/components/ScrollWrapper";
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
import { styles } from "./Login.styles";
import { usePostHog } from "posthog-react-native";

type LoginFormValues = {
  email: string;
  password: string;
};

export default function LoginComponent() {
  const { login } = useAuthContext();
  const navigation = useNavigation();
  const router = useRouter();
  const { t } = useTranslation();
  const posthog = usePostHog();

  const LoginSchema = useMemo(() => Yup.object({
    email: Yup.string()
      .email(t("auth.validation.invalidEmail"))
      .required(t("auth.validation.required")),
    password: Yup.string()
      .min(6, t("auth.validation.tooShort"))
      .required(t("auth.validation.required")),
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

  const onSubmit = async (values: LoginFormValues) => {
    posthog?.capture("login_attempt", { email: values.email });
    try {
      await login(values.email, values.password);

      const { getAuth } = require("@react-native-firebase/auth");
      const currentUser = getAuth().currentUser;

      if (currentUser && !currentUser.emailVerified) {
        // Logout the user if email is not verified
        const { logout } = useAuthContext();
        await logout();

        posthog?.capture("login_failed", { email: values.email, reason: "email_not_verified" });

        setError("email", {
          type: "manual",
          message: t("pleaseVerifyEmail")
        });
        return;
      }

      posthog?.capture("login_success", { email: values.email });

      Keyboard.dismiss();
      resetToPath(navigation, routerPathnames.home);
    } catch (error: any) {
      console.error(error);
      let errorMessage = t("auth.errors.networkError");

      if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
        errorMessage = t("auth.errors.invalidCredentials");
        posthog?.capture("login_failed", { email: values.email, reason: "invalid_credentials" });
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = t("auth.validation.invalidEmail");
      }

      setError("email", {
        type: "manual",
        message: errorMessage
      });
    }
  };

  const dynamicContainerBottom =
    800 - Dimensions.get("window").height > 0
      ? 100
      : 940 - Dimensions.get("window").height;

  return (
    <ScrollWrapper>
      <View style={[{ bottom: dynamicContainerBottom }]}>
        <Text style={[styles.title, { color: textColor }]}>{t("login")}</Text>

        <View style={styles.socialRow}>
          <TouchableOpacity
            style={[
              styles.socialButton,
              { backgroundColor: continueGoogle, marginRight: 5 },
            ]}
          >
            <GoogleIcon />
            <Text style={[styles.socialText, { color: continueButtonText }]}>
              Google
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.socialButton,
              { backgroundColor: continueGoogle, marginLeft: 5 },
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
          onPress={() => router.navigate(routerPathnames.resetPassword)}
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
                  color: isDisabled
                    ? buttonDisabledText
                    : buttonText,
                },
              ]}
            >
              {t("login")}
            </Text>
          )}
        </TouchableOpacity>

        <View style={styles.signUpWrapper}>
          <Text style={[styles.signUpText, { color: textColor }]}>
            {t("dontHaveAccount")}
          </Text>
          <TouchableOpacity
            onPress={() => resetToPath(navigation, routerPathnames.signup)}
          >
            <Text style={styles.signUpLink}>{t("signup")}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollWrapper>
  );
}

