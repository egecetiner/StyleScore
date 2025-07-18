import { useThemeColor } from "@/hooks/useThemeColor";
import { PollType } from "@/utils/types";
import { useLocalSearchParams, usePathname, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Platform,
  ScrollView,
  Alert,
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
import { hookPathnames, routerPathnames } from "@/utils/constants/routes";

export default function AddContentComponent() {
  const background = useThemeColor("background");
  const addMediaBackground = useThemeColor("addMediaBackground");
  const addMediaBorder = useThemeColor("addMediaBorder");
  const textColor = useThemeColor("text");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");
  const params = useLocalSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useTranslation();
  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const [pollTitle, setPollTitle] = useState<string>("");
  const [media, setMedia] = useState<any[]>([]);
  const [bottomSheetType, setBottomSheetType] = useState<string>("");
  const [permissionComment, setPermissionComment] = useState<boolean>(true);
  const [permissionMessage, setPermissionMessage] = useState<boolean>(true);

  const bottomSheetItems = [
    { label: "Yes", value: true },
    { label: "No", value: false },
  ];

  const checkMediaConstraints = (result: any) => {
    const { type, duration, fileSize } = result.assets[0];

    if (type === "video") {
      if (duration! > 10000) {
        Alert.alert(t("error"), t("videoTimeLimitError"));
        return false;
      }
      if (fileSize! > 30000000) {
        Alert.alert(t("error"), t("videoSizeLimitError"));
        return false;
      }
    }

    if (type === "image" && fileSize! > 10000000) {
      Alert.alert(t("error"), t("photoSizeLimitError"));
      return false;
    }

    return true;
  };

  const pickMedia = async () => {
    Keyboard.dismiss();
    const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!granted) {
      Alert.alert(t("error"), t("galleryAccessError"));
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

    if (media.some((item: any) => item.assetId === result.assets[0].assetId)) {
      Alert.alert(t("error"), t("mediaExistError"));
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
    router.push({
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
                style={{ marginLeft: 16, height: 110 }}
              >
                <View style={styles.removeContainer}>
                  <Text style={styles.removeText}>-</Text>
                </View>
                <SmallMediaItem
                  media={{ uri: item.uri, type: item.type }}
                  isVisible={pathname === hookPathnames.addContent}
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
            <View style={{ marginTop: 8 }}>
              <Text style={styles.mediaText}>{t("videoTimeLimit")}</Text>
              <Text style={styles.mediaText}>{t("videoSizeLimit")}</Text>
              <Text style={styles.mediaText}>{t("photoSizeLimit")}</Text>
            </View>
          </TouchableOpacity>
        )}
      </View>
      <Text
        style={[
          styles.label,
          { color: textColor, marginTop: 16, marginBottom: 10 },
        ]}
      >
        {"Kullanıcılar sana mesaj gönderebilisin mi?"}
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
          {permissionMessage ? "Yes" : "No"}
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
            {"Kullanıcılar yorum yapabilsin mi?"}
          </Text>
          <TouchableOpacity
            style={[
              styles.menuText,
              { backgroundColor: inputBackground, borderColor: borderColor },
            ]}
            onPress={() => handleSnapPress("comment")}
          >
            <Text style={[styles.menuTextLabel, { color: textColor }]}>
              {permissionComment ? "Yes" : "No"}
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
          containerStyle={{ justifyContent: "center" }}
          items={bottomSheetItems}
          toggleSelection={(item: any) => {
            if (bottomSheetType === "message") {
              setPermissionMessage(item.value);
            } else {
              setPermissionComment(item.value);
            }
            bottomSheetModalRef.current?.dismiss();
          }}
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
