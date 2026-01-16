import { useThemeColor } from "@/hooks/useThemeColor";
import { Ionicons } from "@expo/vector-icons";
import { BottomSheetTextInput, BottomSheetView } from "@gorhom/bottom-sheet";
import { memo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  StyleSheet,
} from "react-native";
import GenericButton from "./GenericButton";

export enum SheetStep {
  changePassword,
  passwordChanged,
  changeLanguage,
}

export const ChangePasswordSheet = memo(({ setBottomSheetType }: any) => {
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const bottomSheetInputBackground = useThemeColor(
    "bottomSheetInputBackground"
  );
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const { t } = useTranslation();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isVisibleOld, setIsVisibleOld] = useState(false);
  const [isVisibleNew, setIsVisibleNew] = useState(false);

  const isDisabled = oldPassword.trim() === "" || newPassword.trim() === "";

  return (
    <BottomSheetView>
      <View style={[styles.headerContainer, { borderColor }]}>
        <Text style={[styles.headerText, { color: textColor }]}>
          Change Password
        </Text>
      </View>

      <View style={{ marginTop: 16 }}>
        <BottomSheetTextInput
          textContentType="oneTimeCode"
          secureTextEntry={!isVisibleOld}
          placeholder={"Old Password"}
          onChangeText={setOldPassword}
          value={oldPassword}
          style={[
            styles.textInput,
            {
              color: textColor,
              backgroundColor: bottomSheetInputBackground,
              borderColor: borderColor,
              marginBottom: 16,
              paddingRight: 48,
            },
          ]}
        />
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
          placeholder={"New Password"}
          onChangeText={setNewPassword}
          value={newPassword}
          style={[
            styles.textInput,
            {
              color: textColor,
              backgroundColor: bottomSheetInputBackground,
              borderColor: borderColor,
              paddingRight: 48,
            },
          ]}
        />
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
        handlePress={() => {
          setBottomSheetType(SheetStep.passwordChanged);
        }}
        disabled={isDisabled}
        text={t("change")}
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
    fontFamily: "SenBold",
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
    fontFamily: "SenBold",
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
    fontFamily: "Sen",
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
