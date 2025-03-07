import { Animated } from "react-native";

export const animatePosition = (target: number, animatedValue: Animated.Value) => {
    Animated.timing(animatedValue, {
        toValue: target,
        duration: 500,
        useNativeDriver: false,
    }).start();
};

