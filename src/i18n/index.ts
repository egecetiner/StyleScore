import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import * as Localization from "expo-localization";
import AsyncStorage from "@react-native-async-storage/async-storage";
import tr from "./tr.json";
import en from "./en.json";

const resources = {
  "tr-TR": { translation: tr },
  "tr": { translation: tr },
  "en-US": { translation: en },
  "en": { translation: en },
};

let isI18nInitialized = false;
let i18nInitPromise: Promise<void> | null = null;

const initI18n = async () => {
  if (isI18nInitialized) {
    return;
  }

  if (i18nInitPromise) {
    return i18nInitPromise;
  }

  i18nInitPromise = (async () => {
    try {
      let savedLanguage = await AsyncStorage.getItem("language");
      if (!savedLanguage) {
        const deviceLanguage = Localization.getLocales()[0].languageCode;
        savedLanguage = deviceLanguage === "tr" ? "tr" : "en";
        await AsyncStorage.setItem("language", savedLanguage);
      }

      // eslint-disable-next-line import/no-named-as-default-member
      await i18next.use(initReactI18next).init({
        compatibilityJSON: "v4",
        resources,
        lng: savedLanguage,
        fallbackLng: "en-US",
        interpolation: {
          escapeValue: false,
        },
      });

      isI18nInitialized = true;
    } catch (error) {
      console.error("i18n initialization failed:", error);
      // Fallback to default language on error
      // eslint-disable-next-line import/no-named-as-default-member
      if (!i18next.isInitialized) {
        await i18next.use(initReactI18next).init({
          compatibilityJSON: "v4",
          resources,
          lng: "en",
          fallbackLng: "en",
          interpolation: {
            escapeValue: false,
          },
        });
      }
      isI18nInitialized = true;
    }
  })();

  return i18nInitPromise;
};

// Start initialization immediately
initI18n();

export { initI18n };
export default i18next;
