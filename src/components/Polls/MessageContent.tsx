import { View, Text, StyleSheet } from "react-native";
import { Poll } from "@/utils/types";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import GenericButton from "../GenericButton";
import MessageSent from "@/assets/icons/message-sent.svg";
import { useTranslation } from "react-i18next";
import { BottomSheetTextInput, BottomSheetView } from "@gorhom/bottom-sheet";

enum MessageStep {
  Main,
  Done,
}

const MessageContent = ({
  bottomSheetPollItem,
  handleDismiss,
}: {
  bottomSheetPollItem: Poll | undefined;
  handleDismiss: any;
}) => {
  const { t } = useTranslation();
  const [step, setStep] = useState(MessageStep.Main);
  const [message, setMessage] = useState<string>("");
  const textColor = useThemeColor("text");
  const inputBackground = useThemeColor("bottomSheetInputBackground");
  const borderColor = useThemeColor("borderColor");

  return (
    <BottomSheetView>
      {step === MessageStep.Main && (
        <>
          <Text style={[styles.headerText, { color: textColor }]}>
            Mesaj Gönder
          </Text>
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
            containerStyle={styles.buttonContainer}
            handlePress={() => setStep(MessageStep.Done)}
            text="Gönder"
          />
        </>
      )}

      {step === MessageStep.Done && (
        <>
          <Text style={[styles.headerText, { color: textColor }]}>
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
    </BottomSheetView>
  );
};

const styles = StyleSheet.create({
  headerText: {
    marginTop: 10,
    textAlign: "center",
    fontFamily: "SenBold",
    fontSize: 20,
    marginHorizontal: 24,
    marginBottom: 10,
  },
  buttonContainer: {
    marginHorizontal: 24,
    height: 48,
    borderRadius: 10,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 30,
  },
  iconContainer: {
    marginTop: 10,
    alignSelf: "center",
  },
  infoText: {
    marginTop: 10,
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
    fontSize: 14,
    fontFamily: "Sen",
    borderWidth: 1,
    marginHorizontal: 24,
  },
});

export default MessageContent;
