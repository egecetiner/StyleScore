import { View, Text, Animated, Platform } from 'react-native';
import RateItIcon from '@/assets/icons/rate-it.svg';
import GenderSelection from '@/components/GenderSelection';
import { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import ProgressChart from '../ProgressChart';
import { FavRateItProps, Genders } from '@/utils/types';
import { styles } from './RateIt.styles';
import TitleContainer from '@/components/TitleContainer';
import MediaContainer from '@/components/MediaContainer';
import React from 'react';
import { useThemeColor } from '@/hooks/useThemeColor';

const FavRateIt = ({ item, isVisible }: FavRateItProps) => {
    const [selectedGender, setSelectedGender] = useState<string[]>([Genders.All]);
    const [score, setScore] = useState(0);
 const text = useThemeColor("text");
    const calculateVotes = useCallback(
        (gender: string[]) => {
            const totalScore = gender.includes(Genders.All)
                ? item.votes.all.totalScore
                : gender.reduce(
                    (acc, genderItem) => acc + item.votes[genderItem].totalScore,
                    0
                );

            const totalVotes = gender.includes(Genders.All)
                ? item.votes.all.totalVotes
                : gender.reduce(
                    (acc, genderItem) => acc + item.votes[genderItem].totalVotes,
                    0
                );

            setScore(totalVotes ? totalScore / totalVotes : 0);
        },
        [item.votes]
    );

    useEffect(() => {
        calculateVotes([Genders.All]);
    }, [calculateVotes]);

    const genderSelectionHandler = useCallback(
        (gender: string[]) => {
            setSelectedGender(gender);
            calculateVotes(gender);
        },
        [calculateVotes]
    );

    const memoizedProgressChart = useMemo(
        () => <ProgressChart score={score} isVoted={true} />, [score]
    );

    return (
        <View style={styles.pollContainer}>
            <TitleContainer icon={RateItIcon} title={item.title} hasThreeDot={false} />
            <MediaContainer
                isVoted={true}
                isVisible={isVisible}
                medias={item.medias}
            />

            <View style={styles.rowContainer}>
                <GenderSelection
                    selectedGender={selectedGender}
                    setSelectedGender={genderSelectionHandler}
                    isVoted={true}
                />
                <View style={[styles.scoreContainer, { marginTop: 16 }]}>
        <Text style={[styles.scoreText, { color: text }]}>Score</Text>
                    {memoizedProgressChart}
                </View>
            </View>
        </View>
    );
};

export default React.memo(FavRateIt);
