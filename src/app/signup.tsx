import { useThemeColor } from "@/hooks/useThemeColor";
import { useEffect, useRef, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  TextInput,
  Alert,
} from "react-native";
import Background from "@/assets/icons/background.svg";
import GoogleIcon from "@/assets/icons/google.svg";
import { router } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import {  Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

export default function SignUp() {
  const backgroundColor = useThemeColor("background");
  const buttonDisabledBackground = useThemeColor("buttonDisabledBackground");
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const continueGoogle = useThemeColor("continueGoogle");
  const textColor = useThemeColor("text");
  const buttonBackground = useThemeColor("buttonBackground");
  const buttonText = useThemeColor("buttonText");
  const continueButtonText = useThemeColor("continueButtonText");
  const onboardBackground = useThemeColor("onboardBackground");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");
  const { width } = Dimensions.get("window");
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
    <KeyboardAwareScrollView
      keyboardShouldPersistTaps="handled"
      extraScrollHeight={160}
      contentContainerStyle={{ height: 800 - Dimensions.get("window").height > 0 ? 750 : Dimensions.get("window").height }}
      style={[styles.container, { backgroundColor }]}
    >
      <Background
        style={{
          marginTop: 800 - Dimensions.get("window").height > 0 ? -300 : -220,
        }}
        width={width}
        height={650}
        color={onboardBackground}
      />

      <View
        style={{
          bottom:
            800 - Dimensions.get("window").height > 0
              ? 100
              : 940 - Dimensions.get("window").height,
        }}
      >
        <Text
            style={{ fontFamily: "SenBold", fontSize: 40, color: textColor,   marginBottom: 30,textAlign: "center" }}
          >
            Sign Up
          </Text>
        <TouchableOpacity
          style={{
            marginHorizontal: 40,
            height: 48,
            backgroundColor: continueGoogle,
            borderRadius: 10,
            justifyContent: "center",
            alignItems: "center",
            flexDirection: "row",
          }}
        >
          <GoogleIcon />
          <Text
            style={{
              fontFamily: "IBMPlexSansBold",
              fontSize: 14,
              marginLeft: 10,
              color: continueButtonText,
            }}
          >
            Continue with Google
          </Text>
        </TouchableOpacity>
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
        textContentType='oneTimeCode'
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
        textContentType='oneTimeCode'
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
            paddingRight:48
          },
        ]}
      />
       <TouchableOpacity
       style={{position: "absolute", right: 42, top:0, height: 48,justifyContent: "center", width: 48, alignItems: "center" }}
      onPress={()=>{
        setIsPasswordVisible((prev)=>!prev)
      }}>
<Ionicons name={isPasswordVisible ? "eye-off": "eye"} size={20} color={buttonDisabledText} />
  </TouchableOpacity>
</View>
       

        <TouchableOpacity
          onPress={() => {
               Alert.alert(
                   "Congrats",
                   "A verification email has been sent. Once you verify, you can log in to your account.",
                    [{ text: t("okay"), onPress: () => {router.replace("/login")} }]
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
        <TouchableOpacity
        onPress={()=>{router.replace("/login")}}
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

        <TouchableOpacity
        onPress={()=>{console.log(1)}}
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
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  textInput: {
    fontSize: 14,
    fontFamily: "Sen",
    alignSelf: "center",
    paddingVertical: "auto",
    marginRight: 40,
    marginLeft: 40,
    width: Dimensions.get("window").width - 80,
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
