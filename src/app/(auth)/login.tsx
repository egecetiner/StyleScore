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
import AppleIcon from "@/assets/icons/apple.svg";
import { Ionicons } from "@expo/vector-icons";
import ScrollWrapper from "@/components/ScrollWrapper";
import { userData } from "@/utils/mockData";
import { useAuthContext } from "@/context/AuthContext";
import { routerPathnames } from "@/utils/constants/routes";

export default function Login() {
  const { login } = useAuthContext();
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
    //backendden user çek (çekmiş farz edelim mockdata)
    await login(userData);
    if (!userData.lastStepDone) {
      router.replace(routerPathnames.lastStep);
    } else if (!userData.welcomeDone) {
      router.replace(routerPathnames.welcome);
    } else {
      router.replace(routerPathnames.home);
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
            <AppleIcon height={20} width={20} color={continueButtonText} style={{marginBottom: 1.5}}  />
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
            router.replace(routerPathnames.resetPassword);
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

        <View style={styles.signUpWrapper}>
          <Text style={[styles.signUpText, { color: textColor }]}>
            Don't have an account?
          </Text>
          <TouchableOpacity
            onPress={() => {
              router.replace(routerPathnames.signup);
            }}
          >
            <Text style={styles.signUpLink}>Sign Up</Text>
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
    alignSelf: "stretch",
    marginHorizontal: 40,
    paddingVertical: "auto",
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
