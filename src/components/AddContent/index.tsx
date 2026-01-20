import { useThemeColor } from "@/hooks/useThemeColor";
import { PollType } from "@/utils/types";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Platform,
  ScrollView,
  Keyboard,
} from "react-native";
import ImagesIcon from "@/assets/icons/images.svg";
import * as ImagePicker from "expo-image-picker";
import SmallMediaItem from "@/components/MediaContainer/SmallMediaItem";
import AddIcon from "@/assets/icons/circle-plus.svg";
import { styles } from "./AddContent.styles";
import { useTranslation } from "react-i18next";
import GenericButton from "@/components/GenericButton";
import CustomBottomSheet from "../CustomBottomSheet";
import { SelectableList } from "../SelectableList";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import ArrowDown from "@/assets/icons/arrow-down.svg";
import { routerPathnames } from "@/utils/constants/routes";
import { useToast } from "@/context/ToastContext";

const BOTTOM_SHEET_ITEMS = [
  { label: "yes", value: true },
  { label: "no", value: false },
];

export default function AddContentComponent() {
  const background = useThemeColor("background");
  const addMediaBackground = useThemeColor("addMediaBackground");
  const addMediaBorder = useThemeColor("addMediaBorder");
  const textColor = useThemeColor("text");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");
  const params = useLocalSearchParams();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const [pollTitle, setPollTitle] = useState<string>("");
  const [media, setMedia] = useState<any[]>([]);
  const [bottomSheetType, setBottomSheetType] = useState<string>("");
  const [permissionComment, setPermissionComment] = useState<boolean>(true);
  const [permissionMessage, setPermissionMessage] = useState<boolean>(true);

  const bottomSheetItems = useRef(
    BOTTOM_SHEET_ITEMS.map((item) => ({ ...item, label: t(item.label) }))
  ).current;

  const checkMediaConstraints = (result: any) => {
    const { type, duration, fileSize } = result.assets[0];

    if (type === "video") {
      if (duration! > 10000) {
        showToast(t("videoTimeLimitError"), { variant: "error" });
        return false;
      }
      if (fileSize! > 30000000) {
        showToast(t("videoSizeLimitError"), { variant: "error" });
        return false;
      }
    }

    if (type === "image" && fileSize! > 10000000) {
      showToast(t("photoSizeLimitError"), { variant: "error" });
      return false;
    }

    return true;
  };

  const pickMedia = async () => {
    Keyboard.dismiss();
    const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!granted) {
      showToast(t("galleryAccessError"), { variant: "error" });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (result.canceled) return;

    if (!checkMediaConstraints(result)) return;

    let uri = result.assets[0].uri;

    if (Platform.OS === "android" && uri.startsWith("file://")) {
      uri = uri.replace("file://", "content://");
    }

    if (media.some((item: any) => item.fileName === result.assets[0].fileName)) {
      showToast(t("mediaExistError"), { variant: "error" });
      return;
    }
    setMedia((prevMedia) => [...prevMedia, result.assets[0]]);
  };

  const removeMedia = (uri: string) => {
    setMedia((prevMedia) => prevMedia.filter((item) => item.uri !== uri));
  };
  const handleSnapPress = useCallback((type: string) => {
    Keyboard.dismiss();
    setBottomSheetType(type);
    bottomSheetModalRef.current?.present();
  }, []);

  const handlePress = () => {
    router.navigate({
      pathname: routerPathnames.preview,
      params: {
        type: params.type,
        title: pollTitle,
        media: JSON.stringify(media),
      },
    });
  };

  const buttonDisabledCondition =
    media.length === 0 ||
    (params.type !== PollType.Competition && pollTitle === "") ||
    (params.type === PollType.BestPiece && media.length < 2);

  const handleToggleSelection = useCallback((item: any) => {
    if (bottomSheetType === "message") {
      setPermissionMessage(item.value);
    } else {
      setPermissionComment(item.value);
    }
    bottomSheetModalRef.current?.dismiss();
  }, [bottomSheetType]);

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={[styles.container, { backgroundColor: background }]}
    >
      {params.type !== PollType.Competition && (
        <View style={styles.pollTitleContainer}>
          <Text style={[styles.label, { color: textColor }]}>{t("title")}</Text>
          <TextInput
            placeholder={t("setPollTitle")}
            maxLength={100}
            onChangeText={setPollTitle}
            value={pollTitle}
            style={[
              styles.textInput,
              {
                color: textColor,
                backgroundColor: inputBackground,
                borderColor: borderColor,
              },
            ]}
          />
        </View>
      )}
      <View style={styles.mediaContainer}>
        <Text style={[styles.label, { color: textColor }]}>{t("media")}</Text>

        {media.length > 0 ? (
          <ScrollView
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.mediaContentContainer}
            horizontal
            style={[
              styles.mediaContent,
              { backgroundColor: inputBackground, borderColor: borderColor },
            ]}
          >
            {params.type !== PollType.Competition && media.length < 4 && (
              <TouchableOpacity
                onPress={pickMedia}
                style={[
                  styles.addMedia,
                  {
                    borderColor: addMediaBorder,
                    backgroundColor: addMediaBackground,
                  },
                ]}
              >
                <AddIcon />
              </TouchableOpacity>
            )}

            {media.map((item: any, index: number) => (
              <TouchableOpacity
                onPress={() => removeMedia(item.uri)}
                key={index}
                style={styles.mediaItemContainer}
              >
                <View style={styles.removeContainer}>
                  <Text style={styles.removeText}>-</Text>
                </View>
                <SmallMediaItem
                  media={item}
                  size={110}
                />
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          <TouchableOpacity
            onPress={pickMedia}
            style={[
              styles.mediaContentEmpty,
              { backgroundColor: inputBackground, borderColor: borderColor },
            ]}
          >
            <ImagesIcon />
            <Text style={styles.uploadText}>{t("touchUpload")}</Text>
          </TouchableOpacity>
        )}
      </View>
      <Text
        style={[
          styles.label,
          { color: textColor, marginTop: 16, marginBottom: 10 },
        ]}
      >
        {t("canSeeProfile")}
      </Text>

      <TouchableOpacity
        style={[
          styles.menuText,
          {
            backgroundColor: inputBackground,
            borderColor: borderColor,
            marginBottom: 0,
          },
        ]}
        onPress={() => handleSnapPress("message")}
      >
        <Text style={[styles.menuTextLabel, { color: textColor }]}>
          {permissionMessage ? t("yes") : t("no")}
        </Text>

        <ArrowDown color={textColor} />
      </TouchableOpacity>
      {params.type !== PollType.Competition && (
        <>
          <Text
            style={[
              styles.label,
              { color: textColor, marginTop: 16, marginBottom: 10 },
            ]}
          >
            {t("canComment")}
          </Text>
          <TouchableOpacity
            style={[
              styles.menuText,
              { backgroundColor: inputBackground, borderColor: borderColor },
            ]}
            onPress={() => handleSnapPress("comment")}
          >
            <Text style={[styles.menuTextLabel, { color: textColor }]}>
              {permissionComment ? t("yes") : t("no")}
            </Text>

            <ArrowDown color={textColor} />
          </TouchableOpacity>
        </>
      )}
      <CustomBottomSheet
        onDismiss={() => {
          setBottomSheetType("");
        }}
        ref={bottomSheetModalRef}
        containerStyle={styles.contentContainer}
      >
        <SelectableList
          containerStyle={styles.selectableListContainer}
          items={bottomSheetItems}
          toggleSelection={handleToggleSelection}
        />
      </CustomBottomSheet>

      <GenericButton
        handlePress={handlePress}
        disabled={buttonDisabledCondition}
        text={t("continueToPreview")}
      />
    </ScrollView>
  );
}
