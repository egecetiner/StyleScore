import { useThemeColor } from '@/hooks/useThemeColor';
import { useEffect, useState, useMemo, memo } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import Animated, { useSharedValue, useDerivedValue, useAnimatedProps, withTiming, cancelAnimation } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// Constants moved outside to prevent recreation
const SIZE = 58;
const CENTER = 29;
const STROKE_WIDTH = 4;
const RADIUS = (SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// Memoized background circle - never re-renders unless color changes
const BackgroundCircle = memo(({ stroke }: { stroke: string }) => (
    <Circle
        cx={CENTER}
        cy={CENTER}
        r={RADIUS}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
        fill="none"
    />
));

BackgroundCircle.displayName = 'BackgroundCircle';

// Memoized static progress circle for non-animated case
const StaticProgressCircle = memo(({
    stroke,
    progress
}: {
    stroke: string;
    progress: number;
}) => (
    <Circle
        cx={CENTER}
        cy={CENTER}
        r={RADIUS}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
        fill="none"
        strokeDasharray={`${CIRCUMFERENCE * progress} ${CIRCUMFERENCE}`}
        strokeLinecap="butt"
        transform={`rotate(-90 ${CENTER} ${CENTER})`}
    />
));

StaticProgressCircle.displayName = 'StaticProgressCircle';

const ProgressChart = ({ score, isVoted, isVoteRequired }: { score: number, isVoted: boolean, isVoteRequired?: boolean }) => {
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
        return CIRCUMFERENCE - animatedValue.value * CIRCUMFERENCE;
    });

    const animatedProps = useAnimatedProps(() => ({
        strokeDashoffset: strokeDashoffset.value,
    }));

    // Memoize static strokeDasharray string
    const strokeDasharray = useMemo(() => `${CIRCUMFERENCE} ${CIRCUMFERENCE}`, []);

    // Memoize point container style
    const pointContainerStyle = useMemo(
        () => [styles.pointContainer, { backgroundColor: pollChoiceBackground }],
        [pollChoiceBackground]
    );

    // Memoize point text style  
    const pointStyle = useMemo(
        () => [styles.point, { color: rateLayout }],
        [rateLayout]
    );

    return (
        <View style={styles.container}>
            <View style={pointContainerStyle}>
                {isVoted && showPoint && (
                    <Text style={pointStyle}>{score.toFixed(1)}</Text>
                )}
            </View>
            <Svg height={SIZE} width={SIZE}>
                <BackgroundCircle stroke={pollChoiceBackground} />
                {isVoteRequired ? (
                    <AnimatedCircle
                        cx={CENTER}
                        cy={CENTER}
                        r={RADIUS}
                        stroke={rateLayout}
                        strokeWidth={STROKE_WIDTH}
                        fill="none"
                        strokeDasharray={strokeDasharray}
                        animatedProps={animatedProps}
                        strokeLinecap="butt"
                        transform={`rotate(-90 ${CENTER} ${CENTER})`}
                    />
                ) : (
                    <StaticProgressCircle stroke={rateLayout} progress={progress} />
                )}
            </Svg>
        </View>
    );
};

export default memo(ProgressChart);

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
