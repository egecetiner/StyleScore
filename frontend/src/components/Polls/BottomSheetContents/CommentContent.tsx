import {
  View,
  Text,
  StyleSheet,
  Platform,
  TouchableOpacity,
  Image,
  Keyboard,
} from "react-native";
import { BottomSheetSettingsType, CommentItem, Poll } from "@/utils/types";
import { useCallback, useEffect, useRef, useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import GenericButton from "../../GenericButton";
import { useTranslation } from "react-i18next";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetTextInput,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { FlashList } from "@shopify/flash-list";
import { AntDesign, Entypo } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import SettingsContent from "./SettingsContent";
import { formatRank } from "@/utils/scripts/basicScripts";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const CommentContent = ({
  bottomSheetPollItem,
  handleDismiss,
  isVoted,
}: {
  bottomSheetPollItem: Poll | undefined;
  handleDismiss: any;
  isVoted: boolean;
}) => {
  const { t } = useTranslation();
  const [comment, setComment] = useState<string>("");
  const [likedComments, setLikedComments] = useState([8, 7, 6]);
  const [commentSettings, setCommentSettings] = useState<CommentItem | undefined>(undefined);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const textColor = useThemeColor("text");
  const inputBackground = useThemeColor("bottomSheetInputBackground");
  const borderColor = useThemeColor("borderColor");
  const buttonBackground = useThemeColor("buttonInsideInput");
  const starSelected = useThemeColor("starSelected");
  const lightText = useThemeColor("buttonDisabledText");
  const bottomSheetBackground = useThemeColor("bottomSheetBackground");
  const commentRef = useRef<BottomSheetModal>(null);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    const keyboardWillShow = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      () => setIsKeyboardVisible(true)
    );
    const keyboardWillHide = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => setIsKeyboardVisible(false)
    );

    return () => {
      keyboardWillShow.remove();
      keyboardWillHide.remove();
    };
  }, []);
  const toggleComment = (id: number) => {
    if (Platform.OS === "ios") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setLikedComments((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };
  const renderBackdrop = useCallback(
    (props: any) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    []
  );

  const handleDismissReport = () => {
    setCommentSettings(undefined);
    commentRef.current?.dismiss();
  };

  const commentsRenderItem = ({ item }: { item: CommentItem }) => {
    // Get initials from username for fallback avatar
    const getInitials = (username: string) => {
      return username.charAt(0).toUpperCase();
    };

    const goToProfile = async () => {
      router.navigate({
        pathname: routerPathnames.otherProfile,
        params: { id: item.commentorId },
      });
      handleDismiss()
    };

    return (
      <TouchableOpacity
        activeOpacity={1}
        onLongPress={() => {
          if (Platform.OS === "ios") {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          setCommentSettings(item);
          commentRef.current?.present();
        }}
        style={[styles.commentItem, { backgroundColor: inputBackground }]}
      >
        {/* Profile Photo */}
        <TouchableOpacity onPress={goToProfile}>
          <View style={[styles.avatarContainer, { borderColor }]}>
            {item.commentorAvatar ? (
              <Image
                source={item.commentorAvatar}
                style={{ width: "100%", height: "100%", borderRadius: 16 }}
              />
            ) : (
              <Text style={[styles.avatarText, { color: textColor }]}>
                {getInitials(item.commentorUsername)}
              </Text>
            )}
          </View>
        </TouchableOpacity>

        {/* Comment Content */}
        <View style={styles.commentContent}>
          <View style={styles.commentHeader}>
            <TouchableOpacity onPress={goToProfile}>
              <Text style={[styles.commentor, { color: textColor }]}>
                {item.commentorUsername}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.commentText, { color: textColor }]}>
            {item.comment}
          </Text>
        </View>

        {/* Like Button */}
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => toggleComment(item.id)}
          style={styles.likeButton}
        >
          {likedComments.includes(item.id) ? (
            <Entypo name="star" size={16} color={starSelected} />
          ) : (
            <Entypo name="star-outlined" size={16} color={textColor} />
          )}
          <Text style={[styles.lightText, { color: lightText }]}>
            {likedComments.includes(item.id)
              ? formatRank(item.likeCount + 1)
              : formatRank(item.likeCount)}
          </Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <BottomSheetView>
      <View style={[styles.headerContainer, { borderColor }]}>
        <Text style={[styles.headerText, { color: textColor }]}>Yorumlar</Text>
      </View>
      {isVoted ? (
        <View>
          <FlashList
            data={bottomSheetPollItem?.comments}
            renderItem={commentsRenderItem}
            keyExtractor={(item) => item.id.toString()}
            disableScrollViewPanResponder={true} // Check compatibility
            style={{ height: 300, minHeight: 300 }}
            // @ts-ignore
            estimatedItemSize={100}
            ListEmptyComponent={
              <View style={{ height: 300, justifyContent: "center" }}>
                <Text
                  style={{
                    textAlign: "center",
                    fontFamily: "sen-bold",
                    fontSize: 20,
                    color: textColor,
                  }}
                >
                  Henüz yorum yok
                </Text>
                <Text
                  style={{
                    textAlign: "center",
                    fontFamily: "sen-regular",
                    fontSize: 14,
                    color: textColor,
                    marginTop: 10,
                  }}
                >
                  Konuşmayı başlat.
                </Text>
              </View>
            }
          />

          <View
            style={[
              styles.textInputContainer,
              {
                backgroundColor: inputBackground,
                borderColor: borderColor,
                marginBottom: isKeyboardVisible ? 10 : Platform.OS === 'android' && insets.bottom >= 30 ? 10 : 30,
              },
            ]}
          >
            <BottomSheetTextInput
              multiline
              placeholder={"Bir yorum yap"}
              onChangeText={setComment}
              value={comment}
              style={[
                styles.textInput,
                {
                  color: textColor,
                  backgroundColor: inputBackground,
                  borderColor: borderColor,
                },
              ]}
            />

            {comment.trim() !== "" && (
              <View
                style={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  borderRadius: 10,
                  backgroundColor: buttonBackground,
                  paddingLeft: 8,
                  paddingRight: 8,
                  height: 30,
                }}
              >
                <AntDesign name="arrow-up" size={18} color={textColor} />
              </View>
            )}
          </View>
        </View>
      ) : (
        <View style={{ display: "flex", justifyContent: "center" }}>
          <Text style={[styles.infoText, { color: textColor }]}>
            To see the comments, please cast your vote.
          </Text>
          <GenericButton
            containerStyle={styles.buttonContainer}
            handlePress={handleDismiss}
            text={t("okay")}
          />
        </View>
      )}

      <BottomSheetModal
        ref={commentRef}
        backdropComponent={renderBackdrop}
        index={0}
        enableDynamicSizing={true}
        backgroundStyle={{ backgroundColor: bottomSheetBackground }}
        enableContentPanningGesture={false}
        enablePanDownToClose={true}
        enableOverDrag={true} // Üst üste açılmayı sağlar
        stackBehavior="push"
      >
        <BottomSheetView style={{ flex: 1 }}>
          {
            <SettingsContent
              handleDismiss={handleDismissReport}
              commentItem={commentSettings}
              type={BottomSheetSettingsType.Comment}
            />
          }
        </BottomSheetView>
      </BottomSheetModal>
    </BottomSheetView>
  );
};

