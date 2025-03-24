import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { SelectableList } from "../SelectableList";
import DeletePollIcon from "@/assets/icons/delete-poll.svg";
import BlockUserIcon from "@/assets/icons/block.svg";
import ReportPollIcon from "@/assets/icons/report.svg";
import { usePathname } from "expo-router";
import { Poll } from "@/utils/types";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import GenericButton from "../GenericButton";
import ThanksIcon from "@/assets/icons/thanks-staff.svg";
import { useTranslation } from "react-i18next";
import { BottomSheetView } from "@gorhom/bottom-sheet";
import BackIcon from "@/assets/icons/back.svg";
import { reportItems } from "@/utils/constants/BasicConstants";

enum SettingsStep {
  Main,
  Report,
  Thanks,
}

const SettingsContent = ({
  bottomSheetPollItem,
  handleDismiss,
}: {
  bottomSheetPollItem: Poll | undefined;
  handleDismiss: any;
}) => {
  const pathname = usePathname();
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

  const settingsItems =
    pathname === "/myPolls"
      ? [
          {
            label: "Delete poll",
            icon: DeletePollIcon,
            onPress: () => console.log("1"),
          },
        ]
      : [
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
  return (
    <BottomSheetView>
      {step === SettingsStep.Main && (
        <View style={styles.settingsContainer}>
          <SelectableList items={settingsItems} />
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
            <Text style={[styles.headerText, { color: textColor }]}>
              Reason for Reporting
            </Text>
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
            <ThanksIcon width={200} height={200} />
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
    </BottomSheetView>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: "row",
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
});

export default SettingsContent;
