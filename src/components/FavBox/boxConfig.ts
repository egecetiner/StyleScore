import { PollType } from '@/utils/types';
import { styles } from './FavBox.styles';
import { useTranslation } from 'react-i18next';

export function getBoxConfig({
    hotFav,
    bestFav,
    rateFav,
    competitionFav,
}: {
    hotFav: string;
    bestFav: string;
    rateFav: string;
    competitionFav: string;
}) {
    const { t } = useTranslation();
    return {
        [PollType.HotOrNot]: {
            image: require('@/assets/images/best-hot.png'),
            title: t("bestOfHotOrNotWrapped"),
            headerTitle: t("bestOfHotOrNot"),
            styles: {
                box: {
                    ...styles.boxHot,
                    backgroundColor: hotFav,
                },
                image: styles.imageHot,
            },
        },
        [PollType.BestPiece]: {
            image: require('@/assets/images/star-pieces.png'),
            title: t("starPieces"),
            headerTitle: t("starPieces"),
            styles: {
                box: {
                    ...styles.boxPiece,
                    backgroundColor: bestFav,
                },
                image: styles.imageStar,
            },
        },
        [PollType.RateIt]: {
            image: require('@/assets/images/top-rated.png'),
            title: t("topRated"),
            headerTitle:  t("topRated"),
            styles: {
                box: {
                    ...styles.boxRate,
                    backgroundColor: rateFav,
                },
                image: styles.imageRate,
            },
        },
        [PollType.Competition]: {
            image: require('@/assets/images/competition-winners.png'),
            title: t("competitionWinnersWrapped"),
            headerTitle: t("competitionWinners"),
            styles: {
                box: {
                    ...styles.boxCompetition,
                    backgroundColor: competitionFav,
                },
                image: styles.imageCompetition,
            },
        },
    };
}
