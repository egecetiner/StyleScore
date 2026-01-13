import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { SelectableList } from "../../SelectableList";
import DeletePollIcon from "@/assets/icons/delete-poll.svg";
import BlockUserIcon from "@/assets/icons/block.svg";
import ReportPollIcon from "@/assets/icons/report.svg";
import { BottomSheetSettingsType, Poll } from "@/utils/types";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import GenericButton from "../../GenericButton";
import ThanksIcon from "@/assets/icons/thanks-staff.svg";
import { useTranslation } from "react-i18next";
import { BottomSheetView } from "@gorhom/bottom-sheet";
import BackIcon from "@/assets/icons/back.svg";
import CopyIcon from "@/assets/icons/copy.svg";
import { reportItems } from "@/utils/constants/basicConstants";
import * as Clipboard from "expo-clipboard";
import { Entypo } from "@expo/vector-icons";

enum SettingsStep {
  Main,
  Report,
  Thanks,
  Copied,
}

const SettingsContent = ({
  handleDismiss,
  type,
  commentItem,
  messageItem
}: {
  handleDismiss?: any;
  commentItem?: any
  messageItem?: any
  type: BottomSheetSettingsType
}) => {
  const { t } = useTranslation();
  const [step, setStep] = useState(SettingsStep.Main);
  const [selectedReasons, setSelectedReasons] = useState([]);
  const textColor = useThemeColor("text");

  const toggleSelection = (item: { label: string; value: string }) => {
    setSelectedReasons((prev: any) =>
      prev.some((reason: any) => reason.value === item.value)
        ? prev.filter((reason: any) => reason.value !== item.value)
        : [...prev, item]
    );
  };
  const messageSettingsItems = [
    {
      label: "Copy Message",
      icon: CopyIcon,
      onPress: async () => {
        await Clipboard.setStringAsync(messageItem.text);
        setStep(SettingsStep.Copied);
      },
    },
    {
      label: "Delete the Message for Everyone",
      icon: DeletePollIcon,
      onPress: () => console.log("3"),
    },
    {
      label: "Report the Message", // kendini reportlayamaz bunun varlığına id kontrolü
      icon: ReportPollIcon,
      onPress: () => setStep(SettingsStep.Report),
    },
  ];

  const chatSettingsItems = [
    {
      label: "Delete the Conversation",
      icon: DeletePollIcon,
      onPress: () => console.log("3"),
    },
    {
      label: "Block User",
      icon: BlockUserIcon,
      onPress: () => console.log("3"),
    },
  ];


  const profileSettingsItems = [
    {
      label: "Report User",
      icon: ReportPollIcon,
      onPress: () => setStep(SettingsStep.Report),
    },
    {
      label: "Block User",
      icon: BlockUserIcon,
      onPress: () => console.log("3"),
    },
  ];

  const commentSettingsItems = [
    {
      label: "Report the Comment",
      icon: ReportPollIcon,
      onPress: () => setStep(SettingsStep.Report),
    },
    {
      label: "Block User",
      icon: BlockUserIcon,
      onPress: () => console.log("3"),
    },
  ];

  if (type === BottomSheetSettingsType.Comment && commentItem?.commentorId === "kendiId") {
    commentSettingsItems.unshift({
      label: "Delete comment",
      icon: DeletePollIcon,
      onPress: () => console.log("1"),
    });
  }

  const pollSettingsItems = [
    {
      label: "Report the Poll",
      icon: ReportPollIcon,
      onPress: () => setStep(SettingsStep.Report),
    },
    {
      label: "Block User",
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
                Reason for Reporting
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
            Thank you for your help!
          </Text>
          <View style={styles.iconContainer}>
            <ThanksIcon width={150} height={150} />
          </View>
          <Text style={[styles.infoText, { color: textColor }]}>
            Your report has been forwarded to our moderation team.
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
          <Text style={[styles.headerText, { color: textColor }]}>Copied!</Text>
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
    marginBottom: 20,
  },
  iconContainer: {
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
  settingsContainer: {
    marginBottom: 20,
  },
  commentText: {
    fontFamily: "Sen",
    fontSize: 14,
  },
  commentor: {
    marginLeft: 6,
    fontFamily: "SenBold",
    fontSize: 14,
  },
});

export default SettingsContent;
