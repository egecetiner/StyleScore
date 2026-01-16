import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Easing, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import { useThemeColor } from '@/hooks/useThemeColor';

interface StylistPointsAnimationProps {
    onComplete?: () => void;
    points: number;
}

const StylistPointsAnimation: React.FC<StylistPointsAnimationProps> = ({
    onComplete,
    points,
}) => {
    const { t } = useTranslation();
    const textColor = useThemeColor("text");
    const bg = useThemeColor("progressBarBackground");
    const translateY = useRef(new Animated.Value(0)).current;
    const opacity = useRef(new Animated.Value(1)).current;
    const scale = useRef(new Animated.Value(0.8)).current;

    useEffect(() => {
        Animated.timing(scale, {
            toValue: 1.1,
            duration: 200,
            useNativeDriver: true,
            easing: Easing.out(Easing.back(2)),
        }).start();

        Animated.timing(translateY, {
            toValue: -80,
            duration: 2500,
            useNativeDriver: true,
            easing: Easing.out(Easing.quad),
        }).start();

        Animated.sequence([
            Animated.delay(1500),
            Animated.timing(opacity, {
                toValue: 0,
                duration: 1000,
                useNativeDriver: true,
                easing: Easing.in(Easing.quad),
            }),
        ]).start(() => {
            onComplete?.();
        });
    }, [translateY, opacity, scale, onComplete]);

    return (
        <Animated.View
            style={[
                styles.container,
                {
                    transform: [{ translateY }, { scale }],
                    opacity,
                },
            ]}
        >
            <View style={styles.crownWrapper}>
                <FontAwesome6 name="crown" size={60} color={bg} />
                <Animated.Text style={[styles.text, { color: textColor }]}>
                    {`+${points}`}
                </Animated.Text>

            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: '40%',
        alignSelf: 'center',
        zIndex: 100,
        justifyContent: 'center',
        alignItems: 'center',
    },
    crownWrapper: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    text: {
        bottom: 12,
        position: 'absolute',
        fontSize: 14,
        fontWeight: '700',
        color: '#3A3D40',
        textAlign: "center"
    },
});

export default StylistPointsAnimation;
