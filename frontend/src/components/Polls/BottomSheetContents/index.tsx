import React, { useMemo } from "react";
import { BottomSheetSettingsType, BottomSheetType, Poll, PollType } from "@/utils/types";
import FilterContent from "./FilterContent";
import SettingsContent from "./SettingsContent";
import CommentContent from "./CommentContent";
import ResultHotOrNot from "./ResultContents/ResultHotOrNot";
import ResultBestPiece from "./ResultContents/ResultBestPiece";
import ResultRateIt from "./ResultContents/ResultRateIt";
import ResultCompetition from "./ResultContents/ResultCompetition";
import GoProfileContent from "./GoProfileContent";

interface Props {
  bottomSheetType: BottomSheetType | "";
  bottomSheetPollItem?: Poll;
  bottomSheetPollItemIsVoted: boolean;
  handleDismiss: () => void;
  forceResize?: () => void;
  pathname?: string;
  setFilters?: (filters: any) => void;
  filters?: any;
  onPollUpdate?: (updatedPoll: Poll) => void;
}

const PollsBottomSheetContentInner = ({
  bottomSheetType,
  bottomSheetPollItem,
  bottomSheetPollItemIsVoted,
  handleDismiss,
  setFilters,
  filters,
  onPollUpdate,
}: Props) => {
  return useMemo(() => {
    switch (bottomSheetType) {
      case BottomSheetType.Filter:
        return (
          <FilterContent
            filters={filters}
            onPressButton={(newFilters: any) => {
              if (setFilters) setFilters(newFilters);
              handleDismiss();
            }}
          />
        );
      case BottomSheetType.PollSettings:
        return (
          <SettingsContent
            type={BottomSheetSettingsType.Poll}
            handleDismiss={handleDismiss}
            pollItem={bottomSheetPollItem}
            onPollUpdate={onPollUpdate}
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
      case BottomSheetType.GoProfile:
        return (
          <GoProfileContent
            handleDismiss={handleDismiss}
            bottomSheetPollItem={bottomSheetPollItem}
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
    onPollUpdate,
    setFilters,
  ]);
};

// Custom comparator for memo
const arePropsEqual = (prevProps: Props, nextProps: Props) => {
  return (
    prevProps.bottomSheetType === nextProps.bottomSheetType &&
    prevProps.bottomSheetPollItem?.id === nextProps.bottomSheetPollItem?.id &&
    prevProps.bottomSheetPollItemIsVoted === nextProps.bottomSheetPollItemIsVoted &&
    prevProps.handleDismiss === nextProps.handleDismiss &&
    prevProps.setFilters === nextProps.setFilters &&
    prevProps.onPollUpdate === nextProps.onPollUpdate &&
    prevProps.filters === nextProps.filters
  );
};

export const PollsBottomSheetContent = React.memo(PollsBottomSheetContentInner, arePropsEqual);
