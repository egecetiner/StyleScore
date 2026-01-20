import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";
import { AntDesign } from "@expo/vector-icons";
import { useCallback, useRef, useState } from "react";
import {
  StyleSheet,
  TextInput,
  View,
  Text,
  Platform,
  KeyboardAvoidingView,
  Pressable,
  Dimensions,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import { chatData } from "@/utils/mockData";

import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import SettingsContent from "@/components/Polls/BottomSheetContents/SettingsContent";
import *as Haptics from "expo-haptics";
import { BottomSheetSettingsType } from "@/utils/types";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function Messages() {
  const { t } = useTranslation();
  const backgroundColor = useThemeColor("background");
  const buttonBackground = useThemeColor("buttonInsideInput");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");
  const senderChatMessages = useThemeColor("senderChatMessages");
  const userChatMessages = useThemeColor("userChatMessages");
  const bottomSheetBackground = useThemeColor("bottomSheetBackground");
  const textColor = useThemeColor("text");
  const [message, setMessage] = useState<string>("");
  const flatlistData = [...chatData[1].messages].reverse();
  const messageRef = useRef<BottomSheetModal>(null);
  const [messageSettings, setMessageSettings] = useState<any>(undefined);
  const handleDismissReport = () => {
    setMessageSettings(undefined);
    messageRef.current?.dismiss();
  };
  const insets = useSafeAreaInsets();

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

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const formatDateHeader = (timestamp: string) => {
    const messageDate = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Reset time parts for comparison
    const resetTime = (date: Date) => {
      date.setHours(0, 0, 0, 0);
      return date;
    };

    const messageDateReset = resetTime(new Date(messageDate));
    const todayReset = resetTime(new Date(today));
    const yesterdayReset = resetTime(new Date(yesterday));

    // Check if today
    if (messageDateReset.getTime() === todayReset.getTime()) {
      return t("chat.today");
    }

    // Check if yesterday
    if (messageDateReset.getTime() === yesterdayReset.getTime()) {
      return t("chat.yesterday");
    }

    // Check if within last week
    const diffTime = todayReset.getTime() - messageDateReset.getTime();
    const diffDays = diffTime / (1000 * 60 * 60 * 24);

    if (diffDays < 7) {
      const dayNames = t("chat.days", { returnObjects: true }) as string[];
      return dayNames[messageDate.getDay()];
    }

    // Show full date with Turkish month names for older messages
    const day = messageDate.getDate();
    const monthNames = t("chat.months", { returnObjects: true }) as string[];
    const month = monthNames[messageDate.getMonth()];
    const year = messageDate.getFullYear();
    return `${day} ${month} ${year}`;
  };

  const shouldShowDateHeader = (currentItem: any, prevItem: any) => {
    if (!prevItem) return true; // Always show for the first item (most recent)

    const currentDate = new Date(currentItem.createdAt);
    const prevDate = new Date(prevItem.createdAt);

    // Reset time parts
    currentDate.setHours(0, 0, 0, 0);
    prevDate.setHours(0, 0, 0, 0);

    // Show header if different days
    return currentDate.getTime() !== prevDate.getTime();
  };
  const buttonContainerPadding = Platform.OS === 'android' && insets.bottom >= 30 ? insets.bottom - 20 : 0;
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={-20}
      style={{ flex: 1, backgroundColor: backgroundColor, paddingBottom: buttonContainerPadding }}
    >
      <FlashList
        // @ts-ignore
        inverted={true}
        contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 12 }}
        data={flatlistData}
        keyExtractor={(item) => item.id.toString()}
        // @ts-ignore
        estimatedItemSize={60}
        drawDistance={400}
        estimatedListSize={{
          height: SCREEN_HEIGHT,
          width: SCREEN_WIDTH
        }}
        renderItem={({ item, index }) => {
          const showDateHeader = shouldShowDateHeader(item, flatlistData[index - 1]);
          const dateHeader = showDateHeader ? formatDateHeader(item.createdAt) : null;
          const isSender = item.senderId === 11;
          const isSameSenderAsPrevious = flatlistData[index + 1]?.senderId === item.senderId;
          const isSameDayAsPrevious = flatlistData[index + 1] ?
            new Date(item.createdAt).setHours(0, 0, 0, 0) === new Date(flatlistData[index + 1].createdAt).setHours(0, 0, 0, 0) :
            false;

          return (
            <View>
              {dateHeader && (
                <View style={styles.dateHeaderContainer}>
                  <Text style={[styles.dateHeader, { color: textColor }]}>
                    {dateHeader}
                  </Text>
                </View>
              )}

              <Pressable
                onLongPress={() => {
                  if (Platform.OS === "ios") {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }
                  setMessageSettings(item);
                  messageRef.current?.present();
                }}
                style={[
                  styles.messageContainer,
                  {
                    backgroundColor: isSender ? senderChatMessages : userChatMessages,
                    alignSelf: isSender ? "flex-start" : "flex-end",
                    marginTop: (isSameSenderAsPrevious && isSameDayAsPrevious) ? 1 : 6,
                    // Eğer önceki mesaj farklı gönderenden ise, bu mesajın üst köşesi düz olacak
                    borderTopLeftRadius: 16,
                    borderTopRightRadius: 16,
                    borderBottomLeftRadius: 16,
                    borderBottomRightRadius: 16,
                  },
                ]}
              >
                <Text style={[styles.messageText, { color: textColor }]}>
                  {item.text}
                </Text>
                <Text style={[styles.timestampInBubble, { color: textColor }]}>
                  {formatTime(item.createdAt)}
                </Text>
              </Pressable>
            </View>
          );
        }}
      />

      <View
        style={[
          styles.textInputContainer,
          { backgroundColor: inputBackground, borderColor: borderColor },
        ]}
      >
        <TextInput
          multiline
          placeholder={t("chat.writeMessage")}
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

        {message.trim() !== "" && (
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
      <BottomSheetModal
        ref={messageRef}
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
              messageItem={messageSettings}
              type={BottomSheetSettingsType.Message}
            />
          }
        </BottomSheetView>
      </BottomSheetModal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  messageContainer: {
    maxWidth: "80%",
    paddingVertical: 8,
    paddingHorizontal: 12,
    paddingBottom: 18,
    borderRadius: 16,
  },
  messageText: {
    fontFamily: "sen-regular",
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 2,
  },
  timestampInBubble: {
    fontSize: 10,
    opacity: 0.6,
    fontFamily: "sen-regular",
    position: "absolute",
    bottom: 4,
    right: 8,
  },
  dateHeaderContainer: {
    alignItems: "center",
    marginVertical: 10,
    marginBottom: 4,
  },
  dateHeader: {
    fontSize: 11,
    fontFamily: "sen-bold",
    opacity: 0.65,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: "rgba(128, 128, 128, 0.12)",
    borderRadius: 10,
    overflow: "hidden",
  },
  textInput: {
    paddingRight: 16,
    fontSize: 15,
    fontFamily: "sen-regular",
    flex: 1,
    alignSelf: "center",
    paddingVertical: "auto",
  },
  textInputContainer: {
    marginBottom: 30,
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
});
