import { useState, useRef } from "react";
import { View } from "react-native";
import { BottomSheetModal } from "@gorhom/bottom-sheet";

import { singlePollData } from "@/utils/mockData";
import { BottomSheetType, Poll } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { genderTypes } from "@/utils/constants/basicConstants";

import CustomBottomSheet from "@/components/CustomBottomSheet";
import PollItem from "@/components/Polls/PollItem";
import { PollsBottomSheetContent } from "./BottomSheetContents";
import DetailsHeader from "../Headers/DetailsHeader";

import { styles } from "./Polls.styles";

export default function SinglePollComponent() {
  const backgroundColor = useThemeColor("background");
  const borderColor = useThemeColor("borderColor");
  const text = useThemeColor("text");

  // Memoize colors object to prevent unnecessary re-renders
  const colors = useRef({
    borderColor,
    text
  }).current;

  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const isSheetOpenRef = useRef(false);

  const pendingOpenRef = useRef<null | {
    pollItem: Poll;
    type: BottomSheetType;
    isVoted: boolean;
  }>(null);

  const [bottomSheetType, setBottomSheetType] =
    useState<BottomSheetType | "">("");
  const [bottomSheetPollItem, setBottomSheetPollItem] =
    useState<Poll | undefined>(undefined);
  const [bottomSheetPollItemIsVoted, setBottomSheetPollItemIsVoted] =
    useState(false);

  const openBottomSheet = (
    pollItem: Poll,
    type: BottomSheetType,
    isVoted: boolean
  ) => {
    if (isSheetOpenRef.current) {
      pendingOpenRef.current = { pollItem, type, isVoted };
      bottomSheetModalRef.current?.dismiss();
      return;
    }

    isSheetOpenRef.current = true;
    setBottomSheetPollItem(pollItem);
    setBottomSheetPollItemIsVoted(isVoted);
    setBottomSheetType(type);

    bottomSheetModalRef.current?.present();
  };

  const handleDismiss = () => {
    bottomSheetModalRef.current?.dismiss();
  };

  const onSheetDismiss = () => {
    if (pendingOpenRef.current) {
      const next = pendingOpenRef.current;
      pendingOpenRef.current = null;

      setBottomSheetPollItem(next.pollItem);
      setBottomSheetPollItemIsVoted(next.isVoted);
      setBottomSheetType(next.type);

      bottomSheetModalRef.current?.present();
      return;
    }

    isSheetOpenRef.current = false;
    setBottomSheetType("");
    setBottomSheetPollItem(undefined);
    setBottomSheetPollItemIsVoted(false);
  };

  return (
    <View style={[styles.flexContainer, { backgroundColor }]}>
      <DetailsHeader title="Egectnr" />

      <View style={styles.flexContainer}>
        <PollItem
          visibleItemIds={[singlePollData.id]}
          item={singlePollData}
          isVoteRequired={false}
          openBottomSheet={openBottomSheet}
          resultGender={genderTypes}
          colors={colors}
        />
      </View>

      <CustomBottomSheet
        ref={bottomSheetModalRef}
        onDismiss={onSheetDismiss}
      >
        <PollsBottomSheetContent
          bottomSheetType={bottomSheetType}
          bottomSheetPollItem={bottomSheetPollItem}
          bottomSheetPollItemIsVoted={bottomSheetPollItemIsVoted}
          handleDismiss={handleDismiss}
        />
      </CustomBottomSheet>
    </View>
  );
}
