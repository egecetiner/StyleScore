import { View, Text } from "react-native";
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

const SettingsContent = ({
  bottomSheetPollItem,
  handleDismiss,
}: {
  bottomSheetPollItem: Poll | undefined;
  handleDismiss: any;
}) => {
  const pathname = usePathname();
  const [openReport, setOpenReport] = useState(false);
  const [openThanks, setOpenThanks] = useState(false);
  const [selectedReasons, setSelectedReasons] = useState([]);
  const textColor = useThemeColor("text");
  const toggleSelection = (item: { label: string; value: string }) => {
    setSelectedReasons((prev: any) =>
      prev.some((reason: any) => reason.value === item.value)
        ? prev.filter((reason: any) => reason.value !== item.value)
        : [...prev, item]
    );
  };
  const reportItems = [
    { label: "Sexual Content", value: "sexual-content" },
    { label: "Offensive Language", value: "offensive-language" },
    {
      label: "Hate Speech or Discrimination",
      value: "hate-speech-discrimination",
    },
    { label: "Terrorist Content", value: "terrorist-content" },
    { label: "Out of Context", value: "out-of-context" },
    { label: "Violence or Harmful Content", value: "violence-harmful-content" },
    { label: "Scam or Misleading Information", value: "scam-misleading-info" },
    { label: "Spam or Fake Content", value: "spam-fake-content" },
  ];

  const settingsItems =
    pathname === "/myPolls"
      ? [
          {
            label: "Delete poll",
            icon: DeletePollIcon,
            onPress: () => {
              console.log("1");
            },
          },
        ]
      : [
          {
            label: "Report the Poll",
            icon: ReportPollIcon,
            onPress: () => {
              setOpenReport(true);
            },
          },
          {
            label: "Block User",
            icon: BlockUserIcon,
            onPress: () => {
              console.log("3");
            },
          },
        ];

  if (openReport) {
    return (
      <View>
        (
        <View>
          <Text
            style={[
              {
                marginTop: 10,
                textAlign: "center",
                fontFamily: "SenBold",
                fontSize: 20,
                marginHorizontal: 24,
                marginBottom: 10,
              },
              { color: textColor },
            ]}
          >
            Reason for Reporting
          </Text>
          <SelectableList
            toggleSelection={toggleSelection}
            selectedItems={selectedReasons}
            items={reportItems}
          />
          <GenericButton
            containerStyle={{
              marginHorizontal: 24,
              height: 48,
              borderRadius: 10,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              marginTop: 20,
            }}
            handlePress={() => {
              setOpenReport(false);
              setOpenThanks(true);
            }}
            text={"Report"}
          />
        </View>
        )
      </View>
    );
  } else if (openThanks) {
    return (
      <View>
        <Text
          style={[
            {
              marginTop: 10,
              textAlign: "center",
              fontFamily: "SenBold",
              fontSize: 20,
              marginHorizontal: 24,
              marginBottom: 10,
            },
            { color: textColor },
          ]}
        >
          Thank you for your help!
        </Text>
        <View style={{ alignSelf: "center" }}>
          <ThanksIcon width={200} height={200} />
        </View>

        <GenericButton
          containerStyle={{
            marginHorizontal: 24,
            height: 48,
            borderRadius: 10,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            marginTop: 20,
          }}
          handlePress={handleDismiss}
          text={"Ok"}
        />
      </View>
    );
  }

  return (
    <View>
      <SelectableList items={settingsItems} />
    </View>
  );
};

export default SettingsContent;
