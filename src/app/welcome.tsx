import { useThemeColor } from "@/hooks/useThemeColor";
import { View, Text, TouchableOpacity, Dimensions } from "react-native";
import { router } from "expo-router";
import { Entypo } from "@expo/vector-icons";
import ScrollWrapper from "@/components/ScrollWrapper";

export default function Welcome() {
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const textColor = useThemeColor("text");
  const buttonBackground = useThemeColor("buttonBackground");
  const buttonText = useThemeColor("buttonText");

  return (
    <ScrollWrapper>
      <View
        style={{
          bottom:
            800 - Dimensions.get("window").height > 0
              ? 100
              : 940 - Dimensions.get("window").height,
        }}
      >
        <Text
          style={{
            fontFamily: "SenBold",
            fontSize: 40,
            color: textColor,
            textAlign: "center",
          }}
        >
          Welcome
        </Text>
        <Text
          style={{
            fontFamily: "Sen",
            fontSize: 16,
            color: buttonDisabledText,
            marginTop: 26,
            marginBottom: 32,
            marginHorizontal: 40,
            textAlign: "center",
          }}
        >
          {"Please follow these House Rules."}
        </Text>

        <View
          style={{
            flexDirection: "row",
            marginHorizontal: 40,
            alignItems: "center",
          }}
        >
          <Entypo name="check" size={24} color={buttonDisabledText} />
          <Text style={{ fontSize: 18, fontFamily: "SenBold", marginLeft: 8, color: textColor }}>
            Be yourself.
          </Text>
        </View>

        <Text
          style={{
            fontFamily: "Sen",
            fontSize: 16,
            color: buttonDisabledText,
            marginTop: 6,
            marginBottom: 20,
            marginHorizontal: 40,
            textAlign: "justify",
          }}
        >
          {"Make sure to share only your own style, look, or outfit."}
        </Text>

        <View
          style={{
            flexDirection: "row",
            marginHorizontal: 40,
            alignItems: "center",
          }}
        >
          <Entypo name="check" size={24} color={buttonDisabledText} />
          <Text style={{ fontSize: 18, fontFamily: "SenBold", marginLeft: 8, color: textColor }}>
            Play it cool.
          </Text>
        </View>

        <Text
          style={{
            fontFamily: "Sen",
            fontSize: 16,
            color: buttonDisabledText,
            marginTop: 6,
            marginBottom: 20,
            marginHorizontal: 40,
            textAlign: "justify",
          }}
        >
          {"Respect others and score fairly."}
        </Text>

        <View
          style={{
            flexDirection: "row",
            marginHorizontal: 40,
            alignItems: "center",
          }}
        >
          <Entypo name="check" size={24} color={buttonDisabledText} />
          <Text style={{ fontSize: 18, fontFamily: "SenBold", marginLeft: 8, color: textColor }}>
            Be proactive.
          </Text>
        </View>

        <Text
          style={{
            fontFamily: "Sen",
            fontSize: 16,
            color: buttonDisabledText,
            marginTop: 6,
            marginBottom: 20,
            marginHorizontal: 40,
            textAlign: "justify",
          }}
        >
          {"Always report inappropriate content."}
        </Text>

        <TouchableOpacity
          onPress={() => {
            router.push("/(tabs)/(home)/home");
          }}
          style={{
            marginTop: 20,
            marginHorizontal: 40,
            height: 48,
            backgroundColor: buttonBackground,
            borderRadius: 10,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontFamily: "IBMPlexSansBold",
              fontSize: 14,
              color: buttonText,
            }}
          >
            Continue
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollWrapper>
  );
}
