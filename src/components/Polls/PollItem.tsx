import {
  BestPiecePoll,
  CompetitionPoll,
  HotOrNotPoll,
  PollItemProps,
  PollType,
  RateItPoll,
} from "@/utils/types";
import { FC } from "react";
import HotOrNot from "../HotOrNot";
import BestPiece from "../BestPiece";
import RateIt from "../RateIt";
import Competition from "../Competition";
import FavRateIt from "../RateIt/FavRateIt";
import FavCompetition from "../Competition/FavCompetition";

const PollItem: FC<PollItemProps> = ({
  item,
  visibleItemIds,
  pathname,
  isVoteRequired,
}) => {
  const isVisible = visibleItemIds.includes(item.id) && pathname === "/";

  switch (item.pollType) {
    case PollType.HotOrNot:
      return (
        <HotOrNot
          item={item as HotOrNotPoll}
          isVisible={isVisible}
          isVoteRequired={isVoteRequired}
        />
      );
    case PollType.BestPiece:
      return (
        <BestPiece
          item={item as BestPiecePoll}
          isVisible={isVisible}
          isVoteRequired={isVoteRequired}
        />
      );
    case PollType.RateIt:
      return isVoteRequired ? (
        <RateIt item={item as RateItPoll} isVisible={isVisible} />
      ) : (
        <FavRateIt item={item} isVisible={isVisible} />
      );
    case PollType.Competition:
      return isVoteRequired ? (
        <Competition item={item as CompetitionPoll} isVisible={isVisible} />
      ) : (
        <FavCompetition item={item} isVisible={isVisible} />
      );
    default:
      return null;
  }
};

export default PollItem;
