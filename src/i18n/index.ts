import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import * as Localization from "expo-localization";
import AsyncStorage from "@react-native-async-storage/async-storage";
import tr from "./tr.json";
import en from "./en.json";
import ar from "./ar.json";
import ch from "./ch.json";
import de from "./de.json";
import esp from "./esp.json";
import fr from "./fr.json";
import it from "./it.json";
import ja from "./ja.json";
import por from "./por.json";
import ru from "./ru.json";

const resources = {
  "tr-TR": { translation: tr },
  "en-US": { translation: en },
  "ar-SA": { translation: ar },
  "zh-CN": { translation: ch },
  "de-DE": { translation: de },
  "es-ES": { translation: esp },
  "fr-FR": { translation: fr },
  "it-IT": { translation: it },
  "ja-JP": { translation: ja },
  "pt-BR": { translation: por },
  "ru-RU": { translation: ru }
};

const initI18n = async () => {
  let savedLanguage = await AsyncStorage.getItem("language");

  if (!savedLanguage) {
    savedLanguage = Localization.getLocales()[0].languageTag;
    await AsyncStorage.setItem("language", savedLanguage);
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