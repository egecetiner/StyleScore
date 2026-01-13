import { View, Text, StyleSheet } from "react-native";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import MessageSent from "@/assets/icons/message-sent.svg";
import { useTranslation } from "react-i18next";
import { BottomSheetTextInput, BottomSheetView } from "@gorhom/bottom-sheet";
import GenericButton from "@/components/GenericButton";

enum MessageStep {
  Main,
  Done,
}

const MessageContent = ({
  id,
  handleDismiss,
}: {
  id: any;
  handleDismiss: any;
}) => {
  const { t } = useTranslation();
  const [step, setStep] = useState(MessageStep.Main);
  const [receiverId, setReceiverId] = useState(
    id ?? undefined
  );
  const [message, setMessage] = useState<string>("");
  const textColor = useThemeColor("text");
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
                },
              ]}
            />
            <GenericButton
              disabled={message === ""}
              containerStyle={styles.buttonContainer}
              handlePress={() => {
                setStep(MessageStep.Done);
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
