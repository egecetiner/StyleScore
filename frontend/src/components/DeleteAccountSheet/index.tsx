import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import { useTranslation } from "react-i18next";
import { useThemeColor } from "@/hooks/useThemeColor";
import { Ionicons } from "@expo/vector-icons";

interface DeleteAccountSheetProps {
  onCancel: () => void;
  onDelete: (password?: string) => Promise<void>;
  requiresPassword?: boolean;
}

export const DeleteAccountSheet = ({
  onCancel,
  onDelete,
  requiresPassword = false,
}: DeleteAccountSheetProps) => {
  const { t } = useTranslation();
  const [password, setPassword] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const textColor = useThemeColor("text");
  const secondaryText = useThemeColor("buttonDisabledText");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");
  const placeholderColor = useThemeColor("placeholderColor");
  const errorColor = "#E74C4C";
  const warningBackground = "#FEF3F2";
  const warningBorder = "#FEE4E2";

  const handleDelete = async () => {
    setIsDeleting(true);
    setError(null);
    try {
      await onDelete(requiresPassword ? password : undefined);
    } catch (err: any) {
      if (err?.code === "auth/wrong-password") {
        setError(t("wrongPassword"));
      } else if (err?.code === "auth/requires-recent-login") {
        setError(t("reauthRequiredMessage"));
      } else {
        setError(t("somethingWentWrong"));
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Warning Icon */}
      <View style={[styles.iconWrapper, { backgroundColor: warningBackground, borderColor: warningBorder }]}>
        <View style={[styles.iconInner, { backgroundColor: "#FEE4E2" }]}>
          <Ionicons name="warning" size={28} color={errorColor} />
        </View>
      </View>

      {/* Title */}
      <Text style={[styles.title, { color: textColor }]}>
        {requiresPassword ? t("reauthRequired") : t("deleteAccount")}
      </Text>

      {/* Description */}
      <Text style={[styles.description, { color: secondaryText }]}>
        {requiresPassword
          ? t("reauthRequiredMessage")
          : t("deleteAccountWarning")}
      </Text>

      {/* Warning Box */}
      {!requiresPassword && (
        <View style={[styles.warningBox, { backgroundColor: warningBackground, borderColor: warningBorder }]}>
          <Text style={[styles.warningText, { color: errorColor }]}>
            {t("deleteAccountIrreversible")}
          </Text>
        </View>
      )}

      {/* Password Input (if required) */}
      {requiresPassword && (
        <BottomSheetTextInput
          style={[
            styles.input,
            {
              color: textColor,
              backgroundColor: inputBackground,
              borderColor: error ? errorColor : borderColor,
            },
          ]}
          placeholder={t("enterPassword")}
          placeholderTextColor={placeholderColor}
          secureTextEntry
          value={password}
          onChangeText={(text: string) => {
            setPassword(text);
            setError(null);
          }}
          autoCapitalize="none"
          autoCorrect={false}
        />
      )}

      {/* Error Message */}
      {error && (
        <Text style={[styles.errorText, { color: errorColor }]}>{error}</Text>
      )}

      {/* Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[
            styles.button,
            styles.cancelButton,
            { backgroundColor: inputBackground, borderColor },
          ]}
          onPress={onCancel}
          disabled={isDeleting}
        >
          <Text style={[styles.cancelButtonText, { color: textColor }]}>
            {t("cancel")}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.button,
            styles.deleteButtonStyle,
            {
              backgroundColor: isDeleting || (requiresPassword && !password.trim())
                ? "#FDA29B"
                : errorColor,
            },
          ]}
          onPress={handleDelete}
          disabled={isDeleting || (requiresPassword && !password.trim())}
        >
          {isDeleting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.deleteButtonText}>{t("delete")}</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 24,
    alignItems: "center",
  },
  iconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 8,
    marginBottom: 16,
  },
  iconInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 20,
    fontFamily: "sen-bold",
    textAlign: "center",
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    fontFamily: "sen-regular",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  warningBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
    width: "100%",
  },
  warningText: {
    fontSize: 13,
    fontFamily: "sen-medium",
    textAlign: "center",
    lineHeight: 18,
  },
  input: {
    width: "100%",
    height: 48,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 14,
    fontFamily: "sen-regular",
    marginBottom: 8,
    textAlign: "center"
  },
  errorText: {
    fontSize: 12,
    fontFamily: "sen-regular",
    textAlign: "left",
    width: "100%",
    marginBottom: 16,
  },
  buttonContainer: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
    marginTop: 8,
  },
  button: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelButton: {
    borderWidth: 1,
  },
  cancelButtonText: {
    fontFamily: "sen-bold",
    fontSize: 14,
  },
  deleteButtonStyle: {},
  deleteButtonText: {
    fontFamily: "sen-bold",
    fontSize: 14,
    color: "#FFFFFF",
  },
});

export default DeleteAccountSheet;
