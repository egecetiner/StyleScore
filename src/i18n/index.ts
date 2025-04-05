import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import * as Localization from "expo-localization";
import AsyncStorage from "@react-native-async-storage/async-storage";
import tr from "./tr.json";
import en from "./en.json";

const resources = {
  "tr-TR": { translation: tr },
  "en-US": { translation: en },
};

const initI18n = async () => {
  let savedLanguage = await AsyncStorage.getItem("language");

  if (!savedLanguage) {
    if (Localization.getLocales()[0].languageTag === "tr-TR") {
      await AsyncStorage.setItem("language", "tr-TR");
      savedLanguage = "tr-TR";
    } else {
      await AsyncStorage.setItem("language", "en-US");
      savedLanguage = "en-US";
    }
  }

  i18n.use(initReactI18next).init({
    compatibilityJSON: "v4",
    resources,
    lng: savedLanguage,
    fallbackLng: "en-US",
    interpolation: {
      escapeValue: false,
    },
  });
};

initI18n();

export default i18n;
