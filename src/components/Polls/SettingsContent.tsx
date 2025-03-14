import { View, Text } from "react-native";
import { SelectableList } from "../SelectableList";
import DeletePollIcon from "@/assets/icons/delete-poll.svg";
import BlockUserIcon from "@/assets/icons/block.svg";
import ReportPollIcon from "@/assets/icons/report.svg";
import { usePathname } from "expo-router";
import { Poll } from "@/utils/types";
import { useState } from "react";

const SettingsContent = ({
  bottomSheetPollItem,
}: {
  bottomSheetPollItem: Poll | undefined;
}) => {
  const pathname = usePathname();
  const [openReport, setOpenReport] = useState(false);
  const [selectedReasons, setSelectedReasons] = useState([]);

  const toggleSelection = (item: { label: string; value: string }) => {
    setSelectedReasons((prev:any) =>
      prev.some((reason:any) => reason.value === item.value)
        ? prev.filter((reason:any) => reason.value !== item.value)
        : [...prev, item]
    );
  };
  const reportItems = [{ label: "Sexual Content", value: "sexual-content" },{ label: "Sexual 123123", value: "sexual-123123" }];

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
  return (
    <View>
      {openReport ? (
        <View>
          <Text>Why are you reporting this?</Text>
          <SelectableList toggleSelection={toggleSelection} selectedItems={selectedReasons} items={reportItems} />
        </View>
      ) : (
        <SelectableList items={settingsItems} />
      )}
    </View>
  );
};

export default SettingsContent;
