import {
  BestPiecePoll,
  CompetitionPoll,
  HotOrNotPoll,
  PollItemProps,
  PollType,
  RateItPoll,
} from "@/utils/types";
import { FC, memo } from "react";
import HotOrNot from "../HotOrNot";
import BestPiece from "../BestPiece";
import RateIt from "../RateIt";
import Competition from "../Competition";
import { usePathname } from "expo-router";

const PollItem: FC<PollItemProps> = memo(
  ({
    item,
    visibleItemIds,
    isVoteRequired,
    pathname,
    openBottomSheet,
    resultGender,
  }) => {
    const actualPathName = usePathname();
    const isVisible =
      visibleItemIds?.includes(item.id) && pathname === actualPathName;

    switch (item.pollType) {
      case PollType.HotOrNot:
        return (
          <HotOrNot
            item={item as HotOrNotPoll}
            isVisible={isVisible}
            isVoteRequired={isVoteRequired}
            openBottomSheet={openBottomSheet}
            resultGender={resultGender}
          />
        );
      case PollType.BestPiece:
        return (
          <BestPiece
            item={item as BestPiecePoll}
            isVisible={isVisible}
            isVoteRequired={isVoteRequired}
            openBottomSheet={openBottomSheet}
            resultGender={resultGender}
          />
        );
      case PollType.RateIt:
        return (
          <RateIt
            item={item as RateItPoll}
            isVisible={isVisible}
            openBottomSheet={openBottomSheet}
            resultGender={resultGender}
            isVoteRequired={isVoteRequired}
          />
        );
      case PollType.Competition:
        return (
          <Competition
            item={item as CompetitionPoll}
            isVisible={isVisible}
            openBottomSheet={openBottomSheet}
            resultGender={resultGender}
            isVoteRequired={isVoteRequired}
          />
        );
      default:
        return null;
    }
  },
  (prevProps: any, nextProps: any) =>
    prevProps.visibleItemIds === nextProps.visibleItemIds &&
    prevProps.pathname === nextProps.pathname &&
    prevProps.item.id === nextProps.item.id &&
    prevProps.isVoteRequired === nextProps.isVoteRequired &&
    prevProps.resultGender === nextProps.resultGender
);

export default PollItem;
