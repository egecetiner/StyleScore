import { useThemeColor } from "@/hooks/useThemeColor";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Text, TouchableOpacity, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import ArrowDown from "@/assets/icons/arrow-down.svg";
import { langKeyToLangLabel, languages } from "@/utils/scripts/localization";
import i18n from "@/i18n";
import AsyncStorage from "@react-native-async-storage/async-storage";
import GenericButton from "@/components/GenericButton";
import CustomBottomSheet from "@/components/CustomBottomSheet";

export default function ChangeLanguage() {
  const background = useThemeColor("background");
  const textColor = useThemeColor("text");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");
  const { t } = useTranslation();
  const currentLanguage = i18n.language;
  const langLabel = langKeyToLangLabel(currentLanguage.slice(0, 2));
  const [selectedValue, setSelectedValue] = useState({
    label: "🇹🇷    Türkçe",
    value: "tr-Tr",
  });

  useEffect(() => {
    setSelectedValue({ label: langLabel, value: currentLanguage });
  }, [currentLanguage, langLabel]);

  const handlePress = async () => {
    await AsyncStorage.setItem("language", selectedValue.value);
    i18n.changeLanguage(selectedValue.value);
  };

  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const snapPoints = useMemo(() => [620, 620], []);

  const handleSnapPress = useCallback(() => {
    bottomSheetModalRef.current?.present();
  }, []);

  const renderItem = useCallback(
    (item: { label: string; value: string }, index: number) => (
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
        <Text style={[styles.itemText, { color: textColor }]}>{item.label}</Text>
      </TouchableOpacity>
    ),
    [borderColor, textColor]
  );

  return (
    <GestureHandlerRootView style={[styles.container, { backgroundColor: background }]}>
      <TouchableOpacity
        style={[
          styles.menuText,
          { backgroundColor: inputBackground, borderColor: borderColor },
        ]}
        onPress={handleSnapPress}
      >
        <Text style={[styles.menuTextLabel, { color: textColor }]}>
          {selectedValue.label}
        </Text>
        <ArrowDown color={textColor} />
      </TouchableOpacity>

      <GenericButton
        handlePress={handlePress}
        disabled={langLabel === selectedValue.label}
        text={t("change")}
      />
      <CustomBottomSheet ref={bottomSheetModalRef} containerStyle={styles.contentContainer} snapPoints={snapPoints}>
        {languages.map(renderItem)}
      </CustomBottomSheet>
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
  itemText: {
    fontSize: 16,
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
  menuTextLabel: {
    fontSize: 14,
    fontFamily: "Sen",
  },
});
