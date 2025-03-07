import BestPieceIcon from '@/assets/icons/best-piece.svg';
import GenderSelection from '@/components/GenderSelection';
import TitleContainer from '@/components/TitleContainer';
import { BestPieceProps, Genders } from '@/utils/types';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Animated, Dimensions, Platform } from 'react-native';
import { styles } from './BestPiece.styles';
import PollChoice from './PollChoice';
import { updatePosition } from '@/utils/scripts/updatePosition';
import * as Haptics from 'expo-haptics';
import MediaContainer from '@/components/MediaContainer';
import { useThemeColor } from '@/hooks/useThemeColor';

const BestPiece = ({ item, isVisible, isVoteRequired }: BestPieceProps) => {
    const { width } = Dimensions.get('window');
    const borderColor = useThemeColor('borderColor');
    const componentWidth = useMemo(() => (width - 48) / 2, [width]);
    const pollChoiceCount = item.medias.length;

    const [voteData, setVoteData] = useState(() => ({
        percentages: Array(pollChoiceCount).fill('0'),
        positions: Array(pollChoiceCount).fill(componentWidth),
    }));

    const [selectedGender, setSelectedGender] = useState<string[]>([]);
    const [isVoted, setIsVoted] = useState(false);

    const positionAnims = useMemo(
        () =>
            new Array(pollChoiceCount)
                .fill(null)
                .map(() => new Animated.Value(componentWidth)),
        [componentWidth, pollChoiceCount]
    );

    useEffect(() => {
        voteData.positions.forEach((position, index) => {
            updatePosition(position, positionAnims[index]);
        });
    }, [voteData.positions, positionAnims]);

    useEffect(() => {
        if (!isVoteRequired) {
            setIsVoted(true);
            setSelectedGender([Genders.All]);
            calculateVotes([Genders.All]);
        }
    }, [isVoteRequired]);

    const calculateVotes = useCallback(
        (gender: string[]) => {
            const pollChoiceCount = item.medias.length;
            const allKeys = ['first', 'second', 'third', 'fourth'];
            const relevantKeys = allKeys.slice(0, pollChoiceCount);

            const totals = new Array(pollChoiceCount).fill(0);

            if (gender[0] === Genders.All) {
                for (let i = 0; i < pollChoiceCount; i++) {
                    const key = relevantKeys[i];
                    // @ts-ignore: Unreachable code error
                    totals[i] = item.votes[key].all / item.votes.all;
                }
            } else {
                for (let i = 0; i < pollChoiceCount; i++) {
                    const key = relevantKeys[i];
                    gender.forEach((genderType) => {
                        // @ts-ignore: Unreachable code error
                        totals[i] += item.votes[key][genderType] / item.votes.all;
                    });
                }
            }

            const percentages = totals.map((total) => (total * 100).toFixed(0));
            const positions = totals.map(
                (total) => componentWidth - componentWidth * total
            );

            setVoteData({ percentages, positions });
        },
        [item.votes, componentWidth]
    );

    const handleVote = useCallback(() => {
        if (Platform.OS === 'ios' && !isVoted) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        setIsVoted(true);
        setSelectedGender([Genders.All]);
        calculateVotes([Genders.All]);
    }, [calculateVotes, isVoted]);

    const handleGenderSelection = useCallback(
        (gender: string[]) => {
            setSelectedGender(gender);
            calculateVotes(gender);
        },
        [calculateVotes]
    );

    const renderPollChoice = useCallback(
        (index: number) => (
            <PollChoice
                index={index}
                key={index}
                percentage={voteData.percentages[index]}
                positionAnim={positionAnims[index]}
                text={`Picture#${index + 1}`}
                isVoted={isVoted}
                handleVote={handleVote}
                style={
                    [{ width: componentWidth }, index % 2 === 0
                        ? styles.pollChoiceContainerLeft
                        : styles.pollChoiceContainerRight]
                }
            />
        ),
        [voteData.percentages, positionAnims, isVoted, handleVote, componentWidth]
    );

    const chunkedIndices = useMemo(() => {
        const indices = [...Array(pollChoiceCount).keys()];
        const chunks: number[][] = [];
        for (let i = 0; i < indices.length; i += 2) {
            chunks.push(indices.slice(i, i + 2));
        }
        return chunks;
    }, [pollChoiceCount]);

    return (
        <View style={[styles.pollContainer, { borderColor }]}>
            <TitleContainer title={item.title} icon={BestPieceIcon} hasThreeDot={isVoteRequired} />
            <MediaContainer isVisible={isVisible} medias={item.medias} />
            {chunkedIndices.map((chunk, chunkIndex) => (
                <View
                    key={chunkIndex}
                    style={[
                        styles.choiceContainer,
                        chunkIndex === 0 ? styles.choiceContainerTop : styles.choiceContainerBottom,
                    ]}
                >
                    {chunk.map(renderPollChoice)}
                </View>
            ))}
                     <GenderSelection
                selectedGender={selectedGender}
                setSelectedGender={handleGenderSelection}
                isVoted={isVoted}
            />
        </View>
    );
};

export default BestPiece;
