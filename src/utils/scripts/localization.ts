export const languages = [
  { label: "🇬🇧    English", value: "en-US" },
  { label: "🇹🇷    Türkçe", value: "tr-TR" },
  // { label: "🇸🇦    العربية", value: "ar-SA" },
  // { label: "🇯🇵    中文", value: "ja-JP" },
  // { label: "🇩🇪    Deutsch", value: "de-DE" },
  // { label: "🇪🇸    Español", value: "es-ES" },
  // { label: "🇫🇷    Français", value: "fr-FR" },
  // { label: "🇮🇹    Italiano", value: "it-IT" },
  // { label: "🇵🇹    Português", value: "pt-BR" },
  // { label: "🇨🇳    日本語", value: "zh-CN" },
  // { label: "🇷🇺    Русский", value: "ru-RU" },
];

export const langKeyToLangLabel = (langkey: string) => {
  switch (langkey) {
    case "tr":
      return "🇹🇷    Türkçe";
    case "en":
      return "🇬🇧    English";
    // case "ar":
    //   return "🇸🇦    العربية";
    // case "zh":
    //   return "🇨🇳    日本語";
    // case "de":
    //   return "🇩🇪    Deutsch";
    // case "es":
    //   return "🇪🇸    Español";
    // case "fr":
    //   return "🇫🇷    Français";
    // case "it":
    //   return "🇮🇹    Italiano";
    // case "ja":
    //   return "🇯🇵    中文";
    // case "pt":
    //   return "🇵🇹    Português";
    // case "ru":
    //   return "🇷🇺    Русский";
    default:
      return "🇬🇧    English";
  }
};
