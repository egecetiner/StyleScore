import { useCallback, useRef, useState } from "react";
import {
  View,
  Text,
  useColorScheme,
  TouchableOpacity,
} from "react-native";
import RightArrow from "@/assets/icons/right-arrow.svg";
import Shield from "@/assets/icons/shield.svg";
import LogOutIcon from "@/assets/icons/log-out.svg";
import DeleteAccountIcon from "@/assets/icons/delete-account.svg";
import TermsPolicy from "@/assets/icons/terms-policy.svg";
import TermsPolicyDark from "@/assets/icons/terms-policy-dark.svg";
import LanguageIcon from "@/assets/icons/language.svg";
import ChangePasswordIcon from "@/assets/icons/change-password.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import CustomBottomSheet from "@/components/CustomBottomSheet";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { SelectableList } from "@/components/SelectableList";
import { languages } from "@/utils/scripts/localization";
import i18n from "@/i18n";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ChangePasswordSheet } from "@/components/ChangePasswordSheet";
import GenericButton from "@/components/GenericButton";
import { useAuthContext } from "@/context/AuthContext";
import { routerPathnames } from "@/utils/constants/routes";
import { styles } from "./Settings.styles";
import { debounce } from "@/utils/scripts/basicScripts";

export enum SheetStep {
  changePassword,
  passwordChanged,
  changeLanguage,
}

const SettingsComponent = () => {
      const { logout } = useAuthContext();
  const background = useThemeColor("background");
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const isDarkMode = useColorScheme() === "dark";
  const { t } = useTranslation();
  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const [bottomSheetType, setBottomSheetType] = useState<SheetStep | undefined>(
    undefined
  );

  const handleDismiss = useCallback(() => {
    bottomSheetModalRef.current?.dismiss();
    setBottomSheetType(undefined);
  }, []);

  const BottomSheetContent = () => {
    switch (bottomSheetType) {
      case SheetStep.changePassword:
        return <ChangePasswordSheet setBottomSheetType={setBottomSheetType} />;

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
    }
  };

  const items = [
    {
      onPress: debounce(() => {
        router.push({
          pathname: routerPathnames.votedPolls,
          params: { title: "Oyladığım Anketler" },
        });
      },500),
      title: "Oyladığım Anketler",
      icon: (
        <View style={styles.rightArrowContainer}>
          <RightArrow color={textColor} />
        </View>
      ),
    },
    {
      onPress: () => {
        setBottomSheetType(SheetStep.changePassword);
        bottomSheetModalRef.current?.present();
      },
      title: "Change Password",
      icon: <ChangePasswordIcon color={textColor} />,
    },
    {
      onPress: () => {
        setBottomSheetType(SheetStep.changeLanguage);
        bottomSheetModalRef.current?.present();
      },
      title: t("changeLanguage"),
      icon: <LanguageIcon color={textColor} />,
    },
    {
      onPress: () => {
        console.log("asd3");
      },
      title: t("termsPolicy"),
      icon: isDarkMode ? <TermsPolicyDark /> : <TermsPolicy />,
    },
    {
      onPress: async () => {
        await logout()
        router.replace(routerPathnames.login);
      },
      title: "Oturumu Kapat",
      icon: <LogOutIcon color={textColor} />,
    },
    {
      onPress: () => {
        console.log("asd5");
      },
      title: t("deleteAccount"),
      icon: <DeleteAccountIcon color={textColor} />,
      containerStyle: { paddingLeft: 48, marginLeft: 0 },
    },
  ];

  return (
    <GestureHandlerRootView
      style={[styles.container, { backgroundColor: background }]}
    >
      {items.map(({ onPress, title, icon, containerStyle }, index) => (
        <TouchableOpacity
          activeOpacity={1}
          onPress={onPress}
          key={index}
          style={[styles.row, { borderColor: borderColor }, containerStyle]}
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
        <BottomSheetContent />
      </CustomBottomSheet>
    </GestureHandlerRootView>
  );
};

export default SettingsComponent;