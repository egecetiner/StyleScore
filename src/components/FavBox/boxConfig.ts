import { PollType } from '@/utils/types';
import { styles } from './FavBox.styles';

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
    return {
        [PollType.HotOrNot]: {
            image: require('@/assets/images/best-hot.png'),
            title: 'Best of\nHot or Not',
            headerTitle: 'Best of Hot or Not',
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
            title: 'Star Pieces',
            headerTitle: 'Star Pieces',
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
            title: 'Top Rated',
            headerTitle: 'Top Rated',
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
            title: 'Competition\nWinners',
            headerTitle: 'Competition Winners',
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
