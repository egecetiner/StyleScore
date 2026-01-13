import { useThemeColor } from "@/hooks/useThemeColor";
import { AntDesign } from "@expo/vector-icons";
import { useCallback, useRef, useState } from "react";
import {
  StyleSheet,
  TextInput,
  View,
  Text,
  FlatList,
  Platform,
  KeyboardAvoidingView,
  TouchableOpacity,
} from "react-native";
import { chatData } from "@/utils/mockData";
import { useLocalSearchParams } from "expo-router";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import SettingsContent from "@/components/Polls/BottomSheetContents/SettingsContent";
import * as Haptics from "expo-haptics";
import { BottomSheetSettingsType } from "@/utils/types";

export default function Messages() {
  const params = useLocalSearchParams();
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
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={80}
      style={{ flex: 1, backgroundColor: backgroundColor }}
    >
      <FlatList
        inverted={true}
        contentContainerStyle={{ paddingHorizontal: 12 }}
        data={flatlistData}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item, index }) => {
          return (
            <TouchableOpacity
              onLongPress={() => {
                if (Platform.OS === "ios") {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
                setMessageSettings(item);
                messageRef.current?.present();
              }}
              style={{
                maxWidth: "80%",
                paddingVertical: 10,
                backgroundColor:
                  item.senderId == 11 ? senderChatMessages : userChatMessages,
                alignSelf: item.senderId == 11 ? "flex-start" : "flex-end",
                paddingHorizontal: 12,
                borderRadius: 10,
                marginTop:
                  flatlistData[index + 1]?.senderId === item.senderId ? 2 : 10,
              }}
            >
              <Text
                style={{ color: textColor, fontFamily: "IBMPlexSansRegular", fontSize: 15 }}
              >
                {item.text}
              </Text>
            </TouchableOpacity>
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
          placeholder={"Bir mesaj yaz"}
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
  textInput: {
    paddingRight: 16,
    fontSize: 15,
    fontFamily: "Sen",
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
