import { useThemeColor } from "@/hooks/useThemeColor";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Alert,
} from "react-native";
import { router } from "expo-router";
import ScrollWrapper from "@/components/ScrollWrapper";
import { routerPathnames } from "@/utils/constants/routes";
import { useForm } from "react-hook-form";
import EmailField from "@/components/Form/EmailField";
import * as Yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import { styles } from "./ResetPassword.styles";
import { t } from "i18next";

type FormValues = {
  email: string;
};

const emailSchema = Yup.object({
  email: Yup.string()
    .email("Invalid email")
    .required("Required"),
});

export default function ResetPasswordComponent() {
  const buttonDisabledBackground = useThemeColor("buttonDisabledBackground");
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const textColor = useThemeColor("text");
  const buttonBackground = useThemeColor("buttonBackground");
  const buttonText = useThemeColor("buttonText");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");

  const {
    control,
    handleSubmit,
    formState: { isValid, isSubmitting },
  } = useForm<FormValues>({
    resolver: yupResolver(emailSchema),
    mode: "onChange",
    defaultValues: {
      email: "",
    },
  });

  const isDisabled = !isValid || isSubmitting;

  const onSubmit = async () => {
    console.log("asd")
  
  };

  const dynamicBottom =
    800 - Dimensions.get("window").height > 0
      ? 100
      : 940 - Dimensions.get("window").height;

  return (
    <ScrollWrapper scrollHeight={50}>
      <View style={[styles.container, { bottom: dynamicBottom }]}>
        <Text style={[styles.title, { color: textColor }]}>
          {"Reset\nPassword"}
        </Text>

        <Text style={[styles.description, { color: buttonDisabledText }]}>
          Please enter your email. We will send you a link to reset your password.
        </Text>

        <EmailField
          control={control}
          styles={styles}
          textColor={textColor}
          inputBackground={inputBackground}
          borderColor={borderColor}
        />

        <TouchableOpacity
          disabled={isDisabled}
          onPress={handleSubmit(onSubmit)}
          style={[
            styles.button,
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
                styles.buttonText,
                { color: isDisabled ? buttonDisabledText : buttonText },
              ]}
            >
              Send
            </Text>
          )}

        

        </TouchableOpacity>
             <View style={styles.loginRow}>
                              <Text style={[styles.loginText2, { color: textColor }]}>
                                  Remember Password?
                              </Text>
                              <TouchableOpacity
                                  onPress={() => router.replace(routerPathnames.login)}
                              >
                                  <Text style={styles.loginLink}>Login</Text>
                              </TouchableOpacity>
                          </View>
      </View>
    </ScrollWrapper>
  );
}

