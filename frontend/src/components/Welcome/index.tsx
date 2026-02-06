import { useThemeColor } from "@/hooks/useThemeColor";
import { View, Text, TouchableOpacity, Dimensions, ActivityIndicator } from "react-native";
import { useNavigation } from "expo-router";
import { Entypo } from "@expo/vector-icons";
import ScrollWrapper from "@/components/ScrollWrapper";
import { useMemo, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { styles } from "./Welcome.styles";
import { routerPathnames } from "@/utils/constants/routes";
import { resetToPath } from "@/utils/helpers/navigationDispatch";
import { useAuthContext } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { getAuth } from "@react-native-firebase/auth";

export default function WelcomeComponent() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { reloadUser, resendVerificationEmail, updateUserStatus, forceDeleteAccount, logout } = useAuthContext();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  // Check if user signed up with email (not Google/social)
  const isEmailUser = useMemo(() => {
    const currentUser = getAuth().currentUser;
    if (!currentUser) return false;
    return currentUser.providerData.some(provider => provider.providerId === 'password');
  }, []);

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => {
        setResendTimer(resendTimer - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  /* eslint-disable react-hooks/exhaustive-deps */
  const rules = useMemo(() => [
    {
      title: t("auth.rules.beYourself"),
      description: t("auth.rules.beYourselfDesc"),
    },
    {
      title: t("auth.rules.playItCool"),
      description: t("auth.rules.playItCoolDesc"),
    },
    {
      title: t("auth.rules.beProactive"),
      description: t("auth.rules.beProactiveDesc"),
    },
  ], []);
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const textColor = useThemeColor("text");
  const buttonBackground = useThemeColor("buttonBackground");
  const buttonText = useThemeColor("buttonText");

  const bottomOffset = useMemo(() => {
    const windowHeight = Dimensions.get("window").height;
    return 800 - windowHeight > 0 ? 100 : 940 - windowHeight;
  }, []);

  /* eslint-disable react-hooks/exhaustive-deps */
  const handleVerifyEmail = async () => {
    setLoading(true);
    try {
      await reloadUser();

      // Get fresh user instance directly from Auth to ensure we have latest status
      const currentUser = getAuth().currentUser;

      // For Google/social users, skip email verification check
      // For email users, check if email is verified
      if (!isEmailUser || currentUser?.emailVerified) {
        await updateUserStatus({ welcomeDone: true });
        resetToPath(navigation, routerPathnames.home);
      } else {
        showToast(t("pleaseVerifyEmail"), {
          variant: "error",
          duration: 3000,
        });
      }
    } catch (error) {
      console.error("Error reloading user:", error);
      showToast(t("error"), {
        variant: "error",
        duration: 2500,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendEmail = async () => {
    try {
      await resendVerificationEmail();
      setResendTimer(180); // Start 180 second cooldown
      showToast(t("verificationSent"), {
        title: t("toast.success"),
        variant: "success",
        duration: 3000,
      });
    } catch (error: any) {
      console.error("Error resending verification email:", error);
      if (error.code === 'auth/too-many-requests') {
        showToast(t("auth.errors.networkError"), {
          variant: "error",
          duration: 2500,
        });
      } else {
        showToast(t("error"), {
          variant: "error",
          duration: 2500,
        });
      }
    }
  };

  const handleNewRegistration = async () => {
    try {
      await forceDeleteAccount();
      resetToPath(navigation, routerPathnames.signup);
    } catch (error: any) {
      console.error("Error deleting account:", error);
      showToast(t("error"), {
        variant: "error",
        duration: 2500,
      });
    }
  };

  return (
    <ScrollWrapper>
      <View style={[styles.container, { bottom: bottomOffset }]}>
        <Text style={[styles.title, { color: textColor }]}>{t("auth.welcome")}</Text>
        <Text style={[styles.subTitle, { color: buttonDisabledText }]}>
          {t("auth.houseRules")}
        </Text>

        {rules.map((rule, index) => (
          <View key={index}>
            <View style={styles.ruleRow}>
              <Entypo name="check" size={24} color={buttonDisabledText} />
              <Text style={[styles.ruleTitle, { color: textColor }]}>{rule.title}</Text>
            </View>
            <Text style={[styles.ruleDescription, { color: buttonDisabledText }]}>
              {rule.description}
            </Text>
          </View>
        ))}

        {isEmailUser && (
          <View style={styles.linkButtonsContainer}>
            <TouchableOpacity
              onPress={handleResendEmail}
              disabled={resendTimer > 0}
              style={styles.resendButton}
            >
              <Text style={[styles.resendText, { color: resendTimer > 0 ? buttonDisabledText : buttonDisabledText }]}>
                {resendTimer > 0 ? `${t("resendEmail")} (${resendTimer}s)` : t("resendEmail")}
              </Text>
            </TouchableOpacity>

            <Text style={[styles.separator, { color: buttonDisabledText }]}>|</Text>

            <TouchableOpacity
              onPress={handleNewRegistration}
              style={styles.resendButton}
            >
              <Text style={[styles.resendText, { color: buttonDisabledText }]}>
                {t("newRegistration")}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity
          onPress={handleVerifyEmail}
          disabled={loading}
          style={[styles.button, { backgroundColor: buttonBackground }]}
        >
          {loading ? (
            <ActivityIndicator color={buttonText} />
          ) : (
            <Text style={[styles.buttonText, { color: buttonText }]}>
              {isEmailUser ? t("verifyEmailButton") : t("startNow")}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollWrapper>
  );
}

