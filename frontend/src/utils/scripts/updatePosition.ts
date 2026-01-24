import { Animated } from "react-native";

const animatePosition = (target: number, animatedValue: Animated.Value) => {
  Animated.timing(animatedValue, {
    toValue: target,
    duration: 500,
    useNativeDriver: false,
  }).start();
};

export const updatePosition = (
  targetPosition: number,
  animValue: Animated.Value | undefined
) => {
  // Guard against undefined animValue
  if (!animValue) {
    return;
  }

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

