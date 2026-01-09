import { useMemo } from "react";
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

interface Props {
  bottomSheetType: BottomSheetType | "";
  bottomSheetPollItem?: Poll;
  bottomSheetPollItemIsVoted: boolean;
  filtersResultGender: string[];
  tempFilters: any;
  toggleSelection: (key: "resultGender" | "pollGender" | "pollTypes", value: PollType & Genders) => void
  toggleState: (key: "resultGender" | "pollGender" | "pollType") => void
  openStates: any;
  handleDismiss: () => void;
  pathname: string;
  setFilters?: (filters: any) => void; // FilterContent için gerekli
}

export const PollsBottomSheetContent = ({
  bottomSheetType,
  bottomSheetPollItem,
  bottomSheetPollItemIsVoted,
  filtersResultGender,
  tempFilters,
  toggleSelection,
  toggleState,
  openStates,
  handleDismiss,
  pathname,
  setFilters,
}: Props) => {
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
    toggleState,
    openStates,
    handleDismiss,
    pathname,
    setFilters,
  ]);
};