const styles = StyleSheet.create({
  headerText: {
    textAlign: "center",
    fontFamily: "sen-bold",
    fontSize: 20,
  },
  headerContainer: {
    marginTop: 10,
    paddingHorizontal: 24,
    paddingBottom: 15,
    borderBottomWidth: 1,
  },
  infoText: {
    marginTop: 30,
    textAlign: "center",
    fontFamily: "sen-regular",
    fontSize: 16,
    marginHorizontal: 24,
    marginBottom: 10,
    lineHeight: 25,
  },
  commentItem: {
    marginHorizontal: 12,
    marginVertical: 6,
    paddingLeft: 12,
    paddingVertical: 10,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#4A90E2",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    borderWidth: 1.5,
  },
  avatarText: {
    fontFamily: "sen-bold",
    fontSize: 14,
    color: "#FFFFFF",
  },
  commentContent: {
    flex: 1,
    marginTop: 2,
  },
  commentHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  commentText: {
    fontFamily: "sen-regular",
    fontSize: 14,
    lineHeight: 20,
  },
  commentor: {
    fontFamily: "sen-bold",
    fontSize: 14,
  },
  likeButton: {
    width: 40,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 4
  },
  textInput: {
    paddingRight: 16,
    fontSize: 14,
    fontFamily: "sen-regular",
    flex: 1,
    alignSelf: "center",
    paddingVertical: "auto",
  },
  textInputContainer: {
    flexDirection: "row",
    marginTop: 10,
    marginHorizontal: 16,
    borderWidth: 1,
    borderRadius: 8,
    display: "flex",
    alignItems: "flex-end",
    paddingRight: 8,
    paddingLeft: 16,
    paddingBottom: 8,
    paddingTop: 8,
    maxHeight: 100,
    minHeight: 48,
  },
  buttonContainer: {
    marginHorizontal: 24,
    height: 48,
    borderRadius: 10,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 20,
  },
  lightText: {
    fontFamily: "ibmplexsans-bold",
    fontSize: 12,
    textAlign: "center",
    marginTop: 2,
  },
});

export default CommentContent;
