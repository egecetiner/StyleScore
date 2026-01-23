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
  const choiceKeys = ["choice0", "choice1", "choice2", "choice3"] as const;

  // Sum votes across all choices for selected genders
  return choiceKeys.reduce((total, choiceKey) => {
    const choiceVotes = item.votes[choiceKey];
    if (!choiceVotes) return total;

    return total + genders.reduce((sum, gender) => {
      return sum + (choiceVotes[gender] ?? 0);
    }, 0);
  }, 0);
};

export const voteNumberCompetition = (
  item: CompetitionPoll,
  genders: string[]
) => {
  // Sum votes across selected genders
  return genders.reduce((total, gender) => {
    const genVotes = item.votes[gender as keyof typeof item.votes];
    return total + (genVotes?.count ?? 0);
  }, 0);
};
