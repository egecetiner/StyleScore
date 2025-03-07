import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    View,
    Animated,
    Dimensions,
    FlatList,
} from 'react-native';
import CompetitionIcon from '@/assets/icons/competition.svg';
import SilverMedal from '@/assets/icons/silver-medal.svg';
import BronzMedal from '@/assets/icons/bronze-medal.svg';
import GoldMedal from '@/assets/icons/gold-medal.svg';
import Winner from '@/assets/icons/winner.svg';
import GenderSelection from '@/components/GenderSelection';
import TitleContainer from '../TitleContainer';
import { styles } from './Competition.styles';
import { updatePosition } from '@/utils/scripts/updatePosition';
import { FavCompetitionProps, Genders } from '@/utils/types';
import MediaContainer from '../MediaContainer';
import React from 'react';

const FavCompetition = ({ item, isVisible }: FavCompetitionProps) => {
    const { width } = Dimensions.get('window');
    const componentWidth = useMemo(() => (width - 56) / 4, [width]);

    const [selectedGender, setSelectedGender] = useState<string[]>([]);
    const [data, setData] = useState(['Picture#1', 'Picture#2', 'Picture#3', 'Picture#4']);
    const [voteData, setVoteData] = useState(() => {
        return {
            percentages: Array(4).fill("0"),
            positions: Array(4).fill(componentWidth),
        };
    });

    useEffect(() => {
        setSelectedGender([Genders.All]);
        calculateVotes([Genders.All]);
    }, []);

    const positionAnims = useMemo(
        () => Array(4).fill(null).map(() => new Animated.Value(componentWidth)),
        [componentWidth]
    );

    useEffect(() => {
        voteData.positions.forEach((pos, index) => updatePosition(pos, positionAnims[index]));
    }, [voteData.positions, positionAnims]);

    const calculateVotes = useCallback(
        (gender: Array<string>) => {
            const sampleData = ['Picture#1', 'Picture#2', 'Picture#3', 'Picture#4']
            const totalVotes = gender[0] === Genders.All
                ? item.votes.all
                : gender.reduce(
                    (acc, gen) => {
                        acc.first += item.votes[gen].first;
                        acc.second += item.votes[gen].second;
                        acc.third += item.votes[gen].third;
                        acc.fourth += item.votes[gen].fourth;
                        return acc;
                    },
                    { first: 0, second: 0, third: 0, fourth: 0 }
                );

            const percentages = [
                totalVotes.first / item.votes.all.total,
                totalVotes.second / item.votes.all.total,
                totalVotes.third / item.votes.all.total,
                totalVotes.fourth / item.votes.all.total,
            ].map((p) => parseFloat((p * 100).toFixed(0)));

            const combined = percentages.map((percentage, index) => ({
                percentage,
                label: sampleData[index],
                position: componentWidth - (componentWidth * percentage / 100),
            }));

            const combinedSort = combined.sort((a, b) => b.percentage - a.percentage);
            const sortedPercentages = combinedSort.map((item) => item.percentage);
            const sortedData = combinedSort.map((item) => item.label);
            const sortedPositions = combinedSort.map((item) => item.position);

            setVoteData({ percentages: sortedPercentages, positions: sortedPositions });
            setData(sortedData);
        },
        [item.votes, componentWidth, data]
    );


    const renderItem = useCallback(
        ({ item, index }: { item: string, index: number }) => {
            const percentage = voteData.percentages[index];
            const positionAnim = positionAnims[index];

            return (
                <PollChoice
                    item={item}
                    onDragStart={() => { }}
                    onDragEnd={() => { }}
                    isVoted={true}
                    componentWidth={componentWidth}
                    positionAnim={positionAnim}
                    percentage={percentage}
                    setScrollEnabled={() => { }}

                />
            );
        },
        [componentWidth, positionAnims, voteData.percentages, data]
    );


    return (
        <View style={styles.pollContainer}>
            <TitleContainer icon={CompetitionIcon} title={`Congrats ${data[0]}!`} hasThreeDot={false} />
            <MediaContainer
                isVisible={isVisible}
                medias={item.medias} />
            <GenderSelection
                selectedGender={selectedGender}
                setSelectedGender={(gender) => {
                    setSelectedGender(gender);
                    calculateVotes(gender);
                }}
                isVoted={true}
            />
            <View style={styles.medals}>
                <Winner />
                <GoldMedal />
                <SilverMedal />
                <BronzMedal />
            </View>
            <FlatList
                style={styles.listStyle}
                horizontal
                data={data}
                keyExtractor={(item) => item}
                renderItem={renderItem}
                scrollEnabled={false}
            />
            <View style={styles.genderAndVoteContainer}>
                <GenderSelection
                    selectedGender={selectedGender}
                    setSelectedGender={(gender) => {
                        setSelectedGender(gender);
                        calculateVotes(gender);
                    }}
                    isVoted={true}
                />

            </View>
        </View>
    );
};

export default React.memo(FavCompetition);
