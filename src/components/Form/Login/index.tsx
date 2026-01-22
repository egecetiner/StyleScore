import { useThemeColor } from "@/hooks/useThemeColor";
import { useMemo, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Dimensions,
} from "react-native";
import ScrollWrapper from "@/components/ScrollWrapper";
import { useNavigation } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";
import { useTranslation } from "react-i18next";
import { resetToPath } from "@/utils/helpers/navigationDispatch";
import { styles } from "./Login.styles";
import ContinueSocial from "../ContinueSocial";
import EmailLoginForm from "./LoginForm";

export default function LoginComponent() {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const [isEmailLogin, setIsEmailLogin] = useState(false);

  // Theme colors
  const textColor = useThemeColor("text");
  const continueButtonText = useThemeColor("continueButtonText");

  // Navigate to signup
  const navigateToSignup = () => {
    resetToPath(navigation, routerPathnames.signup);
  };

  // Calculate dynamic bottom spacing
  const dynamicContainerBottom = useMemo(() => {
    const windowHeight = Dimensions.get("window").height;
    return 800 - windowHeight > 0 ? 100 : 940 - windowHeight;
  }, []);

  // Render signup link
  const renderSignupLink = () => (
    <View style={styles.signUpWrapper}>
      <Text style={[styles.signUpText, { color: textColor }]}>
        {t("dontHaveAccount")}
      </Text>
      <TouchableOpacity onPress={navigateToSignup}>
        <Text style={styles.signUpLink}>{t("signup")}</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <ScrollWrapper>
      <View style={[{ bottom: dynamicContainerBottom }]}>
        <Text style={[styles.title, { color: textColor }]}>{t("login")}</Text>

        {isEmailLogin ? (
          <EmailLoginForm styles={styles} setIsEmailLogin={setIsEmailLogin} />
        ) : (
          <ContinueSocial
            setIsEmailLogin={setIsEmailLogin}
            continueButtonText={continueButtonText}
            authType={"login"}
          />
        )}

        {renderSignupLink()}
      </View>
    </ScrollWrapper>
  );
}