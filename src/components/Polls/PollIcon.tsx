import { PollType } from "@/utils/types";
import BestPieceIcon from "@/assets/icons/best-piece-add.svg";
import HotOrNotIcon from "@/assets/icons/hot-or-not.svg";
import TopRatedIcon from "@/assets/icons/rate-it-add.svg";
import CompetitionIcon from "@/assets/icons/competition-add.svg";
import { useThemeColor } from "@/hooks/useThemeColor";

const PollIcon: React.FC<{ pollType: PollType }> = ({ pollType }) => {
  const textColor = useThemeColor("text");
  const icons = {
    [PollType.HotOrNot]: (
      <HotOrNotIcon width={20} height={20} color={textColor} />
    ),
    [PollType.BestPiece]: (
      <BestPieceIcon width={20} height={20} color={textColor} />
    ),
    [PollType.RateIt]: (
      <TopRatedIcon width={20} height={20} color={textColor} />
    ),
    [PollType.Competition]: (
      <CompetitionIcon width={20} height={20} color={textColor} />
    ),
  };
  return icons[pollType] || null;
};

export default PollIcon;
