import { useCallback, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
} from "react-native";
import { BottomSheetModal } from "@gorhom/bottom-sheet";

import Shield from "@/assets/icons/shield.svg";
import LogOutIcon from "@/assets/icons/log-out.svg";
import DeleteAccountIcon from "@/assets/icons/delete-account.svg";
import TermsPolicy from "@/assets/icons/terms-policy.svg";
import TermsPolicyDark from "@/assets/icons/terms-policy-dark.svg";
import LanguageIcon from "@/assets/icons/language.svg";
import ChangePasswordIcon from "@/assets/icons/change-password.svg";

import { useThemeColor } from "@/hooks/useThemeColor";
import { useThemeContext } from "@/context/ThemeContext";
import { useTranslation } from "react-i18next";
import { router, useNavigation } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

import CustomBottomSheet from "@/components/CustomBottomSheet";
import { SelectableList } from "@/components/SelectableList";
import { ChangePasswordSheet } from "@/components/ChangePasswordSheet";
import GenericButton from "@/components/GenericButton";

import { languages } from "@/utils/scripts/localization";
import i18n from "@/i18n";
import { useAuthContext } from "@/context/AuthContext";
import { routerPathnames } from "@/utils/constants/routes";
import { styles } from "./Settings.styles";
import { resetToPath } from "@/utils/helpers/navigationDispatch";

export enum SheetStep {
  changePassword,
  passwordChanged,
  changeLanguage,
}

const SettingsComponent = () => {
  const { logout, deleteAccount } = useAuthContext();
  const navigation = useNavigation();
  const { t } = useTranslation();

  const background = useThemeColor("background");
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const { colorScheme } = useThemeContext();
  const isDarkMode = colorScheme === "dark";

  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const isSheetOpenRef = useRef(false);
  const pendingOpenRef = useRef<null | { type: SheetStep }>(null);
  const [bottomSheetType, setBottomSheetType] = useState<SheetStep | undefined>(
    undefined
  );

  const openSheet = useCallback((type: SheetStep) => {
    if (isSheetOpenRef.current) {
      pendingOpenRef.current = { type };
      bottomSheetModalRef.current?.dismiss();
      return;
    }

    isSheetOpenRef.current = true;
    setBottomSheetType(type);
    bottomSheetModalRef.current?.present();
  }, []);

  const onSheetDismiss = useCallback(() => {
    if (pendingOpenRef.current) {
      const nextType = pendingOpenRef.current.type;
      pendingOpenRef.current = null;

      setBottomSheetType(nextType);
      bottomSheetModalRef.current?.present();
      return;
    }

    isSheetOpenRef.current = false;
    setBottomSheetType(undefined);
  }, []);

  const handleDismiss = useCallback(() => {
    bottomSheetModalRef.current?.dismiss();
  }, []);

  const BottomSheetContent = () => {
    switch (bottomSheetType) {
      case SheetStep.changePassword:
        return (
          <ChangePasswordSheet setBottomSheetType={setBottomSheetType} />
        );

      case SheetStep.passwordChanged:
        return (
          <>
            <Text
              style={[styles.headerText, { color: textColor, marginTop: 10 }]}
            >
              {t("passwordChangedTitle")}
            </Text>

            <View style={styles.iconContainer}>
              <Shield height={100} />
            </View>

            <Text style={[styles.infoText, { color: textColor }]}>
              {t("passwordChangedMessage")}
            </Text>

            <GenericButton
              containerStyle={styles.buttonContainer}
              handlePress={handleDismiss}
              text={t("okay")}
            />
          </>
        );

      case SheetStep.changeLanguage:
        return (
          <SelectableList
            items={languages}
            toggleSelection={async (item: any) => {
              await AsyncStorage.setItem("language", item.value);
              i18n.changeLanguage(item.value);
              handleDismiss();
            }}
          />
        );

      default:
        return null;
    }
  };

  const items = [
    {
      title: t("changePassword"),
      icon: <ChangePasswordIcon color={textColor} />,
      onPress: () => openSheet(SheetStep.changePassword),
    },
    {
      title: t("changeLanguage"),
      icon: <LanguageIcon color={textColor} />,
      onPress: () => openSheet(SheetStep.changeLanguage),
    },
    {
      title: t("termsPolicy"),
      icon: isDarkMode ? <TermsPolicyDark /> : <TermsPolicy />,
      onPress: () => { },
    },
    {
      title: t("logout"),
      icon: <LogOutIcon color={textColor} />,
      onPress: async () => {
        await logout();
        resetToPath(navigation, routerPathnames.login);
      },
    },
    {
      title: t("deleteAccount"),
      icon: <DeleteAccountIcon color={textColor} />,
      onPress: () => {
        Alert.alert(
          t("deleteAccount"),
          t("deleteAccountConfirmation"),
          [
            {
              text: t("cancel"),
              style: "cancel",
            },
            {
              text: t("delete"),
              style: "destructive",
              onPress: async () => {
                try {
                  await deleteAccount();
                  resetToPath(navigation, routerPathnames.signup);
                } catch (error: any) {
                  console.error("Delete account error", error);

                  // Handle requires-recent-login error
                  if (error?.code === 'auth/requires-recent-login') {
                    Alert.prompt(
                      t("reauthRequired"),
                      t("reauthRequiredMessage"),
                      [
                        {
                          text: t("cancel"),
                          style: "cancel",
                        },
                        {
                          text: t("continue"),
                          onPress: async (password?: string) => {
                            try {
                              await deleteAccount(password);
                              resetToPath(navigation, routerPathnames.signup);
                            } catch (retryError) {
                              console.error("Delete retry error", retryError);
                            }
                          },
                        },
                      ],
                      "secure-text"
                    );
                  }
                }
              },
            },
          ]
        );
      },
      containerStyle: { paddingLeft: 48, marginLeft: 0 },
    },
  ];

  return (
    <View
      style={[styles.container, { backgroundColor: background }]}
    >
      {items.map(({ title, icon, onPress, containerStyle }, index) => (
        <TouchableOpacity
          key={index}
          activeOpacity={1}
          onPress={onPress}
          style={[styles.row, { borderColor }, containerStyle]}
        >
          <Text style={[styles.containerTitle, { color: textColor }]}>
            {title}
          </Text>
          {icon}
        </TouchableOpacity>
      ))}

      <CustomBottomSheet
        ref={bottomSheetModalRef}
        containerStyle={styles.contentContainer}
        onDismiss={onSheetDismiss}
      >
        {bottomSheetType !== undefined && <BottomSheetContent />}
      </CustomBottomSheet>
    </View>
  );
};

export default SettingsComponent;
