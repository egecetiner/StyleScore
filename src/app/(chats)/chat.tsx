import { useThemeColor } from "@/hooks/useThemeColor";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Platform,
} from "react-native";
import { userData } from "@/utils/mockData";
import { genderIcons } from "@/utils/constants/basicConstants";
import { router } from "expo-router";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import SettingsContent from "@/components/Polls/BottomSheetContents/SettingsContent";
import { useCallback, useRef, useState } from "react";
import * as Haptics from "expo-haptics";
import { routerPathnames } from "@/utils/constants/routes";
import { BottomSheetSettingsType } from "@/utils/types";

export default function Chat() {
  const backgroundColor = useThemeColor("background");
  const borderColor = useThemeColor("borderColor");
  const textColor = useThemeColor("text");
  const bottomSheetBackground = useThemeColor("bottomSheetBackground");
  const chatRef = useRef<BottomSheetModal>(null);
  const [chatSettings, setChatSettings] = useState(undefined);
  const handleDismissReport = () => {
    setChatSettings(undefined);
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
  

  const renderItem = ({ item }: { item: any }) => {
    const IconComponent = genderIcons[item.gender as keyof typeof genderIcons];

    return (
      <TouchableOpacity
        onLongPress={() => {
          if (Platform.OS === "ios") {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          setChatSettings(item);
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
        style={styles.itemContainer}
      >
        <View style={styles.itemContent}>
          {IconComponent && <IconComponent width={14} height={14} />}
          <Text
            style={[
              styles.username,
              { color: textColor, fontFamily: item.isRead ? "Sen" : "SenBold" },
            ]}
          >
            {item.username}
          </Text>
        </View>

        <Text
          style={[
            styles.lastMessage,
            { color: textColor, fontFamily: item.isRead ? "Sen" : "SenBold" },
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {item.lastMessage}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <FlatList
        ItemSeparatorComponent={() => (
          <View style={[styles.divider, { backgroundColor: borderColor }]} />
        )}
        data={userData.chats}
        renderItem={renderItem}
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
    marginLeft: 16,
  },
  footer: {
    height: 1,
    width: "100%",
  },
  itemContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  itemContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  username: {
    fontSize: 16,
    marginLeft: 6,
  },
  lastMessage: {
    fontSize: 14,
    marginTop: 2,
  },
});
