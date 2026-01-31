import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming,
    Easing,
} from 'react-native-reanimated';
import Icon from '../../assets/icons/icon.svg';

const PULSE_DURATION = 250;

export const CustomLoader = () => {
    const scale = useSharedValue(1);

    useEffect(() => {
        // Pulse animation: scale up/down and fade in/out slightly
        // "Yanıp sönen pulse" implies blinking/pulsing
        scale.value = withRepeat(
            withSequence(
                withTiming(1.2, { duration: PULSE_DURATION, easing: Easing.inOut(Easing.ease) }),
                withTiming(1, { duration: PULSE_DURATION, easing: Easing.inOut(Easing.ease) })
            ),
            -1,
            true // Reverse -> 1 -> 1.2 -> 1 ...
        );
    }, []);

    const animatedStyle = useAnimatedStyle(() => {
        return {
            transform: [{ scale: scale.value }],
        };
    });

    return (
        <View style={styles.container}>
            <Animated.View style={animatedStyle}>
                {/* Render the imported SVG */}
                <Icon width={120} height={120} />
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
