import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { SelectableList } from "../../SelectableList";
import DeletePollIcon from "@/assets/icons/delete-poll.svg";
import BlockUserIcon from "@/assets/icons/block.svg";
import ReportPollIcon from "@/assets/icons/report.svg";
import { BottomSheetSettingsType } from "@/utils/types";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import GenericButton from "../../GenericButton";
import ThanksIcon from "@/assets/icons/thanks-staff.svg";
import { useTranslation } from "react-i18next";
import { BottomSheetView } from "@gorhom/bottom-sheet";
import BackIcon from "@/assets/icons/back.svg";
import CopyIcon from "@/assets/icons/copy.svg";
import { useReportItems } from "@/utils/constants/basicConstants";
import * as Clipboard from "expo-clipboard";
import { Entypo } from "@expo/vector-icons";

enum SettingsStep {
  Main,
  Report,
  Thanks,
  Copied,
}

import { useAuthContext } from "@/context/AuthContext";

// ...

const SettingsContent = ({
  handleDismiss,
  type,
  commentItem,
  messageItem,
  conversationId,
  onDelete
}: {
  handleDismiss?: any;
  commentItem?: any
  messageItem?: any
  conversationId?: string
  type: BottomSheetSettingsType
  onDelete?: (id: string) => void
}) => {
  const { t } = useTranslation();
  const { userData } = useAuthContext();
  const reportItems = useReportItems();
  const [step, setStep] = useState(SettingsStep.Main);
  const [selectedReasons, setSelectedReasons] = useState([]);
  const textColor = useThemeColor("text");

  const toggleSelection = (item: any) => {
    setSelectedReasons((prev: any) =>
      prev.some((reason: any) => reason.value === item.value)
        ? prev.filter((reason: any) => reason.value !== item.value)
        : [...prev, item]
    );
  };
  const messageSettingsItems = [
    {
      label: t("copyMessage"),
      icon: CopyIcon,
      onPress: async () => {
        await Clipboard.setStringAsync(messageItem.text);
        setStep(SettingsStep.Copied);
      },
    },
    {
      label: t("deleteMessage"),
      icon: DeletePollIcon,
      onPress: () => console.log("3"),
    },
    {
      label: t("reportMessage"), // kendini reportlayamaz bunun varlığına id kontrolü
      icon: ReportPollIcon,
      onPress: () => setStep(SettingsStep.Report),
    },
  ];

  const chatSettingsItems = [
    {
      label: t("deleteConversation"),
      icon: DeletePollIcon,
      onPress: () => {
        if (onDelete && conversationId) {
          onDelete(conversationId);
        }
      },
    },
    {
      label: t("blockUser"),
      icon: BlockUserIcon,
      onPress: () => console.log("3"),
    },
  ];


  const profileSettingsItems = [
    {
      label: t("reportUser"),
      icon: ReportPollIcon,
      onPress: () => setStep(SettingsStep.Report),
    },
    {
      label: t("blockUser"),
      icon: BlockUserIcon,
      onPress: () => console.log("3"),
    },
  ];

  const commentSettingsItems = [
    {
      label: t("reportComment"),
      icon: ReportPollIcon,
      onPress: () => setStep(SettingsStep.Report),
    },
    {
      label: t("blockUser"),
      icon: BlockUserIcon,
      onPress: () => console.log("3"),
    },
  ];

  if (type === BottomSheetSettingsType.Comment && commentItem?.commentorId === userData?.id) {
    commentSettingsItems.splice(0, commentSettingsItems.length); // Clear report/block options
    commentSettingsItems.push({
      label: t("deleteComment"),
      icon: DeletePollIcon,
      onPress: () => {
        if (onDelete && commentItem?.id) {
          onDelete(commentItem.id);
        }
      },
    });
  }

  const pollSettingsItems = [
    {
      label: t("reportPoll"),
      icon: ReportPollIcon,
      onPress: () => setStep(SettingsStep.Report),
    },
    {
      label: t("blockUser"),
      icon: BlockUserIcon,
      onPress: () => console.log("3"),
    },
  ];

  let items;

  switch (type) {
    case BottomSheetSettingsType.Message:
      items = messageSettingsItems;
      break;

    case BottomSheetSettingsType.Comment:
      items = commentSettingsItems;
      break;

    case BottomSheetSettingsType.Chat:
      items = chatSettingsItems;
      break;

    case BottomSheetSettingsType.Profile:
      items = profileSettingsItems;
      break;

    case BottomSheetSettingsType.Poll:
    default:
      items = pollSettingsItems;
  }
  return (
    <BottomSheetView>
      {step === SettingsStep.Main && (
        <View style={styles.settingsContainer}>
          <SelectableList items={items} />
        </View>
      )}

      {step === SettingsStep.Report && (
        <>
          <View style={styles.headerContainer}>
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => setStep(SettingsStep.Main)}
              style={styles.backButton}
            >
              <BackIcon color={textColor} width={20} height={20} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginRight: 65 }}>
              <Text style={[styles.headerText, { color: textColor }]}>
                {t("reportReason")}
              </Text>
            </View>

          </View>

          <SelectableList
            toggleSelection={toggleSelection}
            selectedItems={selectedReasons}
            items={reportItems}
          />
          <GenericButton
            containerStyle={styles.buttonContainer}
            handlePress={() => setStep(SettingsStep.Thanks)}
            text={t("report")}
          />
        </>
      )}

      {step === SettingsStep.Thanks && (
        <>
          <Text style={[styles.headerText, { color: textColor }]}>
            {t("thanksTitle")}
          </Text>
          <View style={styles.iconContainer}>
            <ThanksIcon width={150} height={150} />
          </View>
          <Text style={[styles.infoText, { color: textColor }]}>
            {t("thanksMessage")}
          </Text>
          <GenericButton
            containerStyle={styles.buttonContainer}
            handlePress={handleDismiss}
            text={t("okay")}
          />
        </>
      )}
      {step === SettingsStep.Copied && (
        <>
          <Text style={[styles.headerText, { color: textColor }]}>{t("copied")}</Text>
          <View style={styles.iconContainer}>
            <Entypo name="check" size={50} color="black" />
          </View>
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
  headerContainer: {
    flexDirection: "row"
  },
  backButton: {
    width: 70,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    paddingLeft: 10,
  },
  headerText: {
    marginTop: 10,
    textAlign: "center",
    fontFamily: "sen-bold",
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
    marginBottom: 20,
  },
  iconContainer: {
    alignSelf: "center",
  },
  infoText: {
    marginTop: 10,
    textAlign: "center",
    fontFamily: "sen-regular",
    fontSize: 16,
    marginHorizontal: 24,
    marginBottom: 10,
    lineHeight: 25,
  },
  settingsContainer: {
    marginBottom: 20,
  },
  commentText: {
    fontFamily: "sen-regular",
    fontSize: 14,
  },
  commentor: {
    marginLeft: 6,
    fontFamily: "sen-bold",
    fontSize: 14,
  },
});

export default SettingsContent;
