import { useThemeColor } from "@/hooks/useThemeColor";
import { PollType } from "@/utils/types";
import { useLocalSearchParams, usePathname, useRouter } from "expo-router";
import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Platform,
  ScrollView,
  Alert,
} from "react-native";
import ImagesIcon from "@/assets/icons/images.svg";

import * as ImagePicker from "expo-image-picker";
import SmallMediaItem from "@/components/MediaContainer/SmallMediaItem";
import AddIcon from "@/assets/icons/circle-plus.svg";
import VoteButton from "@/components/VoteButton";
import { styles } from "./AddContent.styles";

export default function AddContentComponent() {
  const background = useThemeColor("background");
  const addMediaBackground = useThemeColor("addMediaBackground");
  const addMediaBorder = useThemeColor("addMediaBorder");
  const textColor = useThemeColor("text");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");
  const params = useLocalSearchParams();
  const router = useRouter();
  const [pollTitle, setPollTitle] = useState<string>("");
  const [media, setMedia] = useState<any[]>([]);
  const pathname = usePathname();
  
  const checkMediaConstraints = (result: any) => {
    const { type, duration, fileSize } = result.assets[0];

    if (type === "video") {
      if (duration! > 10000) {
        Alert.alert("Error", "The video cannot be longer than 10 seconds.");
        return false;
      }
      if (fileSize! > 20000000) {
        Alert.alert("Error", "The video file size cannot exceed 20 MB.");
        return false;
      }
    }

    if (type === "image" && fileSize! > 5000000) {
      Alert.alert("Error", "The photo file size cannot exceed 5 MB.");
      return false;
    }

    return true;
  };

  const pickMedia = async () => {
    const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!granted) {
      Alert.alert(
        "Error",
        "You've refused to allow this app to access your photos!"
      );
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

    // Handle Android file URI
    if (Platform.OS === "android" && uri.startsWith("file://")) {
      uri = uri.replace("file://", "content://");
    }

    if (media.some((item: any) => item.assetId === result.assets[0].assetId)) {
      Alert.alert("Error", "The media already exists.");
      return;
    }

    setMedia((prevMedia) => [...prevMedia, result.assets[0]]);
  };

  const removeMedia = (uri: string) => {
    setMedia((prevMedia) => prevMedia.filter((item) => item.uri !== uri));
  };

  const handlePress = () => {
    router.push({
      pathname: "/(tabs)/(createPoll)/preview",
      params: { type: params.type, title: pollTitle, media: JSON.stringify(media) },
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
          <Text style={[styles.pollTitle, { color: textColor }]}>Title</Text>
          <TextInput
            placeholder="Set a poll title..."
            maxLength={50}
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
        <Text style={[styles.mediaTitle, { color: textColor }]}>Media</Text>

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
                  isVisible={pathname === "/addContent"}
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
            <Text style={styles.uploadText}>Touch to upload</Text>
            <View style={{ marginTop: 8 }}>
              <Text style={styles.mediaText}>
                - Video cannot be longer than 10 seconds.
              </Text>
              <Text style={styles.mediaText}>
                - Video size cannot exceed 20 MB.
              </Text>
              <Text style={styles.mediaText}>
                - Photo size cannot exceed 5 MB.
              </Text>
            </View>
          </TouchableOpacity>
        )}
      </View>

      <VoteButton
        isVoted={false}
        handleVote={handlePress}
        containerStyle={styles.buttonContainer}
        textStyle={styles.buttonText}
        disabled={buttonDisabledCondition}
        text="Continue to Preview"
      />
    </ScrollView>
  );
}
