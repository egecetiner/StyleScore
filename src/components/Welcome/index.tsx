import { useThemeColor } from "@/hooks/useThemeColor";
import { View, Text, TouchableOpacity, Dimensions } from "react-native";
import { useNavigation } from "expo-router";
import { Entypo } from "@expo/vector-icons";
import ScrollWrapper from "@/components/ScrollWrapper";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { styles } from "./Welcome.styles";
import { routerPathnames } from "@/utils/constants/routes";
import { resetToPath } from "@/utils/helpers/navigationDispatch";



export default function WelcomeComponent() {
  const { t } = useTranslation();
  const navigation = useNavigation();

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

        <TouchableOpacity
          onPress={() => resetToPath(navigation, routerPathnames.home)}
          style={[styles.button, { backgroundColor: buttonBackground }]}
        >
          <Text style={[styles.buttonText, { color: buttonText }]}>{t("auth.continue")}</Text>
        </TouchableOpacity>
      </View>
    </ScrollWrapper>
  );
}

