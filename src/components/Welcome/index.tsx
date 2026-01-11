import { useThemeColor } from "@/hooks/useThemeColor";
import { View, Text, TouchableOpacity, Dimensions } from "react-native";
import { router } from "expo-router";
import { Entypo } from "@expo/vector-icons";
import ScrollWrapper from "@/components/ScrollWrapper";
import { useMemo } from "react";
import { styles } from "./Welcome.styles";
import { routerPathnames } from "@/utils/constants/routes";
import { debounce } from "@/utils/scripts/basicScripts";

const rules = [
  {
    title: "Be yourself.",
    description: "Make sure to share only your own style, look, or outfit.",
  },
  {
    title: "Play it cool.",
    description: "Respect others and score fairly.",
  },
  {
    title: "Be proactive.",
    description: "Always report inappropriate content.",
  },
];

export default function WelcomeComponent() {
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
        <Text style={[styles.title, { color: textColor }]}>Welcome</Text>
        <Text style={[styles.subTitle, { color: buttonDisabledText }]}>
          Please follow these House Rules.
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
          onPress={debounce(() => router.push(routerPathnames.home),500)}
          style={[styles.button, { backgroundColor: buttonBackground }]}
        >
          <Text style={[styles.buttonText, { color: buttonText }]}>Continue</Text>
        </TouchableOpacity>
      </View>
    </ScrollWrapper>
  );
}

