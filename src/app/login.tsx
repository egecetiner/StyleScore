import { useThemeColor } from "@/hooks/useThemeColor";
import { useCallback, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  TextInput,
} from "react-native";
import GoogleIcon from "@/assets/icons/google.svg";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import ScrollWrapper from "@/components/ScrollWrapper";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { userData } from "@/utils/mockData";

export default function Login() {
  const buttonDisabledBackground = useThemeColor("buttonDisabledBackground");
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const continueGoogle = useThemeColor("continueGoogle");
  const textColor = useThemeColor("text");
  const buttonBackground = useThemeColor("buttonBackground");
  const buttonText = useThemeColor("buttonText");
  const continueButtonText = useThemeColor("continueButtonText");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const windowHeight = Dimensions.get("window").height;

  const handleChange = (key: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };
  const isDisabled =
    formData.email.trim() === "" || formData.password.trim() === "";

  const handleLogin = useCallback(async () => {
    await AsyncStorage.setItem("userData", JSON.stringify(userData));
    if (!userData.lastStepDone) {
      router.replace("/lastStep");
    } else if (!userData.welcomeDone) {
      router.replace("/welcome");
    } else {
      router.replace("/(tabs)/(home)/home");
    }
  }, []);

  return (
    <ScrollWrapper scrollHeight={180}>
      <View
        style={{
          bottom: 800 - windowHeight > 0 ? 100 : 940 - windowHeight,
        }}
      >
        <Text style={[styles.title, { color: textColor }]}>Login</Text>
        <TouchableOpacity
          style={[styles.googleButton, { backgroundColor: continueGoogle }]}
        >
          <GoogleIcon />
          <Text style={[styles.buttonText, { color: continueButtonText }]}>
            Continue with Google
          </Text>
        </TouchableOpacity>
        <View style={styles.orWrapper}>
          <View style={[styles.separator, { borderColor }]}></View>
          <Text style={[styles.orText, { color: textColor }]}>or</Text>
          <View style={[styles.separator, { borderColor }]}></View>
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
                marginBottom: 16,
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
            router.replace("/resetPassword");
          }}
          style={styles.forgotPasswordWrapper}
        >
          <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleLogin}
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
            Login
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            router.replace("/signup");
          }}
          style={styles.signUpWrapper}
        >
          <Text style={[styles.signUpText, { color: textColor }]}>
            Don't have an account?
          </Text>
          <Text style={styles.signUpLink}>Sign Up</Text>
        </TouchableOpacity>
      </View>
    </ScrollWrapper>
  );
}

const styles = StyleSheet.create({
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
  signUpWrapper: {
    marginTop: 24,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  signUpText: {
    lineHeight: 17,
    fontFamily: "IBMPlexSansRegular",
    fontSize: 14,
  },
  signUpLink: {
    color: "#4D81E7",
    fontFamily: "IBMPlexSansBold",
    lineHeight: 17,
    fontSize: 14,
    marginLeft: 6,
  },
  forgotPasswordWrapper: {
    marginBottom: 24,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  forgotPasswordText: {
    color: "#4D81E7",
    fontFamily: "IBMPlexSansBold",
    lineHeight: 17,
    fontSize: 14,
    marginLeft: 6,
  },
  orWrapper: {
    flexDirection: "row",
    marginVertical: 24,
    marginHorizontal: 40,
    alignItems: "center",
  },
  separator: {
    borderWidth: 0.5,
    flex: 1,
    height: 0,
  },
  orText: {
    marginHorizontal: 16,
    fontFamily: "IBMPlexSansRegular",
    fontSize: 12,
  },
  title: {
    fontFamily: "SenBold",
    fontSize: 40,
    marginBottom: 30,
    textAlign: "center",
  },
  googleButton: {
    marginHorizontal: 40,
    height: 48,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
  },
  buttonText: {
    fontFamily: "IBMPlexSansBold",
    fontSize: 14,
    marginLeft: 10,
  },
});
