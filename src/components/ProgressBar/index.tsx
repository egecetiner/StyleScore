import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Animated } from 'react-native';
import { styles } from './ProgressBar.styles';
import CloseProgressBar from './CloseProgressBar';
import OpenProgressBar from './OpenProgressBar';
import React from 'react';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext } from '@/context/AppContext';

const ProgressBar = () => {
    const [isOpenProgressBar, setIsOpenProgressBar] = useState(true);
    const animatedHeight = useRef(new Animated.Value(100)).current;
    const progressBarBackground = useThemeColor('progressBarBackground');
    const { voteCount } = useAppContext();
    const targetProgress = 10;
    const insets = useSafeAreaInsets();

    const toggleProgressBar = useCallback(() => {
        setIsOpenProgressBar((prev) => !prev);
    }, []);

    useEffect(() => {
        Animated.spring(animatedHeight, {
            toValue: isOpenProgressBar ? 100 : 44,
            friction: 7,
            tension: 70,
            useNativeDriver: false,
        }).start();
    }, [isOpenProgressBar, animatedHeight]);

    const progressPercentage = useMemo(() => (voteCount / targetProgress) * 100, [voteCount, targetProgress]);

    const MemoizedOpenProgressBar = useMemo(() => (
        <OpenProgressBar
            progress={voteCount}
            targetProgress={targetProgress}
            progressPercentage={progressPercentage}
            toggleProgressBar={toggleProgressBar}
        />
    ), [voteCount, targetProgress, progressPercentage, toggleProgressBar]);

    const MemoizedCloseProgressBar = useMemo(() => (
        <CloseProgressBar
            progressPercentage={progressPercentage}
            toggleProgressBar={toggleProgressBar}
        />
    ), [progressPercentage, toggleProgressBar]);

    return (
        <Animated.View style={[styles.container, { height: animatedHeight, backgroundColor: progressBarBackground, marginTop: insets.top + 10 }]}>
            {isOpenProgressBar ? MemoizedOpenProgressBar : MemoizedCloseProgressBar}
        </Animated.View>
    );
};

export default React.memo(ProgressBar);
