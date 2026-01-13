import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Platform,
  TouchableOpacity,
} from "react-native";
import { BottomSheetSettingsType, CommentItem, Poll } from "@/utils/types";
import { useCallback, useRef, useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import GenericButton from "../../GenericButton";
import { useTranslation } from "react-i18next";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetTextInput,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { AntDesign, Entypo } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { genderIcons } from "@/utils/constants/basicConstants";
import SettingsContent from "./SettingsContent";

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
  const [commentSettings, setCommentSettings] = useState(undefined);
  const textColor = useThemeColor("text");
  const inputBackground = useThemeColor("bottomSheetInputBackground");
  const borderColor = useThemeColor("borderColor");
  const buttonBackground = useThemeColor("buttonInsideInput");
  const starSelected = useThemeColor("starSelected");
  const lightText = useThemeColor("buttonDisabledText");
  const bottomSheetBackground = useThemeColor("bottomSheetBackground");
  const commentRef = useRef<BottomSheetModal>(null);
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
    const IconComponent =
      genderIcons[item.commentorGender as keyof typeof genderIcons];
    return (
      <TouchableOpacity
        onLongPress={() => {
          if (Platform.OS === "ios") {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          setCommentSettings(item);
          commentRef.current?.present();
        }}
        style={{
          marginBottom: 4,
          marginTop: 8,
          marginLeft: 16,
          flexDirection: "row",
          minHeight: 30,
          display: "flex",
          alignItems: "center",
        }}
      >
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            {IconComponent && <IconComponent width={14} height={14} />}
            <Text style={[styles.commentor, { color: textColor }]}>
              {item.commentorUsername}
            </Text>
          </View>

          <Text style={[styles.commentText, { color: textColor }]}>
            {item.comment}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={1}
          onPress={() => toggleComment(item.id)}
          style={{
            width: 46,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {likedComments.includes(item.id) ? (
            <Entypo name="star" size={18} color={starSelected} />
          ) : (
            <Entypo name="star-outlined" size={18} color={textColor} />
          )}
          <Text style={[styles.lightText, { color: lightText }]}>
            {likedComments.includes(item.id)
              ? item.likeCount + 1
              : item.likeCount}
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
          <FlatList
            data={bottomSheetPollItem?.comments}
            renderItem={commentsRenderItem}
            keyExtractor={(item) => item.id.toString()}
            disableScrollViewPanResponder={true}
            style={{ height: 300, maxHeight: 300 }}
            ListEmptyComponent={
              <View style={{ height: 300, justifyContent: "center" }}>
                <Text
                  style={{
                    textAlign: "center",
                    fontFamily: "SenBold",
                    fontSize: 20,
                    color: textColor,
                  }}
                >
                  Henüz yorum yok
                </Text>
                <Text
                  style={{
                    textAlign: "center",
                    fontFamily: "Sen",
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
              { backgroundColor: inputBackground, borderColor: borderColor },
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
    fontFamily: "SenBold",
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
    fontFamily: "Sen",
    fontSize: 16,
    marginHorizontal: 24,
    marginBottom: 10,
    lineHeight: 25,
  },
  commentText: {
    fontFamily: "Sen",
    fontSize: 14,
  },
  commentor: {
    marginLeft: 6,
    fontFamily: "SenBold",
    fontSize: 14,
  },
  textInput: {
    paddingRight: 16,
    fontSize: 14,
    fontFamily: "Sen",
    flex: 1,
    alignSelf: "center",
    paddingVertical: "auto",
  },
  textInputContainer: {
    flexDirection: "row",
    marginBottom: 20,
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
    fontFamily: "IBMPlexSansBold",
    fontSize: 12,
    textAlign: "center",
  },
});

export default CommentContent;
