import { useThemeColor } from "@/hooks/useThemeColor";
import {
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from "react-native";
import GoogleIcon from "@/assets/icons/google.svg";
import AppleIcon from "@/assets/icons/apple.svg";
import ScrollWrapper from "@/components/ScrollWrapper";
import { router } from "expo-router";
import { userData } from "@/utils/mockData";
import { useAuthContext } from "@/context/AuthContext";
import { routerPathnames } from "@/utils/constants/routes";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";
import PasswordField from "@/components/Form/PasswordField";
import EmailField from "@/components/Form/EmailField";
import { styles } from "./Login.styles";

type LoginFormValues = {
  email: string;
  password: string;
};

const LoginSchema = Yup.object({
  email: Yup.string()
    .email("Invalid email")
    .required("Required"),
  password: Yup.string()
    .min(6, "Too short")
    .required("Required"),
});

export default function LoginComponent() {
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

  const {
    control,
    handleSubmit,
    formState: { isValid, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: yupResolver(LoginSchema),
    mode: "onChange",
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const isDisabled = !isValid || isSubmitting;

  const onSubmit = async () => {
    await login(userData);

    if (!userData.lastStepDone) {
      router.replace(routerPathnames.lastStep);
    } else if (!userData.welcomeDone) {
      router.replace(routerPathnames.welcome);
    } else {
      router.replace(routerPathnames.home);
    }
  };
  
  const dynamicContainerBottom =
    800 - Dimensions.get("window").height > 0
      ? 100
      : 940 - Dimensions.get("window").height;

  return (
    <ScrollWrapper scrollHeight={180}>
      <View style={[{ bottom: dynamicContainerBottom }]}>
        <Text style={[styles.title, { color: textColor }]}>Login</Text>

        <View style={styles.socialRow}>
          <TouchableOpacity
            style={[
              styles.socialButton,
              { backgroundColor: continueGoogle, marginRight: 5 },
            ]}
          >
            <GoogleIcon />
            <Text style={[styles.socialText, { color: continueButtonText }]}>
              Google
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.socialButton,
              { backgroundColor: continueGoogle, marginLeft: 5 },
            ]}
          >
            <AppleIcon
              height={20}
              width={20}
              color={continueButtonText}
              style={styles.appleIcon}
            />
            <Text style={[styles.socialText, { color: continueButtonText }]}>
              Apple
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.orWrapper}>
          <View style={[styles.separator, { borderColor }]} />
          <Text style={[styles.orText, { color: textColor }]}>or</Text>
          <View style={[styles.separator, { borderColor }]} />
        </View>

        <EmailField
          control={control}
          styles={styles}
          textColor={textColor}
          inputBackground={inputBackground}
          borderColor={borderColor}
        />

        <PasswordField
          control={control}
          styles={styles}
          textColor={textColor}
          inputBackground={inputBackground}
          borderColor={borderColor}
          buttonDisabledText={buttonDisabledText}
        />

        <TouchableOpacity
          style={styles.forgotPasswordWrapper}
          onPress={() => router.replace(routerPathnames.resetPassword)}
        >
          <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleSubmit(onSubmit)}
          disabled={isDisabled}
          style={[
            styles.loginButton,
            {
              backgroundColor: isDisabled
                ? buttonDisabledBackground
                : buttonBackground,
            },
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator color={buttonText} />
          ) : (
            <Text
              style={[
                styles.loginButtonText,
                {
                  color: isDisabled
                    ? buttonDisabledText
                    : buttonText,
                },
              ]}
            >
              Login
            </Text>
          )}
        </TouchableOpacity>

        <View style={styles.signUpWrapper}>
          <Text style={[styles.signUpText, { color: textColor }]}>
            Don't have an account?
          </Text>
          <TouchableOpacity
            onPress={() => router.replace(routerPathnames.signup)}
          >
            <Text style={styles.signUpLink}>Sign Up</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollWrapper>
  );
}

