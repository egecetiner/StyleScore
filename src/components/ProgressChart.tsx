import { useThemeColor } from '@/hooks/useThemeColor';
import { useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import Animated, { useSharedValue, useDerivedValue, useAnimatedProps, withTiming, cancelAnimation } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const ProgressChart = ({ score, isVoted, isVoteRequired }: { score: number, isVoted: boolean, isVoteRequired?: boolean}) => {
    const strokeWidth = 4;
    const radius = useMemo(() => (58 - strokeWidth) / 2, [strokeWidth]);
    const circumference = useMemo(() => 2 * Math.PI * radius, [radius]);
    const progress = useMemo(() => (isVoted ? score / 10 : 0), [isVoted, score]);

    const animatedValue = useSharedValue(isVoteRequired ? 0 : progress);
    const [showPoint, setShowPoint] = useState(false);

    const pollChoiceBackground = useThemeColor('pollChoiceBackground');
    const rateLayout = useThemeColor('rateLayoutColor');

    useEffect(() => {
        if (isVoteRequired) {
            animatedValue.value = withTiming(progress, { duration: 500 });

            if (isVoted && !showPoint) {
                const timeout = setTimeout(() => setShowPoint(true), 500);
                return () => clearTimeout(timeout);
            }

            return () => {
                cancelAnimation(animatedValue);
            };
        } else {
            setShowPoint(isVoted);
        }
    }, [isVoted, progress, isVoteRequired, animatedValue, showPoint]);

    const strokeDashoffset = useDerivedValue(() => {
        return circumference - animatedValue.value * circumference;
    });

    const animatedProps = useAnimatedProps(() => ({
        strokeDashoffset: strokeDashoffset.value,
    }));

    return (
        <View style={styles.container}>
            <View style={[styles.pointContainer, { backgroundColor: pollChoiceBackground }]}>
                {isVoted && showPoint && (
                    <Text style={[styles.point, { color: rateLayout }]}>{score.toFixed(1)}</Text>
                )}
            </View>
            <Svg height={58} width={58}>
                <Circle
                    cx="29"
                    cy="29"
                    r={radius}
                    stroke={pollChoiceBackground}
                    strokeWidth={strokeWidth}
                    fill="none"
                />
                {isVoteRequired ? (
                    <AnimatedCircle
                        cx="29"
                        cy="29"
                        r={radius}
                        stroke={rateLayout}
                        strokeWidth={strokeWidth}
                        fill="none"
                        strokeDasharray={`${circumference} ${circumference}`}
                        animatedProps={animatedProps}
                        strokeLinecap="butt"
                        transform="rotate(-90 29 29)"
                    />
                ) : (
                    <Circle
                        cx="29"
                        cy="29"
                        r={radius}
                        stroke={rateLayout}
                        strokeWidth={strokeWidth}
                        fill="none"
                        strokeDasharray={`${circumference * progress} ${circumference}`}
                        strokeLinecap="butt"
                        transform="rotate(-90 29 29)"
                    />
                )}
            </Svg>
        </View>
    );
};

export default ProgressChart;

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center'
    },
    pointContainer: {
        position: "absolute",
        width: 40,
        height: 40,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        borderRadius: 100
    },
    point: {
        fontSize: 14,
        fontWeight: "bold",
        fontFamily: "ibmplexsans-bold",
    }
});
