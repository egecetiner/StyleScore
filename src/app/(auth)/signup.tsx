import { useThemeColor } from "@/hooks/useThemeColor";
import { useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  TextInput,
  Alert,
} from "react-native";
import GoogleIcon from "@/assets/icons/google.svg";
import AppleIcon from "@/assets/icons/apple.svg";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import ScrollWrapper from "@/components/ScrollWrapper";
import { routerPathnames } from "@/utils/constants/routes";

export default function SignUp() {
  const buttonDisabledBackground = useThemeColor("buttonDisabledBackground");
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const continueGoogle = useThemeColor("continueGoogle");
  const textColor = useThemeColor("text");
  const buttonBackground = useThemeColor("buttonBackground");
  const buttonText = useThemeColor("buttonText");
  const continueButtonText = useThemeColor("continueButtonText");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const handleChange = (key: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };
  const isDisabled =
    formData.email.trim() === "" || formData.password.trim() === "";

  return (
    <ScrollWrapper scrollHeight={160}>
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
            marginBottom: 30,
            textAlign: "center",
          }}
        >
          Sign Up
        </Text>
        <View style={{ display: "flex", alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginHorizontal: 40 }}>
          <TouchableOpacity
            style={{
              flex: 1,
              height: 48,
              backgroundColor: continueGoogle,
              borderRadius: 10,
              justifyContent: "center",
              alignItems: "center",
              flexDirection: "row",
              paddingHorizontal: 12,
              marginRight: 5
            }}
          >
            <GoogleIcon />
            <Text
              style={{
                fontFamily: "IBMPlexSansBold",
                fontSize: 14,
                marginLeft: 8,
                marginRight: 10,
                color: continueButtonText,
              }}
            >
              Google
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{
              marginLeft: 5,
              flex: 1,
              height: 48,
              backgroundColor: continueGoogle,
              borderRadius: 10,
              justifyContent: "center",
              alignItems: "center",
              flexDirection: "row",
              paddingHorizontal: 12,
            }}
          >
            <AppleIcon height={20} width={20} color={continueButtonText} style={{ marginBottom: 1.5 }} />
            <Text
              style={{
                fontFamily: "IBMPlexSansBold",
                fontSize: 14,
                marginLeft: 8,
                marginRight: 10,
                color: continueButtonText,
              }}
            >
              Apple
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={{
            flexDirection: "row",
            marginVertical: 24,
            marginHorizontal: 40,
            alignItems: "center",
          }}
        >
          <View
            style={{ borderColor, borderWidth: 0.5, flex: 1, height: 0 }}
          ></View>
          <Text
            style={{
              marginHorizontal: 16,
              fontFamily: "IBMPlexSansRegular",
              fontSize: 12,
              color: textColor,
            }}
          >
            or
          </Text>
          <View
            style={{ borderColor, borderWidth: 0.5, flex: 1, height: 0 }}
          ></View>
        </View>

        <TextInput
          keyboardType="email-address"
          textContentType="oneTimeCode"
          placeholder={"Email"}
          onChangeText={(text) => handleChange("email", text)}
          value={formData.email}
          style={[
            styles.textInput,
            {
              color: textColor,
              backgroundColor: inputBackground,
              borderColor: borderColor,
            },
          ]}
        />

        <View>
          <TextInput
            textContentType="oneTimeCode"
            secureTextEntry={!isPasswordVisible}
            placeholder={"Password"}
            onChangeText={(text) => handleChange("password", text)}
            value={formData.password}
            style={[
              styles.textInput,
              {
                color: textColor,
                backgroundColor: inputBackground,
                borderColor: borderColor,
                marginBottom: 24,
                paddingRight: 48,
              },
            ]}
          />
          {formData.password.trim() === "" ? null : (
            <TouchableOpacity
              style={{
                position: "absolute",
                right: 42,
                top: 0,
                height: 48,
                justifyContent: "center",
                width: 48,
                alignItems: "center",
              }}
              onPress={() => {
                setIsPasswordVisible((prev) => !prev);
              }}
            >
              <Ionicons
                name={isPasswordVisible ? "eye-off" : "eye"}
                size={20}
                color={buttonDisabledText}
              />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          onPress={() => {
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
            );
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
            Sign Up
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
            Have an account?
          </Text>
          <TouchableOpacity
            onPress={() => {
              router.replace(routerPathnames.login);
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

        <View
          style={{ marginTop: 12, alignItems: "center", marginBottom: 50 }}
        >
          <Text
            style={{
              fontFamily: "IBMPlexSansRegular",
              fontSize: 14,

              color: textColor,
            }}
          >
            By signing up, you consent to our
          </Text>
          <TouchableOpacity
            onPress={() => {
              console.log(1);
            }}
          >
            <Text
              style={{
                color: "#4D81E7",
                fontFamily: "IBMPlexSansBold",
                fontSize: 14,
              }}
            >
              Terms and Data Policy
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
    marginBottom: 16,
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
