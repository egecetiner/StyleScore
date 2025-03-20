import { View, Text, StyleSheet } from "react-native";
import { Poll, PollType } from "@/utils/types";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import GenericButton from "../GenericButton";
import { useTranslation } from "react-i18next";
import { BottomSheetTextInput, BottomSheetView } from "@gorhom/bottom-sheet";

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
  const textColor = useThemeColor("text");
  const inputBackground = useThemeColor("bottomSheetInputBackground");
  const borderColor = useThemeColor("borderColor");

  return (
    <BottomSheetView>
      <View style={styles.headerContainer}>
        <Text style={[styles.headerText, { color: textColor }]}>Yorumlar</Text>
      </View>
      {isVoted ? (
        <View>
          <BottomSheetTextInput
            placeholder={"Bir yorum yap"}
            onChangeText={setComment}
            value={comment}
            style={[
              styles.textInput,
              {
                color: textColor,
                backgroundColor: inputBackground,
                borderColor: borderColor,
                marginTop:
                  bottomSheetPollItem?.pollType === PollType.Competition
                    ? 5
                    : 20,
              },
            ]}
          />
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
  textInput: {
    marginBottom: 30,
    marginTop: 10,
    height: 46,
    borderRadius: 8,
    paddingLeft: 16,
    fontSize: 14,
    fontFamily: "Sen",
    borderWidth: 1,
    marginHorizontal: 24,
  },
});

export default CommentContent;
