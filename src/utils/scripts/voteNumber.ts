import {
  BestPiecePoll,
  CompetitionPoll,
  Genders,
  HotOrNotPoll,
  RateItPoll,
} from "../types";

export const voteNumberRateIt = (item: RateItPoll, gender: string) => {
  switch (gender) {
    case Genders.All:
      return item.votes.all.totalVotes;
    case Genders.Men:
      return item.votes.men.totalVotes;
    case Genders.Women:
      return item.votes.women.totalVotes;
    default:
      return item.votes.all.totalVotes;
  }
};

export const voteNumberHotorNot = (item: HotOrNotPoll, genders: string[]) => {
  return genders.reduce((total, gender) => {
    switch (gender) {
      case Genders.Men:
        return total + (item.votes.hot.men + item.votes.not.men);
      case Genders.Women:
        return total + (item.votes.hot.women + item.votes.not.women);
      case Genders.Others:
        return total + (item.votes.hot.others + item.votes.not.others);
      case Genders.Nonbinary:
        return total + (item.votes.hot.nonbinary + item.votes.not.nonbinary);
      default:
        return total;
    }
  }, 0);
};


export const voteNumberBestPiece = (item: BestPiecePoll, gender: string) => {
  switch (gender) {
    case Genders.All:
      return item.votes.all;
    case Genders.Men:
      return (
        item.votes.first?.men +
        item.votes.second?.men +
        item.votes.third?.men +
        item.votes.fourth?.men
      );
    case Genders.Women:
      return (
        item.votes.first?.women +
        item.votes.second?.women +
        item.votes.third?.women +
        item.votes.fourth?.women
      );
    default:
      return item.votes.all;
  }
};

export const voteNumberCompetition = (
  item: CompetitionPoll,
  gender: string
) => {
  switch (gender) {
    case Genders.All:
      return item.votes.all.count;
    case Genders.Men:
      return item.votes.men.count;
    case Genders.Women:
      return item.votes.women.count;
    default:
      return item.votes.all.count;
  }
};
