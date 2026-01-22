import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Platform,
  Image,
  Dimensions,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import { userData } from "@/utils/mockData";
import { router } from "expo-router";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import SettingsContent from "@/components/Polls/BottomSheetContents/SettingsContent";
import { useCallback, useRef } from "react";
import * as Haptics from "expo-haptics";
import { routerPathnames } from "@/utils/constants/routes";
import { BottomSheetSettingsType } from "@/utils/types";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function Chat() {
  const { t } = useTranslation();
  const backgroundColor = useThemeColor("background");
  const borderColor = useThemeColor("borderColor");
  const textColor = useThemeColor("text");
  const bottomSheetBackground = useThemeColor("bottomSheetBackground");
  const chatRef = useRef<BottomSheetModal>(null);
  // const [chatSettings, setChatSettings] = useState(undefined);
  const handleDismissReport = () => {
    // setChatSettings(undefined);
    chatRef.current?.dismiss();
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


  const getTimeAgo = (timestamp: string) => {
    const now = new Date();
    const messageTime = new Date(timestamp);
    const diffInMs = now.getTime() - messageTime.getTime();
    const diffInMins = Math.floor(diffInMs / 60000);
    const diffInHours = Math.floor(diffInMs / 3600000);
    const diffInDays = Math.floor(diffInMs / 86400000);

    if (diffInMins < 1) return t("chat.now");
    if (diffInMins < 60) return t("chat.minutesAgo", { count: diffInMins });
    if (diffInHours < 24) return t("chat.hoursAgo", { count: diffInHours });
    if (diffInDays < 7) return t("chat.daysAgo", { count: diffInDays });
    return messageTime.toLocaleDateString();
  };

  const getInitials = (name: string) => {
    const names = name.split(" ");
    if (names.length >= 2) {
      return (names[0][0] + names[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const renderItem = ({ item }: { item: any }) => {
    const initials = getInitials(item.name || item.username);
    const timestamp = item.timestamp || new Date().toISOString();

    return (
      <TouchableOpacity
        onLongPress={() => {
          if (Platform.OS === "ios") {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          // setChatSettings(item);
          chatRef.current?.present();
        }}
        onPress={() => {
          router.navigate({
            pathname: routerPathnames.messages,
            params: {
              id: 1123123,
              username: "e.akbudak",
              userId: 1231234,
              gender: "men",
            },
          });
        }}
        style={[
          styles.itemContainer,
          !item.isRead && { backgroundColor: backgroundColor },
        ]}
      >
        {/* Avatar on the left */}
        <View style={[styles.avatarContainer, { backgroundColor: borderColor }]}>
          {item.avatar ? (
            <Image source={item.avatar} style={styles.avatarImage} />
          ) : (
            <Text style={[styles.avatarText, { color: textColor }]}>
              {initials}
            </Text>
          )}
        </View>

        {/* Content in the middle */}
        <View style={styles.contentContainer}>
          {/* Username and timestamp on top */}
          <View style={styles.topRow}>
            <Text
              style={[
                styles.username,
                {
                  color: textColor,
                  fontFamily: item.isRead ? "sen-regular" : "sen-bold"
                },
              ]}
              numberOfLines={1}
            >
              {item.username}
            </Text>
            <Text
              style={[
                styles.timestamp,
                {
                  color: textColor,
                  opacity: 0.6,
                  fontFamily: item.isRead ? "sen-regular" : "sen-bold"
                },
              ]}
            >
              {getTimeAgo(timestamp)}
            </Text>
          </View>

          {/* Last message at the bottom */}
          <View style={styles.bottomRow}>
            <Text
              style={[
                styles.lastMessage,
                {
                  color: textColor,
                  fontFamily: item.isRead ? "sen-regular" : "sen-bold",
                  opacity: item.isRead ? 0.7 : 1
                },
              ]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {item.lastMessage}
            </Text>
            {!item.isRead && (
              <View style={styles.unreadBadge}>
                <View style={styles.unreadDot} />
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // Sort chats by timestamp (most recent first)
  const sortedChats = [...userData.chats].sort((a, b) => {
    const timeA = new Date(a.timestamp || 0).getTime();
    const timeB = new Date(b.timestamp || 0).getTime();
    return timeB - timeA; // Descending order
  });

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <FlashList
        ItemSeparatorComponent={() => (
          <View style={[styles.divider, { backgroundColor: borderColor }]} />
        )}
        data={sortedChats}
        renderItem={renderItem}
        // @ts-ignore
        estimatedItemSize={76}
        drawDistance={400}
        estimatedListSize={{
          height: SCREEN_HEIGHT,
          width: SCREEN_WIDTH
        }}
        keyExtractor={(item) => item.id.toString()}
        ListFooterComponent={() => (
          <View style={[styles.footer, { backgroundColor: borderColor }]} />
        )}
      />
      <BottomSheetModal
        ref={chatRef}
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
              type={BottomSheetSettingsType.Chat}
            />
          }
        </BottomSheetView>
      </BottomSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  divider: {
    height: 1,
    width: "100%",
    marginLeft: 72, // Align with content, accounting for avatar
  },
  footer: {
    height: 1,
    width: "100%",
  },
  itemContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: "flex-start",
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    position: "relative",
  },
  avatarText: {
    fontSize: 16,
    fontFamily: "sen-bold",
  },
  avatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  contentContainer: {
    flex: 1,
    justifyContent: "center",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  username: {
    fontSize: 16,
  },
  timestamp: {
    fontSize: 12,
    marginLeft: 8,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  lastMessage: {
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  unreadBadge: {
    marginLeft: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#E4B362", // Golden color matching app theme
  },
  itemContent: {
    flexDirection: "row",
    alignItems: "center",
  },
});
