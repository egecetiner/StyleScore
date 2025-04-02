import { useThemeColor } from "@/hooks/useThemeColor";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  TextInput,
  Keyboard,
} from "react-native";
import Background from "@/assets/icons/background.svg";
import { router } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import CustomBottomSheet from "@/components/CustomBottomSheet";
import { SelectableList } from "@/components/SelectableList";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import ArrowDown from "@/assets/icons/arrow-down.svg";
import { genderIcons, genderLabels, genderSingularLabels, genderTypes } from "@/utils/constants/basicConstants";
import { Genders } from "@/utils/types";
import { GestureHandlerRootView } from "react-native-gesture-handler";

export default function LastStep() {
  const backgroundColor = useThemeColor("background");
  const buttonDisabledBackground = useThemeColor("buttonDisabledBackground");
  const buttonDisabledText = useThemeColor("buttonDisabledText");
  const textColor = useThemeColor("text");
  const placeholderColor = useThemeColor("placeholderColor");
  const buttonBackground = useThemeColor("buttonBackground");
  const buttonText = useThemeColor("buttonText");
  const onboardBackground = useThemeColor("onboardBackground");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");
  const { width } = Dimensions.get("window");
  const [formData, setFormData] = useState({
    nickname: "",
    gender: "",
  });
  const fetchGenders = genderSingularLabels();
   const IconComponent = genderIcons[formData.gender as keyof typeof genderIcons];
  const handleChange = (key: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };
  const isDisabled =
    formData.nickname.trim() === "" || formData.gender === "";
    const bottomSheetModalRef = useRef<BottomSheetModal>(null);

    const handleSnapPress = useCallback(() => {
      Keyboard.dismiss()
      bottomSheetModalRef.current?.present();
    }, []);
  return (
    <GestureHandlerRootView>
    <KeyboardAwareScrollView
      keyboardShouldPersistTaps="handled"
      extraScrollHeight={180}
      contentContainerStyle={{
        height:
          800 - Dimensions.get("window").height > 0
            ? 750
            : Dimensions.get("window").height,
      }}
      style={[styles.container, { backgroundColor }]}
    >
      <Background
        style={{
          marginTop: 800 - Dimensions.get("window").height > 0 ? -300 : -220,
        }}
        width={width}
        height={650}
        color={onboardBackground}
      />

      <View
        style={{
          bottom:
            800 - Dimensions.get("window").height > 0
              ? 100
              : 940 - Dimensions.get("window").height,
        }}
      >
        <Text
          style={{
            fontFamily: "SenBold",
            fontSize: 40,
            color: textColor,
            textAlign: "center",
          }}
        >
          Last Step
        </Text>
        <Text
          style={{
            fontFamily: "Sen",
            fontSize: 16,
            color: buttonDisabledText,
            marginTop: 20,
            marginBottom: 32,
            marginHorizontal: 40,
            textAlign: "justify",
          }}
        >
          {
            "We ask for your gender to ensure fair competition and maintain the accuracy of poll results. Your gender selection cannot be changed later!"
          }
        </Text>

        <TextInput
          placeholder={"Nickname"}
          onChangeText={(text) => handleChange("nickname", text)}
          value={formData.nickname}
          style={[
            styles.textInput,
            {
              color: textColor,
              backgroundColor: inputBackground,
              borderColor: borderColor,
            },
          ]}
        />

<TouchableOpacity
        style={[
          styles.menuText,
          { backgroundColor: inputBackground, borderColor: borderColor },
        ]}
        onPress={handleSnapPress}
      >
      <View style={{flexDirection: "row", alignItems: "center"}}>
      {IconComponent && <IconComponent width={18} height={18} style={{marginRight: 12}} />}
                   
                   <Text style={[styles.menuTextLabel, { color:formData.gender ?  textColor : placeholderColor
                    }]}>
                     {formData.gender ?  fetchGenders[formData.gender] : "Gender"}
                   </Text>
      </View>
                        
        <ArrowDown color={placeholderColor} />
      </TouchableOpacity>

      <CustomBottomSheet
        ref={bottomSheetModalRef}
        containerStyle={styles.contentContainer}
      >
        <SelectableList
        hasGenderIcons
        label={fetchGenders}
          items={genderTypes}
          toggleSelection={(item: any) => {
           handleChange("gender", item)
            bottomSheetModalRef.current?.dismiss();
          }}
        />
      </CustomBottomSheet>

        <TouchableOpacity
          onPress={() => {
            router.push("/(tabs)/(home)/home");
          }}
          disabled={isDisabled}
          style={{
            marginHorizontal: 40,
            height: 48,
            backgroundColor: isDisabled
              ? buttonDisabledBackground
              : buttonBackground,
            borderRadius: 10,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontFamily: "IBMPlexSansBold",
              fontSize: 14,
              color: isDisabled ? buttonDisabledText : buttonText,
            }}
          >
            Continue
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAwareScrollView>
        </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  textInput: {
    fontSize: 14,
    fontFamily: "Sen",
    alignSelf: "center",
    paddingVertical: "auto",
    marginRight: 40,
    marginLeft: 40,
    width: Dimensions.get("window").width - 80,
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
    paddingRight: 16,
    paddingLeft: 16,
    height: 46,
    marginBottom: 24,
    borderRadius: 8,
    borderWidth: 0.5,
    marginHorizontal: 40,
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
