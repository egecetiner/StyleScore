import { useThemeColor } from "@/hooks/useThemeColor";
import { PollType } from "@/utils/types";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Keyboard,
} from "react-native";
import ImagesIcon from "@/assets/icons/images.svg";
import ImageCropPicker from 'react-native-image-crop-picker';
import { showEditor, isValidFile } from 'react-native-video-trim';
import VideoTrim from 'react-native-video-trim';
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
import * as FileSystem from "expo-file-system/legacy";

// Convert file URI to base64
const uriToBase64 = async (uri: string, mimeType: string): Promise<string> => {
  try {
    // Read file as base64 using expo-file-system
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    // Return with data URI prefix
    return `data:${mimeType};base64,${base64}`;
  } catch (error) {
    console.error('Error reading file:', uri, error);
    throw error;
  }
};

const BOTTOM_SHEET_ITEMS = [
  { label: "yes", value: true },
  { label: "no", value: false },
];

const MEDIA_TYPE_ITEMS = [
  { label: "photo", value: "photo" },
  { label: "video", value: "video" },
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
  const isSheetOpenRef = useRef(false);
  const pendingOpenRef = useRef<string | null>(null);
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

  const mediaTypeItems = useRef(
    MEDIA_TYPE_ITEMS.map((item) => ({ ...item, label: t(item.label) }))
  ).current;

  // Keep track of current media for event listener
  const mediaRef = useRef(media);
  useEffect(() => {
    mediaRef.current = media;
  }, [media]);

  // Store event listeners
  const listenersRef = useRef<{ [key: string]: any }>({});

  // Listen for video trim completion events (New Architecture)
  useEffect(() => {
    // Set up event listeners for new architecture
    listenersRef.current.onFinishTrimming = VideoTrim.onFinishTrimming(
      ({ outputPath, duration }: { outputPath: string; duration: number }) => {
        console.log('Video trimmed successfully:', outputPath);
        const newAsset = {
          uri: outputPath,
          type: 'video' as const,
          fileName: outputPath.split('/').pop(),
          width: undefined,
          height: undefined,
          duration: duration || undefined,
        };

        // Check for duplicates using ref
        const isDuplicate = mediaRef.current.some((mediaItem: any) => {
          if (mediaItem.fileName && newAsset.fileName) {
            return mediaItem.fileName === newAsset.fileName;
          }
          return mediaItem.uri === newAsset.uri;
        });

        if (isDuplicate) {
          showToast(t("mediaExistError"), { variant: "error" });
          return;
        }

        setMedia((prevMedia) => [newAsset, ...prevMedia]);

        // Note: cleanFiles() should be called after poll creation, not here
        // Otherwise the video file will be deleted before it can be displayed/uploaded
      }
    );

    listenersRef.current.onCancelTrimming = VideoTrim.onCancelTrimming(() => {
      console.log('Video trim cancelled');
    });

    listenersRef.current.onError = VideoTrim.onError(({ message, errorCode }: { message: string; errorCode: string }) => {
      console.error('Video trim error:', message, errorCode);
      showToast(t("error"), { variant: "error" });
    });

    return () => {
      // Cleanup listeners
      Object.values(listenersRef.current).forEach((listener: any) =>
        listener?.remove()
      );
    };
  }, [showToast, t]);

  const pickMedia = async () => {
    if (isLoading) return;
    Keyboard.dismiss();

    try {
      // Use react-native-image-crop-picker with any mediaType (photo or video)
      // Note: cropping is disabled here to show videos - photos will be cropped separately
      const result = await ImageCropPicker.openPicker({
        mediaType: 'any',
        compressImageQuality: 1, // No image compression
        compressVideoPreset: 'Passthrough', // No video compression - keep original quality
      });

      const isVideo = result.mime?.startsWith('video');

      if (isVideo) {
        // Check if video is valid for trimming
        const valid = await isValidFile(result.path);
        if (!valid) {
          showToast(t("invalidFormatError"), { variant: "error" });
          return;
        }

        // Open video trim editor
        showEditor(result.path, {
          maxDuration: 15,
          cancelButtonText: t('cancel'),
          saveButtonText: t('select'),
          headerText: t('trimmingVideo'),
          trimmingText: t('trimmingText'),
          enableCancelDialog: false,
          enableSaveDialog: false,
          enableCancelTrimming: false
        });
      } else {
        // Photo selected - open cropper for 4:5 aspect ratio
        const croppedImage = await ImageCropPicker.openCropper({
          mediaType: 'photo',
          path: result.path,
          width: 1080,
          height: 1350, // 4:5 aspect ratio
          cropperChooseText: t('select'),
          cropperCancelText: t('cancel'),
          compressImageQuality: 1, // No compression - full quality
        });

        const newAsset = {
          uri: croppedImage.path,
          type: 'image' as const,
          fileName: croppedImage.filename || croppedImage.path.split('/').pop(),
          width: croppedImage.width,
          height: croppedImage.height,
          mimeType: croppedImage.mime || 'image/jpeg',
        };

        const isDuplicate = media.some((mediaItem: any) => {
          if (mediaItem.fileName && newAsset.fileName) {
            return mediaItem.fileName === newAsset.fileName;
          }
          return mediaItem.uri === newAsset.uri;
        });

        if (isDuplicate) {
          showToast(t("mediaExistError"), { variant: "error" });
          return;
        }

        setMedia((prevMedia) => [newAsset, ...prevMedia]);
      }
    } catch (error: any) {
      if (error?.code === 'E_PICKER_CANCELLED' || error?.message?.includes('cancelled')) return;
      console.error('Media picker error:', error);
      showToast(t("galleryAccessError"), { variant: "error" });
    }
  };

  const removeMedia = (uri: string) => {
    if (isLoading) return; // Prevent removing while loading
    setMedia((prevMedia) => prevMedia.filter((item) => item.uri !== uri));
  };

  // Open bottom sheet with proper state tracking
  const openSheet = useCallback((type: string) => {
    if (isSheetOpenRef.current) {
      pendingOpenRef.current = type;
      bottomSheetModalRef.current?.dismiss();
      return;
    }

    isSheetOpenRef.current = true;
    setBottomSheetType(type);
    bottomSheetModalRef.current?.present();
  }, []);

  // Handle bottom sheet dismiss
  const onSheetDismiss = useCallback(() => {
    if (pendingOpenRef.current) {
      const nextType = pendingOpenRef.current;
      pendingOpenRef.current = null;

      setBottomSheetType(nextType);
      bottomSheetModalRef.current?.present();
      return;
    }

    isSheetOpenRef.current = false;
    setBottomSheetType("");
  }, []);

  const handleSnapPress = useCallback((type: string) => {
    Keyboard.dismiss();
    openSheet(type);
  }, [openSheet]);

  // Get current items based on bottomSheetType
  const getCurrentBottomSheetItems = () => {
    if (bottomSheetType === "mediaType") {
      return mediaTypeItems;
    }
    return bottomSheetItems; // comment or message
  };

  // Handle selection based on bottomSheetType
  const handleToggleSelection = useCallback((item: any) => {
    if (bottomSheetType === "comment") {
      setPermissionComment(item.value);
      bottomSheetModalRef.current?.dismiss();
    } else if (bottomSheetType === "message") {
      setPermissionMessage(item.value);
      bottomSheetModalRef.current?.dismiss();
    }
  }, [bottomSheetType]);

  const handlePress = async () => {
    setIsLoading(true);
    try {
      // Validate all media files first
      await Promise.all(
        media.map(async (mediaItem: any) => {
          // Use mimeType from asset if available, otherwise determine from type
          const mimeType = mediaItem.mimeType || (mediaItem.type === 'video' ? 'video/mp4' : 'image/jpeg');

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
                  width={110}
                  height={138}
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
        onDismiss={onSheetDismiss}
        ref={bottomSheetModalRef}
        containerStyle={styles.contentContainer}
      >
        <SelectableList
          containerStyle={styles.selectableListContainer}
          items={getCurrentBottomSheetItems()}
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
