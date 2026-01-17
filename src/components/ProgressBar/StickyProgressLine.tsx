import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  View,
  StyleSheet,
  Platform,
  UIManager,
  Easing,
} from 'react-native';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useAppContext } from '@/context/AppContext';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface StickyProgressLineProps {
  top: number;
  translateY: Animated.AnimatedMultiplication<number>;
  opacity: Animated.AnimatedInterpolation<number>;
}

const StickyProgressLine: React.FC<StickyProgressLineProps> = ({
  top,
  translateY,
  opacity,
}) => {
  const text = useThemeColor('text');
  const progressBar = useThemeColor('progressBar');
  const { voteCount } = useAppContext();

  const targetProgress = 10;

  // 0 → 1 arası scale
  const progressAnim = useRef(new Animated.Value(0)).current;

  const progressScale = Math.min(voteCount / targetProgress, 1);

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progressScale,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [progressScale]);


  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.container,
        {
          top,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <View style={[styles.progressBarOutside, { backgroundColor: progressBar }]}>
        <Animated.View
          style={[
            styles.progressBarInside,
            {
              backgroundColor: text,
              transform: [
                { scaleX: progressAnim },
              ],
            },
          ]}
        />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 2,
  },
  progressBarOutside: {
    width: '100%',
    height: 5,
    overflow: 'hidden',
  },
  progressBarInside: {
    height: 5,
    width: '100%',
    transformOrigin: 'left', 
  },
});

export default React.memo(StickyProgressLine);
