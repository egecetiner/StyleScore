import { useThemeColor } from "@/hooks/useThemeColor";
import { useState } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    Dimensions,
} from "react-native";
import ScrollWrapper from "@/components/ScrollWrapper";
import { useNavigation } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";
import { resetToPath } from "@/utils/helpers/navigationDispatch";
import { useTranslation } from "react-i18next";
import { styles } from "./SignUp.styles";
import ContinueSocial from "../ContinueSocial";
import EmailSignUpForm from "./SignUpForm";

export default function SignUpComponent() {
    const { t } = useTranslation();
    const navigation = useNavigation();
    const [isEmailSignUp, setIsEmailSignUp] = useState(false);

    // Theme colors
    const textColor = useThemeColor("text");
    const continueButtonText = useThemeColor("continueButtonText");

    // Calculate dynamic bottom spacing
    const dynamicContainerBottom =
        800 - Dimensions.get("window").height > 0
            ? 100
            : 940 - Dimensions.get("window").height;

    return (
        <ScrollWrapper>
            <View style={[{ bottom: dynamicContainerBottom }]}>
                <Text style={[styles.title, { color: textColor }]}>
                    {t("signup")}
                </Text>

                {isEmailSignUp ? (
                    <EmailSignUpForm styles={styles} setIsEmailSignUp={setIsEmailSignUp} />
                ) : (
                    <ContinueSocial
                        setIsEmailLogin={setIsEmailSignUp}
                        continueButtonText={continueButtonText}
                        authType={"singUp"}
                    />
                )}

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