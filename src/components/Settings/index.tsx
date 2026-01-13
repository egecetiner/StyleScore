import { useCallback, useRef, useState } from "react";
import {
  View,
  Text,
  useColorScheme,
  TouchableOpacity,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BottomSheetModal } from "@gorhom/bottom-sheet";

import Shield from "@/assets/icons/shield.svg";
import LogOutIcon from "@/assets/icons/log-out.svg";
import DeleteAccountIcon from "@/assets/icons/delete-account.svg";
import TermsPolicy from "@/assets/icons/terms-policy.svg";
import TermsPolicyDark from "@/assets/icons/terms-policy-dark.svg";
import LanguageIcon from "@/assets/icons/language.svg";
import ChangePasswordIcon from "@/assets/icons/change-password.svg";

import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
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

export enum SheetStep {
  changePassword,
  passwordChanged,
  changeLanguage,
}

const SettingsComponent = () => {
  const { logout } = useAuthContext();
  const { t } = useTranslation();

  const background = useThemeColor("background");
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const isDarkMode = useColorScheme() === "dark";

  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const [bottomSheetType, setBottomSheetType] = useState<SheetStep | undefined>(
    undefined
  );

  const openSheet = useCallback((type: SheetStep) => {
    setBottomSheetType(type);
    requestAnimationFrame(() => {
      bottomSheetModalRef.current?.present();
    });
  }, []);

  const handleDismiss = useCallback(() => {
    bottomSheetModalRef.current?.dismiss();
    setBottomSheetType(undefined);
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
              Şifre Değiştirildi!
            </Text>

            <View style={styles.iconContainer}>
              <Shield height={100} />
            </View>

            <Text style={[styles.infoText, { color: textColor }]}>
              Şifreniz başarıyla değiştirildi.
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
      title: "Change Password",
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
      title: "Oturumu Kapat",
      icon: <LogOutIcon color={textColor} />,
      onPress: async () => {
        await logout();
        router.replace(routerPathnames.login);
      },
    },
    {
      title: t("deleteAccount"),
      icon: <DeleteAccountIcon color={textColor} />,
      onPress: () => { },
      containerStyle: { paddingLeft: 48, marginLeft: 0 },
    },
  ];

  return (
    <GestureHandlerRootView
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
        onDismiss={handleDismiss}
      >
        {bottomSheetType !== undefined && <BottomSheetContent />}
      </CustomBottomSheet>
    </GestureHandlerRootView>
  );
};

export default SettingsComponent;
