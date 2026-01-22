import { useThemeColor } from "@/hooks/useThemeColor";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from "react-native";
import { useNavigation } from "expo-router";
import ScrollWrapper from "@/components/ScrollWrapper";
import { routerPathnames } from "@/utils/constants/routes";
import { useForm } from "react-hook-form";
import EmailField from "@/components/Form/EmailField";
import * as Yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import { styles } from "./ResetPassword.styles";
import { useToast } from "@/context/ToastContext";
import { resetToPath } from "@/utils/helpers/navigationDispatch";
import { useAuthContext } from "@/context/AuthContext";

type FormValues = {
  email: string;
};



export default function ResetPasswordComponent() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { sendPasswordReset } = useAuthContext();
  const navigation = useNavigation();

  const emailSchema = useMemo(() => Yup.object({
    email: Yup.string()
      .email(t("auth.validation.invalidEmail"))
      .required(t("auth.validation.required")),
  }), [t]);

  const buttonDisabledBackground = useThemeColor("buttonDisabledBackground");
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const textColor = useThemeColor("text");
  const buttonBackground = useThemeColor("buttonBackground");
  const buttonText = useThemeColor("buttonText");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");

  const {
    control,
    handleSubmit,
    setError,
    formState: { isValid, isSubmitting },
  } = useForm<FormValues>({
    resolver: yupResolver(emailSchema),
    mode: "onChange",
    defaultValues: {
      email: "",
    },
  });

  const isDisabled = !isValid || isSubmitting;

  const onSubmit = async (values: FormValues) => {
    try {
      // Success - show toast and navigate to login
      await sendPasswordReset(values.email);
      console.log("Password reset email sent to:", values.email);

      showToast(t("toast.passwordResetSent"), {
        title: t("toast.success"),
        variant: "success",
        duration: 2500,
      });

      setTimeout(() => {
        resetToPath(navigation, routerPathnames.login);
      }, 2000);
    } catch {
      setError("email", {
        type: "manual",
        message: t("auth.errors.networkError"),
      });
    }
  };

  const dynamicBottom =
    800 - Dimensions.get("window").height > 0
      ? 100
      : 940 - Dimensions.get("window").height;

  return (
    <ScrollWrapper>
      <View style={[styles.container, { bottom: dynamicBottom }]}>
        <Text style={[styles.title, { color: textColor }]}>
          {t("auth.resetPasswordTitle")}
        </Text>

        <Text style={[styles.description, { color: buttonDisabledText }]}>
          {t("auth.resetPasswordDescription")}
        </Text>

        <EmailField
          control={control}
          styles={styles}
          textColor={textColor}
          inputBackground={inputBackground}
          borderColor={borderColor}
        />

        <TouchableOpacity
          disabled={isDisabled}
          onPress={handleSubmit(onSubmit)}
          style={[
            styles.button,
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
                styles.buttonText,
                { color: isDisabled ? buttonDisabledText : buttonText },
              ]}
            >
              {t("auth.send")}
            </Text>
          )}



        </TouchableOpacity>
        <View style={styles.loginRow}>
          <Text style={[styles.loginText2, { color: textColor }]}>
            {t("auth.rememberPassword")}
          </Text>
          <TouchableOpacity
            onPress={() => resetToPath(navigation, routerPathnames.login)}
          >
            <Text style={styles.loginLink}>{t("login")}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollWrapper>
  );
}

