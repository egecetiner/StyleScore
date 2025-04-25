import { useThemeColor } from "@/hooks/useThemeColor";
import { useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  TextInput,
} from "react-native";
import { router } from "expo-router";
import ScrollWrapper from "@/components/ScrollWrapper";
import { routerPathnames } from "@/utils/constants/routes";

export default function ResetPassword() {
  const buttonDisabledBackground = useThemeColor("buttonDisabledBackground");
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const textColor = useThemeColor("text");
  const buttonBackground = useThemeColor("buttonBackground");
  const buttonText = useThemeColor("buttonText");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");
  const [email, setEmail] = useState("");

  const isDisabled = email.trim() === "";

  return (
    <ScrollWrapper scrollHeight={50}>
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
          {"Reset\nPassword"}
        </Text>

        <Text
          style={{
            fontFamily: "Sen",
            fontSize: 16,
            color: buttonDisabledText,
            textAlign: "justify",
            marginTop: 20,
            marginBottom: 32,
            marginHorizontal: 40,
          }}
        >
          {
            "Please enter your email. We will send you a link to reset your password."
          }
        </Text>

        <TextInput
          keyboardType="email-address"
          textContentType="oneTimeCode"
          placeholder={"Email"}
          onChangeText={(text) => setEmail(text)}
          value={email}
          style={[
            styles.textInput,
            {
              color: textColor,
              backgroundColor: inputBackground,
              borderColor: borderColor,
            },
          ]}
        />

        <TouchableOpacity
          onPress={() => {
            router.push(routerPathnames.home);
          }}
          disabled={isDisabled}
          style={{
            marginHorizontal: 40,
            height: 48,
            backgroundColor: isDisabled
              ? buttonDisabledBackground
              : buttonBackground,
            borderRadius: 10,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontFamily: "IBMPlexSansBold",
              fontSize: 14,
              color: isDisabled ? buttonDisabledText : buttonText,
            }}
          >
            Send
          </Text>
        </TouchableOpacity>
        <View
          style={{
            marginTop: 24,
            flexDirection: "row",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              lineHeight: 17,
              fontFamily: "IBMPlexSansRegular",
              fontSize: 14,
              color: textColor,
            }}
          >
            You remember your password?
          </Text>
          <TouchableOpacity
            onPress={() => {
              router.replace(routerPathnames.signup);
            }}
          >
            <Text
              style={{
                color: "#4D81E7",
                fontFamily: "IBMPlexSansBold",
                lineHeight: 17,
                fontSize: 14,
                marginLeft: 6,
              }}
            >
              Login
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollWrapper>
  );
}

const styles = StyleSheet.create({
  textInput: {
    fontSize: 14,
    fontFamily: "Sen",
    paddingVertical: "auto",
    alignSelf: "stretch",
    marginHorizontal: 40,
    marginBottom: 24,
    borderWidth: 0.5,
    borderRadius: 8,
    display: "flex",
    paddingRight: 16,
    paddingLeft: 16,
    paddingBottom: 8,
    paddingTop: 8,
    height: 48,
  },
});
