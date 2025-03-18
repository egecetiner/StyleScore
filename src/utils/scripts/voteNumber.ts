import {
  BestPiecePoll,
  CompetitionPoll,
  Genders,
  HotOrNotPoll,
  RateItPoll,
} from "../types";

export const voteNumberRateIt = (item: RateItPoll, genders: string[]) => {
  return genders.reduce((total, gender) => {
    return total + (item.votes[gender]?.totalVotes || 0);
  }, 0);
};

export const voteNumberHotorNot = (item: HotOrNotPoll, genders: string[]) => {
  return genders.reduce((total, gender) => {
    switch (gender) {
      case Genders.Men:
        return total + ((item.votes.hot.men ?? 0) + (item.votes.not.men ?? 0));
      case Genders.Women:
        return (
          total + ((item.votes.hot.women ?? 0) + (item.votes.not.women ?? 0))
        );
      case Genders.Others:
        return (
          total + ((item.votes.hot.others ?? 0) + (item.votes.not.others ?? 0))
        );
      case Genders.Nonbinary:
        return (
          total +
          ((item.votes.hot.nonbinary ?? 0) + (item.votes.not.nonbinary ?? 0))
        );
      default:
        return total;
    }
  }, 0);
};

export const voteNumberBestPiece = (item: BestPiecePoll, genders: string[]) => {
  return genders.reduce((total, gender) => {
    switch (gender) {
      case Genders.Men:
        return (
          total +
          ((item.votes.first?.men ?? 0) +
            (item.votes.second?.men ?? 0) +
            (item.votes.third?.men ?? 0) +
            (item.votes.fourth?.men ?? 0))
        );
      case Genders.Women:
        return (
          total +
          ((item.votes.first?.women ?? 0) +
            (item.votes.second?.women ?? 0) +
            (item.votes.third?.women ?? 0) +
            (item.votes.fourth?.women ?? 0))
        );
      case Genders.Others:
        return (
          total +
          ((item.votes.first?.others ?? 0) +
            (item.votes.second?.others ?? 0) +
            (item.votes.third?.others ?? 0) +
            (item.votes.fourth?.others ?? 0))
        );
      case Genders.Nonbinary:
        return (
          total +
          ((item.votes.first?.nonbinary ?? 0) +
            (item.votes.second?.nonbinary ?? 0) +
            (item.votes.third?.nonbinary ?? 0) +
            (item.votes.fourth?.nonbinary ?? 0))
        );
      default:
        return total;
    }
  }, 0);
};

export const voteNumberCompetition = (
  item: CompetitionPoll,
  genders: string[]
) => {
  return genders.reduce((total, gender) => {
    switch (gender) {
      case Genders.Men:
        return total + (item.votes.men?.count ?? 0);
      case Genders.Women:
        return total + (item.votes.women?.count ?? 0);
      case Genders.Others:
        return total + (item.votes.others?.count ?? 0);
      case Genders.Nonbinary:
        return total + (item.votes.nonbinary?.count ?? 0);
      default:
        return total;
    }
  }, 0);
};

