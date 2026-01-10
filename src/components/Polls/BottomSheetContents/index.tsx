import { useMemo, useState } from "react";
import { BottomSheetType, Genders, Poll, PollType } from "@/utils/types";
import FilterContent from "./FilterContent";
import SettingsContent from "./SettingsContent";
import MessageContent from "./MessageContent";
import CommentContent from "./CommentContent";
import ResultHotOrNot from "./ResultContents/ResultHotOrNot";
import ResultBestPiece from "./ResultContents/ResultBestPiece";
import ResultRateIt from "./ResultContents/ResultRateIt";
import ResultCompetition from "./ResultContents/ResultCompetition";
import { hookPathnames } from "@/utils/constants/routes";
import { genderTypes, pollTypes } from "@/utils/constants/basicConstants";

interface Props {
  bottomSheetType: BottomSheetType | "";
  bottomSheetPollItem?: Poll;
  bottomSheetPollItemIsVoted: boolean;
  filtersResultGender: string[];
  handleDismiss: () => void;
  pathname?: string;
  setFilters?: (filters: any) => void; // FilterContent için gerekli
}

export const PollsBottomSheetContent = ({
  bottomSheetType,
  bottomSheetPollItem,
  bottomSheetPollItemIsVoted,
  filtersResultGender,
  handleDismiss,
  pathname,
  setFilters,
}: Props) => {
   const [tempFilters, setTempFilters] = useState({
       pollTypes: pollTypes,
       pollGender: genderTypes,
       resultGender: genderTypes,
     });
     const toggleSelection = (
       key: keyof typeof tempFilters,
       value: PollType & Genders
     ) => {
       setTempFilters((prev) => ({
         ...prev,
         [key]: prev[key].includes(value)
           ? prev[key].filter((item) => item !== value)
           : [...prev[key], value],
       }));
     };
  const [openStates, setOpenStates] = useState({
    pollType: false,
    resultGender: false,
    pollGender: false,
  });
  const toggleState = (key: keyof typeof openStates) => {
    setOpenStates(
      (prev) =>
        Object.fromEntries(
          Object.keys(prev).map((k) => [k, k === key ? !prev[key] : false])
        ) as typeof openStates
    );
  };
  return useMemo(() => {
    switch (bottomSheetType) {
      case BottomSheetType.Filter:
        return (
          <FilterContent
            hasPollbyGenderFilter={pathname !== hookPathnames.profile}
            filters={tempFilters}
            toggleSelection={toggleSelection}
            toggleState={toggleState}
            openStates={openStates}
            onPressButton={() => {
              if (setFilters) setFilters(tempFilters);
              handleDismiss();
            }}
          />
        );
      case BottomSheetType.PollSettings:
        return (
          <SettingsContent
            bottomSheetPollItem={bottomSheetPollItem}
            handleDismiss={handleDismiss}
            bottomSheetPollItemIsVoted={bottomSheetPollItemIsVoted}
          />
        );
      case BottomSheetType.Message:
        return (
          <MessageContent
            bottomSheetPollItem={bottomSheetPollItem}
            handleDismiss={handleDismiss}
            isVoted={bottomSheetPollItemIsVoted}
          />
        );
      case BottomSheetType.Comment:
        return (
          <CommentContent
            bottomSheetPollItem={bottomSheetPollItem}
            handleDismiss={handleDismiss}
            isVoted={bottomSheetPollItemIsVoted}
          />
        );
      case BottomSheetType.Result:
        switch (bottomSheetPollItem?.pollType) {
          case PollType.HotOrNot:
            return (
              <ResultHotOrNot
                item={bottomSheetPollItem}
                isVoted={bottomSheetPollItemIsVoted}
                handleDismiss={handleDismiss}
                resultGender={filtersResultGender}
              />
            );
          case PollType.BestPiece:
            return (
              <ResultBestPiece
                item={bottomSheetPollItem}
                isVoted={bottomSheetPollItemIsVoted}
                handleDismiss={handleDismiss}
                resultGender={filtersResultGender}
              />
            );
          case PollType.RateIt:
            return (
              <ResultRateIt
                item={bottomSheetPollItem}
                isVoted={bottomSheetPollItemIsVoted}
                handleDismiss={handleDismiss}
                resultGender={filtersResultGender}
              />
            );
          case PollType.Competition:
            return (
              <ResultCompetition
                item={bottomSheetPollItem}
                isVoted={bottomSheetPollItemIsVoted}
                handleDismiss={handleDismiss}
                resultGender={filtersResultGender}
              />
            );
          default:
            return null;
        }
      default:
        return null;
    }
  }, [
    bottomSheetType,
    bottomSheetPollItem,
    bottomSheetPollItemIsVoted,
    filtersResultGender,
    tempFilters,
    toggleSelection,
    handleDismiss,
    pathname,
    setFilters,
  ]);
};
