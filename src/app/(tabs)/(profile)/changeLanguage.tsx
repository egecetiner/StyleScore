import { useThemeColor } from "@/hooks/useThemeColor";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import ArrowDown from "@/assets/icons/arrow-down.svg";
import { langKeyToLangLabel, languages } from "@/utils/scripts/localization";
import i18n from "@/i18n";
import AsyncStorage from "@react-native-async-storage/async-storage";
import GenericButton from "@/components/GenericButton";

export default function ChangeLanguage() {
  const background = useThemeColor("background");
  const bottomSheetBackground = useThemeColor("bottomSheetBackground");
  const textColor = useThemeColor("text");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");
  const { t } = useTranslation();
  const currentLanguage = i18n.language;
  const langLabel = langKeyToLangLabel(currentLanguage.slice(0, 2));
  const [selectedValue, setSelectedValue] = useState({label: "🇹🇷    Türkçe", value: "tr-Tr"});

  useEffect(() => {
    setSelectedValue({label: langLabel, value: currentLanguage});
  }, []);

  const handlePress = async () => {
    await AsyncStorage.setItem("language", selectedValue.value);
    i18n.changeLanguage(selectedValue.value);
  };

  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const snapPoints = useMemo(() => [520, 520], []);

  const handleSnapPress = useCallback((index: number) => {
    bottomSheetModalRef.current?.present();
  }, []);

  // render
  const renderItem = useCallback(
    (item: {label: string, value: string}, index: number) => (
      <TouchableOpacity
        onPress={() => {
          setSelectedValue(item);
          bottomSheetModalRef.current?.dismiss();
        }}
        key={index}
        style={[
          styles.itemContainer,
          index !== languages.length - 1 && {
            borderBottomWidth: 1,
            borderBottomColor: borderColor,
          },
        ]}
      >
        <Text style={{ color: textColor, fontSize: 16 }}>{item.label}</Text>
      </TouchableOpacity>
    ),
    []
  );

  const renderBackdrop = useCallback(
    (props: any) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    []
  );
  return (
    <GestureHandlerRootView
      style={[styles.container, { backgroundColor: background }]}
    >
      <TouchableOpacity
        style={[
          styles.menuText,
          { backgroundColor: inputBackground, borderColor: borderColor },
        ]}
        onPress={() => handleSnapPress(0)}
      >
        <Text
          style={[
            {
              color: textColor,
              fontSize: 14,
              fontFamily: "Sen",
            },
          ]}
        >
          {selectedValue.label}
        </Text>
          <ArrowDown color={textColor} />
      </TouchableOpacity>

      <GenericButton
        handlePress={handlePress}
        disabled={langLabel === selectedValue.label}
        text={t("change")}
      />

      <BottomSheetModal
        backdropComponent={renderBackdrop}
        ref={bottomSheetModalRef}
        index={0}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        backgroundStyle={{ backgroundColor: bottomSheetBackground }}
        enableContentPanningGesture={true}
        enablePanDownToClose={true}
      >
        <BottomSheetScrollView
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled={true}
          contentContainerStyle={[
            styles.contentContainer,
            { backgroundColor: bottomSheetBackground },
          ]}
        >
          {languages.map(renderItem)}
        </BottomSheetScrollView>
      </BottomSheetModal>
    </GestureHandlerRootView>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    marginTop: 10,
    paddingBottom: 20,
  },
  itemContainer: {
    marginLeft: 32,
    marginRight: 32,
    paddingBottom: 15,
    paddingTop: 15,
  },
  menuText: {
    paddingLeft: 24,
    paddingRight: 24,
    marginTop: 24,
    height: 46,
    borderRadius: 8,
    borderWidth: 1,
    marginHorizontal: 24,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexDirection: "row",
  },
});
