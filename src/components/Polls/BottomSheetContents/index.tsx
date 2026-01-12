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
  handleDismiss: () => void;
  pathname?: string;
  setFilters?: (filters: any) => void;
  filters?: any
}

export const PollsBottomSheetContent = ({
  bottomSheetType,
  bottomSheetPollItem,
  bottomSheetPollItemIsVoted,
  handleDismiss,
  pathname,
  setFilters,
  filters,
}: Props) => {


  return useMemo(() => {
    switch (bottomSheetType) {
      case BottomSheetType.Filter:
        return (
          <FilterContent
            filters={filters}
            onPressButton={() => {
              if (setFilters) setFilters(filters);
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
                resultGender={filters?.resultGender}
              />
            );
          case PollType.BestPiece:
            return (
              <ResultBestPiece
                item={bottomSheetPollItem}
                isVoted={bottomSheetPollItemIsVoted}
                handleDismiss={handleDismiss}
                resultGender={filters?.resultGender}
              />
            );
          case PollType.RateIt:
            return (
              <ResultRateIt
                item={bottomSheetPollItem}
                isVoted={bottomSheetPollItemIsVoted}
                handleDismiss={handleDismiss}
                resultGender={filters?.resultGender}
              />
            );
          case PollType.Competition:
            return (
              <ResultCompetition
                item={bottomSheetPollItem}
                isVoted={bottomSheetPollItemIsVoted}
                handleDismiss={handleDismiss}
                resultGender={filters?.resultGender}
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
    filters,
    handleDismiss,
    pathname,
    setFilters,
  ]);
};
