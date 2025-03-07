import { Animated } from "react-native";
import { animatePosition } from "./animatePosition";

export const updatePosition = (
    targetPosition: number,
    animValue: Animated.Value,
) => {
    const ANIMATION_THRESHOLD = 0.01; // animasyona treshold koyulabilir
    const currentValue = (animValue as any)._value || 0;

    animValue.stopAnimation(() => {
        if (Math.abs(targetPosition - currentValue) >= ANIMATION_THRESHOLD) {
            animatePosition(targetPosition, animValue);
        } else {
            animValue.setValue(targetPosition);
        }
    });
};


