import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";
import { AntDesign, Ionicons, EvilIcons } from "@expo/vector-icons";
import { useCallback, useRef, useState, useMemo, useEffect } from "react";
import {
  StyleSheet,
  TextInput,
  View,
  Text,
  Platform,
  KeyboardAvoidingView,
  Pressable,
  FlatList,
  ActivityIndicator,
  DeviceEventEmitter,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useToast } from "@/context/ToastContext";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import SettingsContent from "@/components/Polls/BottomSheetContents/SettingsContent";
import * as Haptics from "expo-haptics";
import { BottomSheetSettingsType } from "@/utils/types";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMessages, useSendMessage, getAllMessages, useInvalidateChat } from "@/api/queries/useChatQueries";
import { useAuthContext } from "@/context/AuthContext";
import { Message } from "@/api/client";
import { useSocket } from "@/context/SocketContext";

// Extended message type for optimistic updates with status
interface MessageWithStatus extends Message {
  status?: 'sending' | 'sent' | 'failed';
}

export default function Messages() {
  const { t } = useTranslation();
  const { conversationId, userId: otherUserId } = useLocalSearchParams<{ conversationId: string; userId: string }>();
  const { userData } = useAuthContext();
  const { markAsRead } = useSocket();
  const { invalidateConversations } = useInvalidateChat();
  const { showToast } = useToast();

  const backgroundColor = useThemeColor("background");
  const buttonBackground = useThemeColor("buttonInsideInput");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");
  const senderChatMessages = useThemeColor("senderChatMessages");
  const userChatMessages = useThemeColor("userChatMessages");
  const bottomSheetBackground = useThemeColor("bottomSheetBackground");
  const textColor = useThemeColor("text");

  const [message, setMessage] = useState<string>("");
  const messageRef = useRef<BottomSheetModal>(null);
  const [messageSettings, setMessageSettings] = useState<any>(undefined);
  const insets = useSafeAreaInsets();

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage, error } = useMessages(conversationId);
  const sendMessageMutation = useSendMessage();

  const messages = useMemo(() => {
    let allMessages = getAllMessages(data) as MessageWithStatus[];

    // Filter duplicates just in case (e.g. multiple pessimistic updates)
    const seen = new Set();
    allMessages = allMessages.filter(msg => {
      if (seen.has(msg.id)) return false;
      seen.add(msg.id);
      return true;
    });

    // Reverse for inverted FlatList (newest at bottom)
    return [...allMessages].reverse();
  }, [data]);

  // Handle error (403 blocked, etc.) - navigate back first, then show toast
  useEffect(() => {
    if (error) {
      router.back();
      showToast(t("profileNotFound"), { variant: "error" });
    }
  }, [error, t]);

  // Listen for socket blocked event - if blocker is the person we're chatting with, exit immediately
  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener('chat:blocked', (data: { blockerUserId: string }) => {
      if (data.blockerUserId === otherUserId) {
        router.back();
        showToast(t("profileNotFound"), { variant: "error" });
      }
    });

    return () => {
      subscription.remove();
    };
  }, [otherUserId, t, showToast]);

  // Listen for user deleted event - if deleted user is the person we're chatting with, exit immediately
  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener('user:deleted', (data: { deletedUserId: string }) => {
      if (data.deletedUserId === otherUserId) {
        router.back();
        showToast(t("profileNotFound"), { variant: "error" });
      }
    });

    return () => {
      subscription.remove();
    };
  }, [otherUserId, t, showToast]);

  // Get the other user's ID from messages or params
  const otherUserIdFromMessages = useMemo(() => {
    if (otherUserId) return otherUserId;
    // Find the first message from someone else (not us)
    const otherMessage = messages.find(m => m.senderId !== userData?.id);
    return otherMessage?.senderId || null;
  }, [messages, userData?.id, otherUserId]);

  // Mark messages as read when entering the conversation
  useEffect(() => {
    if (otherUserIdFromMessages && messages.length > 0) {
      // Check if there are any unread messages from the other user
      const hasUnread = messages.some(m => m.senderId === otherUserIdFromMessages && !m.isRead);
      if (hasUnread) {
        markAsRead(otherUserIdFromMessages);
        // Invalidate conversations cache to update unreadCount
        invalidateConversations();
      }
    }
  }, [otherUserIdFromMessages, messages, markAsRead]);

  const handleDismissReport = () => {
    setMessageSettings(undefined);
    messageRef.current?.dismiss();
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

  // Convert UTC timestamp to local time and format
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    // getHours/getMinutes already return local time
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  // Check if two dates are on the same day in local time
  const isSameDay = (date1: Date, date2: Date) => {
    return date1.toDateString() === date2.toDateString();
  };

  const formatDateHeader = (timestamp: string) => {
    const messageDate = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Check if today
    if (isSameDay(messageDate, today)) {
      return t("chat.today");
    }

    // Check if yesterday
    if (isSameDay(messageDate, yesterday)) {
      return t("chat.yesterday");
    }

    // Check if within last week
    const diffTime = today.getTime() - messageDate.getTime();
    const diffDays = diffTime / (1000 * 60 * 60 * 24);

    if (diffDays < 7) {
      const dayNames = t("chat.days", { returnObjects: true }) as string[];
      // getDay() is local
      return dayNames[messageDate.getDay()];
    }

    // Show full date with month names for older messages
    const day = messageDate.getDate();
    const monthNames = t("chat.months", { returnObjects: true }) as string[];
    const month = monthNames[messageDate.getMonth()];
    const year = messageDate.getFullYear();
    return `${day} ${month} ${year}`;
  };

  const shouldShowDateHeader = (currentItem: Message, prevItem: Message | undefined) => {
    if (!prevItem) return true; // Always show for the oldest item (which renders last in inverted list/top of screen)

    const currentDate = new Date(currentItem.createdAt);
    const prevDate = new Date(prevItem.createdAt);

    return !isSameDay(currentDate, prevDate);
  };

  // Render message status icon
  const renderStatusIcon = (item: MessageWithStatus, isMyMessage: boolean) => {
    if (!isMyMessage) return null; // Only show status for own messages

    // Check for temporary/sending status
    if (item.id.startsWith('temp-') || item.status === 'sending') {
      return (
        <Ionicons
          name="checkmark-outline"
          size={14}
          color={textColor}
          style={styles.statusIcon}
        />
      );
    }

    // Check for failed status
    if (item.status === 'failed') {
      return (
        <EvilIcons
          name="clock"
          size={12}
          color={textColor}
          style={styles.statusIcon}
        />
      );
    }

    // Message is read - blue double checkmark
    if (item.isRead) {
      return (
        <Ionicons
          name="checkmark-done-outline"
          size={14}
          color="#34B7F1"
          style={[styles.statusIcon, { opacity: 0.7 }]}
        />
      );
    }

    // Message is delivered but not read - gray double checkmark
    if (item.isDelivered) {
      return (
        <Ionicons
          name="checkmark-done-outline"
          size={14}
          color={textColor}
          style={[styles.statusIcon, { opacity: 0.6 }]}
        />
      );
    }

    // Message is sent but not delivered - single checkmark
    return (
      <Ionicons
        name="checkmark-outline"
        size={14}
        color={textColor}
        style={styles.statusIcon}
      />
    );
  };

  const handleSendMessage = useCallback(() => {
    if (!message.trim() || !conversationId) return;

    sendMessageMutation.mutate(
      { conversationId, content: message.trim() },
      {
        onSuccess: () => {
          setMessage("");
        },
      }
    );
  }, [message, conversationId, sendMessageMutation]);

  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const buttonContainerPadding = Platform.OS === 'android' && insets.bottom >= 30 ? insets.bottom - 20 : 0;

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor }]}>
        <ActivityIndicator size="large" color={textColor} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={-20}
      style={{ flex: 1, backgroundColor: backgroundColor, paddingBottom: buttonContainerPadding }}
    >
      <FlatList
        inverted={true}
        contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 12 }}
        data={messages}
        keyExtractor={(item) => item.id}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={() => (
          isFetchingNextPage ? <ActivityIndicator size="small" color={textColor} style={{ marginVertical: 10 }} /> : null
        )}
        renderItem={({ item, index }) => {
          // In inverted list [Newest, ..., Oldest], the item visually ABOVE (older) is at index + 1
          const showDateHeader = shouldShowDateHeader(item, messages[index + 1]);
          const dateHeader = showDateHeader ? formatDateHeader(item.createdAt) : null;
          const isMyMessage = item.senderId === userData?.id;
          const isSameSenderAsPrevious = messages[index + 1]?.senderId === item.senderId;
          const isSameDayAsPrevious = messages[index + 1]
            ? isSameDay(new Date(item.createdAt), new Date(messages[index + 1].createdAt))
            : false;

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
                    backgroundColor: isMyMessage ? userChatMessages : senderChatMessages,
                    alignSelf: isMyMessage ? "flex-end" : "flex-start",
                    marginTop: (isSameSenderAsPrevious && isSameDayAsPrevious) ? 1 : 6,
                    borderTopLeftRadius: 16,
                    borderTopRightRadius: 16,
                    borderBottomLeftRadius: 16,
                    borderBottomRightRadius: 16,
                  },
                ]}
              >
                <Text style={[styles.messageText, { color: textColor }]}>
                  {item.content}
                </Text>
                <View style={styles.messageFooter}>
                  <Text style={[styles.timestampInBubble, { color: textColor }]}>
                    {formatTime(item.createdAt)}
                  </Text>
                  {renderStatusIcon(item as MessageWithStatus, isMyMessage)}
                </View>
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
          <Pressable
            onPress={handleSendMessage}
            disabled={sendMessageMutation.isPending}
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              borderRadius: 10,
              backgroundColor: buttonBackground,
              paddingLeft: 8,
              paddingRight: 8,
              height: 30,
              opacity: sendMessageMutation.isPending ? 0.5 : 1,
            }}
          >
            {sendMessageMutation.isPending ? (
              <ActivityIndicator size="small" color={textColor} />
            ) : (
              <AntDesign name="arrow-up" size={18} color={textColor} />
            )}
          </Pressable>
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
        enableOverDrag={true}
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
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
  messageContainer: {
    maxWidth: "80%",
    paddingVertical: 8,
    paddingHorizontal: 12,
    paddingBottom: 6,
    borderRadius: 16,
  },
  messageText: {
    fontFamily: "sen-regular",
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 4,
  },
  messageFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
  },
  timestampInBubble: {
    fontSize: 10,
    opacity: 0.6,
    fontFamily: "sen-regular",
  },
  statusIcon: {
    marginLeft: 2,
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
