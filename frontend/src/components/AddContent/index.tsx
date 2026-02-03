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
import { UploadError } from "@/api/client";
import { useValidateMedia } from "@/api/queries/usePollQueries";

// Convert file URI to base64
const uriToBase64 = async (uri: string, mimeType: string): Promise<string> => {
  const response = await fetch(uri);
  const blob = await response.blob();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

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
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const validateMediaMutation = useValidateMedia();

  const bottomSheetItems = useRef(
    BOTTOM_SHEET_ITEMS.map((item) => ({ ...item, label: t(item.label) }))
  ).current;

  const pickMedia = async () => {
    if (isLoading) return; // Prevent picking while loading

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
      quality: 1, // affects images only
      videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720, // Forces new file creation + compression
    });

    if (result.canceled) return;

    let uri = result.assets[0].uri;

    if (Platform.OS === "android" && uri.startsWith("file://")) {
      uri = uri.replace("file://", "content://");
    }

    const newAsset = result.assets[0];

    const isDuplicate = media.some((item: any) => {
      if (item.assetId && newAsset.assetId) {
        return item.assetId === newAsset.assetId;
      }
      if (item.fileName && newAsset.fileName) {
        return item.fileName === newAsset.fileName;
      }
      return item.uri === newAsset.uri;
    });

    if (isDuplicate) {
      showToast(t("mediaExistError"), { variant: "error" });
      return;
    }
    setMedia((prevMedia) => [...prevMedia, newAsset]);
  };

  const removeMedia = (uri: string) => {
    if (isLoading) return; // Prevent removing while loading
    setMedia((prevMedia) => prevMedia.filter((item) => item.uri !== uri));
  };

  const handleSnapPress = useCallback((type: string) => {
    Keyboard.dismiss();
    setBottomSheetType(type);
    bottomSheetModalRef.current?.present();
  }, []);

  const handlePress = async () => {
    setIsLoading(true);
    try {
      // Validate all media files first
      await Promise.all(
        media.map(async (mediaItem: any) => {
          // Determine mime type
          const mimeType = mediaItem.type === 'video' ? 'video/mp4' : 'image/jpeg';

          // Convert to base64
          const base64WithPrefix = await uriToBase64(mediaItem.uri, mimeType);

          // Validate using mutation (throws if invalid)
          await validateMediaMutation.mutateAsync(base64WithPrefix);
        })
      );

      router.navigate({
        pathname: routerPathnames.preview,
        params: {
          type: params.type,
          title: pollTitle,
          media: JSON.stringify(media), // Send local media objects
          goProfileAllowed: permissionMessage ? 'true' : 'false',
        },
      });
    } catch (error) {
      console.error("Error validating media:", error);

      // Map backend error codes to i18n keys
      // Map backend error codes to i18n keys
      const errorCodeToI18nKey: Record<string, string> = {
        'VIDEO_TOO_LONG': 'videoTimeLimitError',
        'VIDEO_TOO_LARGE': 'videoSizeLimitError',
        'IMAGE_TOO_LARGE': 'photoSizeLimitError',
        'INVALID_FORMAT': 'invalidFormatError',
        'UPLOAD_FAILED': 'uploadFailedError',
      };

      if (error instanceof UploadError && error.errorCode) {
        const i18nKey = errorCodeToI18nKey[error.errorCode];
        if (i18nKey) {
          // If key doesn't exist in translation, fallback to generic or english? 
          // Assuming keys exist or t() returns key.
          showToast(t(i18nKey), { variant: "error" });
          return;
        }
      }

      showToast(t("error"), { variant: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  const buttonDisabledCondition =
    media.length === 0 ||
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
                disabled={isLoading}
                style={[
                  styles.addMedia,
                  {
                    borderColor: addMediaBorder,
                    backgroundColor: addMediaBackground,
                    opacity: isLoading ? 0.5 : 1,
                  },
                ]}
              >
                <AddIcon />
              </TouchableOpacity>
            )}

            {media.map((item: any, index: number) => (
              <TouchableOpacity
                onPress={() => removeMedia(item.uri)}
                disabled={isLoading}
                key={index}
                style={[styles.mediaItemContainer, { opacity: isLoading ? 0.5 : 1 }]}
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
            disabled={isLoading}
            style={[
              styles.mediaContentEmpty,
              { backgroundColor: inputBackground, borderColor: borderColor, opacity: isLoading ? 0.5 : 1 },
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
        disabled={buttonDisabledCondition || isLoading}
        text={isLoading ? t("checking") : t("continueToPreview")}
      />
    </ScrollView>
  );
}
