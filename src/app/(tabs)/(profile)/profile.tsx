import { useCallback, useRef, useState } from "react";
import {
  View,
  StyleSheet,
  Text,
  useColorScheme,
  TouchableOpacity,
  Dimensions,
} from "react-native";
import RightArrow from "@/assets/icons/right-arrow.svg";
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
import {
  BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { SelectableList } from "@/components/SelectableList";
import { languages } from "@/utils/scripts/localization";
import i18n from "@/i18n";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ChangePasswordSheet } from "@/components/ChangePasswordSheet";
import GenericButton from "@/components/GenericButton";
import { Feather } from "@expo/vector-icons";

export enum SheetStep {
  changePassword,
  passwordChanged,
  changeLanguage
}

const Profile = () => {
  const background = useThemeColor("background");
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const isDarkMode = useColorScheme() === "dark";
  const { t } = useTranslation();
  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const [bottomSheetType, setBottomSheetType] = useState<SheetStep | undefined>(undefined);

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
          <Feather name="key" size={100} color="black" />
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
        )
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
      onPress: () => {
        router.push({
          pathname: "/(tabs)/(profile)/myPolls",
          params: { title: t("myPolls") },
        });
      },
      title: t("myPolls"),
      icon: (
        <View style={styles.rightArrowContainer}>
          <RightArrow color={textColor} />
        </View>
      ),
    },
    {
      onPress: () => {
        router.push({
          pathname: "/(tabs)/(profile)/votedPolls",
          params: { title: "Oyladığım Anketler" },
        });
      },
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
      onPress: () => {
        router.replace("/login");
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
      containerStyle: { paddingLeft: 38, marginLeft: 0 },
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  iconContainer: {
    marginTop: 30,
    alignSelf: "center",
  },
  infoText: {
    marginTop: 20,
    textAlign: "center",
    fontFamily: "Sen",
    fontSize: 16,
    marginHorizontal: 24,
    marginBottom: 10,
    lineHeight: 25,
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

export default Profile;
