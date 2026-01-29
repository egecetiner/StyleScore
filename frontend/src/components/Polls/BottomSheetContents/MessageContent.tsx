import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import MessageSent from "@/assets/icons/message-sent.svg";
import { useTranslation } from "react-i18next";
import { BottomSheetTextInput, BottomSheetView } from "@gorhom/bottom-sheet";
import GenericButton from "@/components/GenericButton";
import { useCreateConversation, useSendMessage } from "@/api/queries/useChatQueries";
import { useInvalidateFeed } from "@/api/queries/useFeedQueries";
import { useToast } from "@/context/ToastContext";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";

enum MessageStep {
  Main,
  Done,
  Error,
}

interface MessageContentProps {
  userId: string;
  handleDismiss: () => void;
}

const MessageContent = ({ userId, handleDismiss }: MessageContentProps) => {
  const { t } = useTranslation();
  const [step, setStep] = useState(MessageStep.Main);
  const [message, setMessage] = useState<string>("");
  const [isSending, setIsSending] = useState(false);

  const textColor = useThemeColor("text");
  const inputBackground = useThemeColor("bottomSheetInputBackground");
  const borderColor = useThemeColor("borderColor");

  const createConversation = useCreateConversation();
  const sendMessage = useSendMessage();
  const { showToast } = useToast();
  const { invalidateDiscoverFeed } = useInvalidateFeed();

  const handleSendMessage = async () => {
    if (!message.trim() || !userId) return;

    setIsSending(true);
    try {
      // First create or get the conversation
      const conversation = await createConversation.mutateAsync(userId);

      // Then send the message
      await sendMessage.mutateAsync({
        conversationId: conversation.id,
        content: message.trim(),
      });

      setStep(MessageStep.Done);
    } catch (error) {
      console.error("Failed to send message:", error);
      // Show toast, dismiss sheet, and navigate to home - user may be deleted or has blocked us
      handleDismiss();
      showToast(t("profileNotFound"), { variant: "error" });
      invalidateDiscoverFeed();
      router.replace(routerPathnames.home);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <BottomSheetView>
      {step === MessageStep.Main && (
        <>
          <View style={[styles.headerContainer, { borderColor }]}>
            <Text style={[styles.headerText, { color: textColor }]}>
              {t("messageSheet.title")}
            </Text>
          </View>

          <BottomSheetTextInput
            placeholder={t("messageSheet.placeholder")}
            multiline
            onChangeText={setMessage}
            value={message}
            editable={!isSending}
            style={[
              styles.textInput,
              {
                color: textColor,
                backgroundColor: inputBackground,
                borderColor: borderColor,
                opacity: isSending ? 0.5 : 1,
              },
            ]}
          />
          <GenericButton
            disabled={message.trim() === "" || isSending}
            containerStyle={styles.buttonContainer}
            handlePress={handleSendMessage}
            text={isSending ? "" : t("messageSheet.send")}
            icon={isSending ? <ActivityIndicator size="small" color={textColor} /> : undefined}
          />
        </>
      )}

      {step === MessageStep.Done && (
        <>
          <Text
            style={[styles.headerText, { color: textColor, marginTop: 10 }]}
          >
            {t("messageSheet.sentTitle")}
          </Text>
          <View style={styles.iconContainer}>
            <MessageSent width={120} height={120} />
          </View>
          <Text style={[styles.infoText, { color: textColor }]}>
            {t("messageSheet.sentDescription")}
          </Text>
          <GenericButton
            containerStyle={styles.buttonContainer}
            handlePress={handleDismiss}
            text={t("okay")}
          />
        </>
      )}

      {step === MessageStep.Error && (
        <>
          <Text
            style={[styles.headerText, { color: textColor, marginTop: 10 }]}
          >
            {t("messageSheet.errorTitle") || "Error"}
          </Text>
          <Text style={[styles.infoText, { color: textColor }]}>
            {t("messageSheet.errorDescription") || "Failed to send message. Please try again."}
          </Text>
          <GenericButton
            containerStyle={styles.buttonContainer}
            handlePress={() => setStep(MessageStep.Main)}
            text={t("tryAgain") || "Try Again"}
          />
        </>
      )}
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
    fontFamily: "sen-regular",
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
    fontFamily: "sen-regular",
    borderWidth: 1,
    marginHorizontal: 24,
  },
});

export default MessageContent;
