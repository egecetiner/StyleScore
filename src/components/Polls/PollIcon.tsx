import { PollType } from "@/utils/types";
import BestPieceBorderIcon from "@/assets/icons/best-piece-border.svg";
import HotOrNotIcon from "@/assets/icons/hot-or-not.svg";
import HotOrNotBorderIcon from "@/assets/icons/hot-or-not-border.svg";
import CompetitionBorderIcon from "@/assets/icons/competition-border.svg";
import BestPieceIcon from "@/assets/icons/best-piece.svg";
import CompetitionIcon from "@/assets/icons/competition.svg";
import RateItBorderIcon from "@/assets/icons/rate-it-border.svg";
import RateItIcon from "@/assets/icons/rate-it.svg";
import { useThemeContext } from "@/context/ThemeContext";

const PollIcon: React.FC<{ pollType: PollType, size: number }> = ({ pollType, size }) => {
  const { colorScheme } = useThemeContext();
  const isDarkMode = colorScheme === "dark";
  const icons = {
    [PollType.HotOrNot]: isDarkMode ? <HotOrNotIcon width={size} height={size} /> : <HotOrNotBorderIcon width={size} height={size} />,
    [PollType.BestPiece]: isDarkMode ? <BestPieceIcon width={size} height={size} /> : <BestPieceBorderIcon width={size} height={size} />,
    [PollType.RateIt]: isDarkMode ? (
      <RateItIcon width={size} height={size} />
    ) : (
      <RateItBorderIcon width={size} height={size} />
    ),
    [PollType.Competition]: isDarkMode ? <CompetitionIcon width={size} height={size} /> : <CompetitionBorderIcon width={size} height={size} />,
  };
  return icons[pollType] || null;
};

export default PollIcon;
