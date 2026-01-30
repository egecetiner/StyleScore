import { useThemeColor } from "@/hooks/useThemeColor";
import { Ionicons } from "@expo/vector-icons";
import { BottomSheetTextInput, BottomSheetView } from "@gorhom/bottom-sheet";
import { memo, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  StyleSheet,
} from "react-native";
import GenericButton from "./GenericButton";
import { useAuthContext } from "@/context/AuthContext";
import { getAuth, EmailAuthProvider, reauthenticateWithCredential } from "@react-native-firebase/auth";
import { useToast } from "@/context/ToastContext";

export enum SheetStep {
  changePassword,
  passwordChanged,
  changeLanguage,
}

export const ChangePasswordSheet = memo(({ handleDismiss }: { handleDismiss: () => void }) => {
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const bottomSheetInputBackground = useThemeColor(
    "bottomSheetInputBackground"
  );
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const errorColor = "#E74C4C";
  const { t } = useTranslation();
  const { showToast } = useToast();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isVisibleOld, setIsVisibleOld] = useState(false);
  const [isVisibleNew, setIsVisibleNew] = useState(false);
  const [oldPasswordError, setOldPasswordError] = useState("");
  const [newPasswordError, setNewPasswordError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const isDisabled = oldPassword.trim() === "" || newPassword.trim() === "" || isLoading;

  const validateNewPassword = useCallback((password: string) => {
    if (password.length > 0 && password.length < 6) {
      return t("auth.validation.minChars", { count: 6 });
    }
    return "";
  }, [t]);

  const handleNewPasswordChange = useCallback((text: string) => {
    setNewPassword(text);
    setNewPasswordError(validateNewPassword(text));
  }, [validateNewPassword]);

  /* eslint-disable react-hooks/exhaustive-deps */
  const { user, changePassword } = useAuthContext();

  const handleSubmit = async () => {
    if (isLoading) return;

    // Clear previous errors
    setOldPasswordError("");
    setNewPasswordError("");

    // Validate new password
    const newPwdError = validateNewPassword(newPassword);
    if (newPwdError) {
      setNewPasswordError(newPwdError);
      return;
    }

    if (!user || !user.email) return;

    setIsLoading(true);

    try {
      // 1. Re-authenticate with old password to verify it
      const auth = getAuth();
      const credential = EmailAuthProvider.credential(user.email, oldPassword);
      await reauthenticateWithCredential(auth.currentUser!, credential);

      // 2. Change password
      await changePassword(newPassword);

      // Success - close bottom sheet and show toast
      setOldPassword("");
      setNewPassword("");
      handleDismiss();
      showToast(t("passwordChangedSuccess"), { variant: "success" });
    } catch (error: any) {
      console.error("Change password error", error);
      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
        setOldPasswordError(t("auth.errors.invalidCredentials"));
      } else if (error.code === 'auth/requires-recent-login') {
        // Should be handled by step 1, but just in case
        setOldPasswordError(t("reauthRequiredMessage"));
      } else {
        setNewPasswordError(t("auth.errors.networkError"));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <BottomSheetView>
      <View style={[styles.headerContainer, { borderColor }]}>
        <Text style={[styles.headerText, { color: textColor }]}>
          {t("changePassword")}
        </Text>
      </View>

      <View style={{ marginTop: 16 }}>
        <BottomSheetTextInput
          autoCorrect={false}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          keyboardType="default"
          textContentType="oneTimeCode"
          secureTextEntry={!isVisibleOld}
          placeholder={t("auth.oldPassword")}
          onChangeText={(text) => {
            setOldPassword(text);
            if (oldPasswordError) setOldPasswordError("");
          }}
          value={oldPassword}
          style={[
            styles.textInput,
            {
              color: textColor,
              backgroundColor: bottomSheetInputBackground,
              borderColor: oldPasswordError ? errorColor : borderColor,
              marginBottom: oldPasswordError ? 4 : 16,
              paddingRight: 48,
            },
          ]}
        />
        {oldPasswordError ? (
          <Text style={[styles.errorText, { color: errorColor }]}>
            {oldPasswordError}
          </Text>
        ) : null}
        {oldPassword.trim() === "" ? null : (
          <TouchableOpacity
            style={{
              position: "absolute",
              right: 26,
              height: 48,
              justifyContent: "center",
              width: 48,
              alignItems: "center",
            }}
            onPress={() => {
              setIsVisibleOld((prev) => !prev);
            }}
          >
            <Ionicons
              name={isVisibleOld ? "eye-off" : "eye"}
              size={20}
              color={buttonDisabledText}
            />
          </TouchableOpacity>
        )}
      </View>
      <View>
        <BottomSheetTextInput
          textContentType="oneTimeCode"
          secureTextEntry={!isVisibleNew}
          placeholder={t("auth.newPassword")}
          autoCapitalize="none"
          onChangeText={handleNewPasswordChange}
          value={newPassword}
          style={[
            styles.textInput,
            {
              color: textColor,
              backgroundColor: bottomSheetInputBackground,
              borderColor: newPasswordError ? errorColor : borderColor,
              paddingRight: 48,
              marginBottom: newPasswordError ? 4 : 16,
            },
          ]}
        />
        {newPasswordError ? (
          <Text style={[styles.errorText, { color: errorColor }]}>
            {newPasswordError}
          </Text>
        ) : null}
        {newPassword.trim() === "" ? null : (
          <TouchableOpacity
            style={{
              position: "absolute",
              right: 26,
              top: 0,
              height: 48,
              justifyContent: "center",
              width: 48,
              alignItems: "center",
            }}
            onPress={() => {
              setIsVisibleNew((prev) => !prev);
            }}
          >
            <Ionicons
              name={isVisibleNew ? "eye-off" : "eye"}
              size={20}
              color={buttonDisabledText}
            />
          </TouchableOpacity>
        )}
      </View>
      <GenericButton
        containerStyle={styles.buttonContainer}
        handlePress={handleSubmit}
        disabled={isDisabled}
        text={isLoading ? t("processing") : t("change")}
      />
    </BottomSheetView>
  );
});
ChangePasswordSheet.displayName = "ChangePasswordSheet";
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerText: {
    textAlign: "center",
    fontFamily: "sen-bold",
    fontSize: 20,
  },
  headerContainer: {
    marginTop: 10,
    paddingHorizontal: 24,
    paddingBottom: 15,
    borderBottomWidth: 1,
  },
  row: {
    height: 70,
    borderBottomWidth: 1,
    marginLeft: 38,
    paddingRight: 40,
    display: "flex",
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  containerTitle: {
    fontFamily: "sen-bold",
    fontSize: 20,
  },
  rightArrowContainer: {
    display: "flex",
    width: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  contentContainer: {
    paddingBottom: 20,
  },
  textInput: {
    fontSize: 14,
    fontFamily: "sen-regular",
    alignSelf: "center",
    paddingVertical: "auto",
    marginRight: 24,
    marginLeft: 24,
    width: Dimensions.get("window").width - 48,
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
  errorText: {
    fontSize: 12,
    fontFamily: "ibmplexsans-regular",
    marginHorizontal: 24,
    marginBottom: 12,
  },
  buttonContainer: {
    marginTop: 8,
    marginBottom: 24,
    marginHorizontal: 24,
    height: 48,
    borderRadius: 10,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
});

