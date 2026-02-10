import { useCallback, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
} from "react-native";
import { BottomSheetModal } from "@gorhom/bottom-sheet";

import LogOutIcon from "@/assets/icons/log-out.svg";
import DeleteAccountIcon from "@/assets/icons/delete-account.svg";
import TermsPolicy from "@/assets/icons/terms-policy.svg";
import TermsPolicyDark from "@/assets/icons/terms-policy-dark.svg";
import LanguageIcon from "@/assets/icons/language.svg";
import ChangePasswordIcon from "@/assets/icons/change-password.svg";
import BlockIcon from "@/assets/icons/block.svg";

import { useThemeColor } from "@/hooks/useThemeColor";
import { useThemeContext } from "@/context/ThemeContext";
import { useTranslation } from "react-i18next";
import { useNavigation } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

import CustomBottomSheet from "@/components/CustomBottomSheet";
import { SelectableList } from "@/components/SelectableList";
import { ChangePasswordSheet } from "@/components/ChangePasswordSheet";
import { DeleteAccountSheet } from "@/components/DeleteAccountSheet";
import BlockedUsersContent from "@/components/Polls/BottomSheetContents/BlockedUsersContent";
import LeaderboardRulesContent from "@/components/Settings/LeaderboardRulesContent";
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { languages } from "@/utils/scripts/localization";
import i18n from "@/i18n";
import { useAuthContext } from "@/context/AuthContext";
import { useFeedFilters } from "@/context/FeedFilterContext";
import { routerPathnames } from "@/utils/constants/routes";
import { styles } from "./Settings.styles";
import { resetToPath } from "@/utils/helpers/navigationDispatch";
import { getAuth } from "@react-native-firebase/auth";

export enum SheetStep {
  changePassword,
  changeLanguage,
  deleteAccount,
  deleteAccountReauth,
  blockedUsers,
  leaderboardRules,
}

const SettingsComponent = () => {
  const { logout, deleteAccount, forceDeleteAccount } = useAuthContext();
  const { resetFilters } = useFeedFilters();
  const navigation = useNavigation();
  const { t } = useTranslation();

  const background = useThemeColor("background");
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const { colorScheme } = useThemeContext();
  const isDarkMode = colorScheme === "dark";

  // Check if user signed up with email (not Google/social)
  const isEmailUser = useMemo(() => {
    const currentUser = getAuth().currentUser;
    if (!currentUser) return false;
    return currentUser.providerData.some(provider => provider.providerId === 'password');
  }, []);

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

  const handleDeleteAccount = useCallback(async (password?: string) => {
    if (isEmailUser) {
      // Email users need password re-auth
      await deleteAccount(password);
    } else {
      // Google/social users use Admin SDK force delete
      await forceDeleteAccount();
    }
    // Clear filters on account deletion
    resetFilters();
    handleDismiss();
    resetToPath(navigation, routerPathnames.signup);
  }, [isEmailUser, deleteAccount, forceDeleteAccount, resetFilters, handleDismiss, navigation]);

  const BottomSheetContent = () => {
    switch (bottomSheetType) {
      case SheetStep.changePassword:
        return (
          <ChangePasswordSheet handleDismiss={handleDismiss} />
        );

      case SheetStep.changeLanguage:
        return (
          <View style={{ flex: 1 }}>
            <View style={[styles.headerContainer, { borderColor }]}>
              <Text style={[styles.headerText, { color: textColor }]}>
                {t("changeLanguage")}
              </Text>
            </View>
            <SelectableList
              items={languages}
              toggleSelection={async (item: any) => {
                await AsyncStorage.setItem("language", item.value);
                i18n.changeLanguage(item.value);
                // Sync language preference to backend for localized notifications
                try {
                  const { updateUserProfile } = await import("@/api/client");
                  await updateUserProfile({ language: item.value });
                } catch (e) {
                  console.error("Failed to sync language preference:", e);
                }
                handleDismiss();
              }}
            />
          </View>
        );

      case SheetStep.deleteAccount:
        return (
          <DeleteAccountSheet
            onCancel={handleDismiss}
            onDelete={async () => {
              if (isEmailUser) {
                // Email users go to reauth step
                setBottomSheetType(SheetStep.deleteAccountReauth);
              } else {
                // Google/social users delete directly
                await handleDeleteAccount();
              }
            }}
          />
        );

      case SheetStep.deleteAccountReauth:
        return (
          <DeleteAccountSheet
            onCancel={handleDismiss}
            onDelete={async (password: any) => {
              await handleDeleteAccount(password);
            }}
            requiresPassword
          />
        );

      case SheetStep.blockedUsers:
        return <BlockedUsersContent handleDismiss={handleDismiss} />;

      case SheetStep.leaderboardRules:
        return <LeaderboardRulesContent handleDismiss={handleDismiss} />;

      default:
        return null;
    }
  };

  const ICON_SIZE = 20;

  const items = [
    {
      title: t("changePassword"),
      icon: <ChangePasswordIcon width={ICON_SIZE} height={ICON_SIZE} color={textColor} />,
      onPress: () => openSheet(SheetStep.changePassword),
      isEmailOnly: true,
    },
    {
      title: t("changeLanguage"),
      icon: <LanguageIcon width={ICON_SIZE} height={ICON_SIZE} color={textColor} />,
      onPress: () => openSheet(SheetStep.changeLanguage),
    },
    {
      title: t("termsPolicy"),
      icon: isDarkMode ? <TermsPolicyDark width={ICON_SIZE} height={ICON_SIZE} /> : <TermsPolicy width={ICON_SIZE} height={ICON_SIZE} />,
      onPress: () => { },
    },
    {
      title: t("leaderboardRules.title"),
      icon: <MaterialIcons name="leaderboard" size={ICON_SIZE} color={textColor} />,
      onPress: () => openSheet(SheetStep.leaderboardRules),
    },
    {
      title: t("blockedUsers"),
      icon: <BlockIcon width={ICON_SIZE} height={ICON_SIZE} color={textColor} />,
      onPress: () => openSheet(SheetStep.blockedUsers),
    },
    {
      title: t("logout"),
      icon: <LogOutIcon width={ICON_SIZE} height={ICON_SIZE} color={textColor} />,
      onPress: async () => {
        await logout();
        // Clear filters on logout
        resetFilters();
        resetToPath(navigation, routerPathnames.login);
      },
    },
    {
      title: t("deleteAccount"),
      icon: <DeleteAccountIcon width={ICON_SIZE} height={ICON_SIZE} color={textColor} />,
      onPress: () => openSheet(SheetStep.deleteAccount),
      containerStyle: { paddingLeft: 48, marginLeft: 0 },
    },
  ];

  return (
    <View
      style={[styles.container, { backgroundColor: background }]}
    >
      {items
        .filter(item => !item.isEmailOnly || isEmailUser)
        .map(({ title, icon, onPress, containerStyle }, index) => (
          <TouchableOpacity
            key={index}
            activeOpacity={1}
            onPress={onPress}
            style={[styles.row, { borderColor }, containerStyle]}
          >
            <Text style={[styles.containerTitle, { color: textColor }]}>
              {title}
            </Text>
            <View style={{ width: ICON_SIZE, height: ICON_SIZE, alignItems: 'center', justifyContent: 'center' }}>
              {icon}
            </View>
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

