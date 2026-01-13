import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { MediaItemType, Poll, PollType } from "@/utils/types";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import MessageSent from "@/assets/icons/message-sent.svg";
import { useTranslation } from "react-i18next";
import { BottomSheetTextInput, BottomSheetView } from "@gorhom/bottom-sheet";
import SmallMediaItem from "@/components/MediaContainer/SmallMediaItem";
import GenericButton from "@/components/GenericButton";

enum MessageStep {
  Main,
  Done,
}

const MessageContent = ({
  bottomSheetPollItem,
  handleDismiss,
  isVoted,
}: {
  bottomSheetPollItem: Poll | undefined;
  handleDismiss: any;
  isVoted: boolean;
}) => {
  const { t } = useTranslation();
  const [step, setStep] = useState(MessageStep.Main);
  const [receiverId, setReceiverId] = useState(
    bottomSheetPollItem?.creatorId ?? undefined
  );
  const competitionBorderColor = useThemeColor("competitionBorderColor");
  const [message, setMessage] = useState<string>("");
  const textColor = useThemeColor("text");
  const progressBar = useThemeColor("progressBar");
  const progressBarBackground = useThemeColor("progressBarBackground");
  const inputBackground = useThemeColor("bottomSheetInputBackground");
  const borderColor = useThemeColor("borderColor");
  return (
    <BottomSheetView>
      {step !== MessageStep.Done && (
      <View style={[styles.headerContainer, { borderColor }]}>
          <Text style={[styles.headerText, { color: textColor }]}>
            Mesaj Gönder
          </Text>
        </View>
      )}
      {isVoted ? (
        <View>
          {step === MessageStep.Main && (
            <>
              {/* <View
                style={[
                  {
                    marginHorizontal: 12,
                    marginVertical: 2,
                    backgroundColor: progressBarBackground,
                  },
                  styles.container,
                ]}
              >
                <View style={styles.openProgressBarContent}>
                  <Text
                    style={[styles.openProgressBarText, { color: textColor }]}
                  >
                    {t("messageConstraint")}
                  </Text>
                  <Text
                    style={[styles.openProgressBarCount, { color: textColor }]}
                  >
                    4/10
                  </Text>
                  <View
                    style={[
                      styles.openProgressBarOutside,
                      { backgroundColor: progressBar },
                    ]}
                  >
                    <View
                      style={[
                        styles.openProgressBarInside,
                        { width: `${60}%`, backgroundColor: textColor },
                      ]}
                    ></View>
                  </View>
                  <Text
                    style={[styles.openProgressBarCount, { color: textColor, marginTop: 8 }]}
                  >
                    1/3
                  </Text>
                  <View
                    style={[
                      styles.openProgressBarOutside,
                      { backgroundColor: progressBar },
                    ]}
                  >
                    <View
                      style={[
                        styles.openProgressBarInside,
                        { width: `${33}%`, backgroundColor: textColor },
                      ]}
                    ></View>
                  </View>
                </View>
              </View> */}

              {bottomSheetPollItem?.pollType === PollType.Competition ? (
                <>
                  <Text
                    style={{
                      color: textColor,
                      fontFamily: "SenBold",
                      marginHorizontal: 24,
                      fontSize: 16,
                      marginBottom: 6,
                    }}
                  >
                    Mesaj göndermek istediğin kişiyi seç
                  </Text>
                  <View
                    style={{
                      marginTop: 8,
                      display: "flex",
                      flexDirection: "row",
                      marginBottom: 16,
                      marginHorizontal: 24,
                      justifyContent: "space-between",
                    }}
                  >
                    {bottomSheetPollItem &&
                      bottomSheetPollItem.medias.map(
                        (media: MediaItemType, index: number) => (
                          <TouchableOpacity
                            activeOpacity={1}
                            key={index}
                            style={{
                              borderWidth:
                                receiverId ===
                                bottomSheetPollItem.participants[index]
                                  ? 1.5
                                  : 0,
                              borderColor: competitionBorderColor,
                              borderRadius: 12,
                              height: 78,
                              width: 78,
                            }}
                            onPress={() => {
                              setReceiverId(
                                bottomSheetPollItem.participants[index]
                              );
                            }}
                          >
                            <SmallMediaItem
                              key={index}
                              media={media}
                              isVisible={true}
                              size={75}
                            />
                          </TouchableOpacity>
                        )
                      )}
                  </View>
                  <Text
                    style={{
                      color: textColor,
                      fontFamily: "SenBold",
                      marginHorizontal: 24,
                      fontSize: 16,
                      marginBottom: 6,
                    }}
                  >
                    Mesaj
                  </Text>
                </>
              ) : null}

              <BottomSheetTextInput
                placeholder={"Ne söylemek istersin?"}
                multiline
                onChangeText={setMessage}
                value={message}
                style={[
                  styles.textInput,
                  {
                    color: textColor,
                    backgroundColor: inputBackground,
                    borderColor: borderColor,
                    marginTop:
                      bottomSheetPollItem?.pollType === PollType.Competition
                        ? 5
                        : 0,
                  },
                ]}
              />
              <GenericButton
                disabled={message === ""}
                containerStyle={styles.buttonContainer}
                handlePress={() => {
                  setStep(MessageStep.Done);
                  // receiverIdye mesaj gönder
                }}
                text="Gönder"
              />
            </>
          )}

          {step === MessageStep.Done && (
            <>
              <Text
                style={[styles.headerText, { color: textColor, marginTop: 10 }]}
              >
                Mesaj Gönderildi!
              </Text>
              <View style={styles.iconContainer}>
                <MessageSent width={120} height={120} />
              </View>
              <Text style={[styles.infoText, { color: textColor }]}>
                Mesajınız başarıyla gönderildi.
              </Text>
              <GenericButton
                containerStyle={styles.buttonContainer}
                handlePress={handleDismiss}
                text={t("okay")}
              />
            </>
          )}
        </View>
      ) : (
        <View style={{ display: "flex", justifyContent: "center" }}>
          <Text style={[styles.infoText, { color: textColor }]}>
            To send a message, please cast your vote.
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
    marginBottom: 20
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
  iconContainer: {
    marginTop: 30,
    alignSelf: "center",
  },
  infoText: {
    marginTop: 20,
    textAlign: "center",
    fontFamily: "Sen",
    fontSize: 16,
    marginHorizontal: 24,
    marginBottom: 10,
    lineHeight: 25,
  },
  textInput: {
    marginTop: 5,
    height: 100,
    borderRadius: 8,
    paddingLeft: 16,
    paddingRight: 16,
    paddingTop: 8,
    paddingBottom: 8,
    fontSize: 14,
    fontFamily: "Sen",
    borderWidth: 1,
    marginHorizontal: 24,
  },
  container: {
    marginHorizontal: 24,
    marginVertical: 14,
    borderRadius: 15,
    overflow: "hidden",
    height: "auto",
  },
  openProgressBarContent: {
    paddingVertical: 15,
    paddingHorizontal: 25,
  },
  openProgressBarOutside: {
    width: "100%",
    height: 5,
    borderRadius: 10,
  },
  openProgressBarInside: {
    height: 5,
    borderRadius: 10,
  },
  openProgressBarCount: {
    marginBottom: 2,
    fontSize: 14,
    fontFamily: "IBMPlexSansRegular",
    fontWeight: "medium",
    textAlign: "right",
  },
  openProgressBarText: {
    fontSize: 16,
    fontFamily: "IBMPlexSansRegular",
    fontWeight: "medium",
    marginBottom: 8,
  },
});

export default MessageContent;
