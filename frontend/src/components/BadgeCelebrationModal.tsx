import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Dimensions, Platform, DeviceEventEmitter, useColorScheme } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    withSpring,
    withDelay,
    withRepeat,
    withSequence,
    Easing,
    runOnJS
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useTranslation } from 'react-i18next';
import { BADGE_ICONS } from '@/utils/constants/badgeIcons';
import { useThemeColor } from '@/hooks/useThemeColor';

const { width, height } = Dimensions.get('window');

// Confetti Particle Component
const ConfettiParticle = ({ index }: { index: number }) => {
    // Random properties
    const startX = Math.random() * width;
    const startY = -50 - Math.random() * 200; // Start above screen
    const endY = height + 100; // End below screen
    const duration = 2000 + Math.random() * 2000;
    const delay = Math.random() * 1000;
    const size = 5 + Math.random() * 10;
    const colors = ['#FFD700', '#FF6B35', '#4B0082', '#00BFFF', '#FF69B4', '#32CD32'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const rotation = Math.random() * 360;

    const translateY = useSharedValue(startY);
    const rotate = useSharedValue(0);
    const opacity = useSharedValue(1);

    useEffect(() => {
        translateY.value = withDelay(delay, withTiming(endY, {
            duration,
            easing: Easing.linear
        }));

        rotate.value = withDelay(delay, withRepeat(withTiming(360, {
            duration: duration * 0.8,
            easing: Easing.linear
        }), -1));

        opacity.value = withDelay(delay + duration - 500, withTiming(0, { duration: 500 }));
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [
            { translateY: translateY.value },
            { rotate: `${rotate.value}deg` },
            { translateX: Math.sin(translateY.value / 50 + index) * 20 } // Sway effect
        ],
        opacity: opacity.value,
    }));

    return (
        <Animated.View
            style={[
                styles.confetti,
                {
                    left: startX,
                    top: 0, // Position relative to parent
                    width: size,
                    height: size,
                    backgroundColor: color,
                    borderRadius: Math.random() > 0.5 ? size / 2 : 0, // Circle or square
                },
                animatedStyle
            ]}
        />
    );
};

interface BadgeData {
    category: 'BEST_STYLES' | 'COMPETITION_CHAMPIONSHIP' | 'BEST_STYLIST';
    period: 'DAILY' | 'WEEKLY' | 'MONTHLY';
    placement: 1 | 2 | 3;
    badgeType?: string;
}

export default function BadgeCelebrationModal() {
    const [visible, setVisible] = useState(false);
    const [badgeData, setBadgeData] = useState<BadgeData | null>(null);
    const { t } = useTranslation();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    // Theme colors
    const cardBackground = useThemeColor('bottomSheetBackground');
    const textColor = useThemeColor('text');
    const buttonColor = useThemeColor('starSelected');
    const borderColor = useThemeColor('borderColor');

    // Badge queue for sequential display
    const badgeQueue = useRef<BadgeData[]>([]);
    const isShowingRef = useRef(false);

    // Animation values for the card
    const scale = useSharedValue(0);
    const opacity = useSharedValue(0);

    const showBadge = useCallback((data: BadgeData) => {
        isShowingRef.current = true;
        setBadgeData(data);
        setVisible(true);

        // Reset and start animation
        scale.value = 0;
        opacity.value = 0;

        scale.value = withSpring(1, { damping: 12, stiffness: 100 });
        opacity.value = withTiming(1, { duration: 300 });
    }, []);

    const showNextBadge = useCallback(() => {
        if (badgeQueue.current.length > 0) {
            const next = badgeQueue.current.shift()!;
            // Small delay before showing next badge for smooth transition
            setTimeout(() => showBadge(next), 400);
        }
    }, [showBadge]);

    const hideModal = useCallback(() => {
        opacity.value = withTiming(0, { duration: 200 }, (finished) => {
            if (finished) {
                runOnJS(setVisible)(false);
                runOnJS(setBadgeData)(null);
                isShowingRef.current = false;
                runOnJS(showNextBadge)();
            }
        });
        scale.value = withTiming(0.8, { duration: 200 });
    }, [showNextBadge]);

    const enqueueBadge = useCallback((data: BadgeData) => {
        if (isShowingRef.current) {
            // Already showing a badge, queue this one
            badgeQueue.current.push(data);
        } else {
            // Nothing showing, display immediately
            showBadge(data);
        }
    }, [showBadge]);

    useEffect(() => {
        const subscription = DeviceEventEmitter.addListener('badge:celebration', (data) => {
            enqueueBadge(data);
        });

        return () => {
            subscription.remove();
        };
    }, [enqueueBadge]);

    const cardAnimatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
        opacity: opacity.value,
    }));

    if (!visible || !badgeData) return null;

    // construct badge icon key
    const categoryMap: Record<string, string> = {
        'BEST_STYLES': 'Style',
        'COMPETITION_CHAMPIONSHIP': 'Champion',
        'BEST_STYLIST': 'Stylist'
    };

    const periodMap: Record<string, string> = {
        'DAILY': 'Daily',
        'WEEKLY': 'Weekly',
        'MONTHLY': 'Monthly'
    };

    const iconKey = `${categoryMap[badgeData.category]}-${periodMap[badgeData.period]}-${badgeData.placement}`;
    // @ts-ignore - access by string key
    const BadgeIcon = BADGE_ICONS[iconKey];

    // Translation key e.g. "badges.Champion-Daily-1"
    const titleKey = `badges.${iconKey}`;

    return (
        <Modal transparent visible={visible} animationType="none">
            <View style={styles.container}>
                {Platform.OS === 'ios' ? (
                    <BlurView intensity={30} style={StyleSheet.absoluteFill} tint={isDark ? 'dark' : 'light'} />
                ) : (
                    <View style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? 'rgba(0,0,0,0.8)' : 'rgba(0,0,0,0.5)' }]} />
                )}

                {/* Confetti Layers */}
                {Array.from({ length: 50 }).map((_, i) => (
                    <ConfettiParticle key={i} index={i} />
                ))}

                <Animated.View style={[
                    styles.card,
                    { backgroundColor: cardBackground, borderColor },
                    cardAnimatedStyle
                ]}>
                    <View style={styles.header}>
                        <Text style={[styles.congratsText, { color: textColor }]}>
                            {t('notifications.badgeEarnedTitle', '🎉 Congratulations! 🎉')}
                        </Text>
                        <Text style={[styles.subText, { color: textColor }]}>
                            {t('notifications.badgeEarnedBody', 'You earned a new badge!')}
                        </Text>
                    </View>

                    <View style={styles.iconContainer}>
                        {BadgeIcon ? (
                            <BadgeIcon width={120} height={120} />
                        ) : (
                            <View style={[styles.placeholderBadge, { borderColor }]}>
                                <Text style={{ fontSize: 40 }}>🏆</Text>
                            </View>
                        )}
                    </View>

                    <Text style={[styles.badgeName, { color: textColor }]}>
                        {t(titleKey)}
                    </Text>

                    <TouchableOpacity
                        style={[styles.button, { backgroundColor: buttonColor }]}
                        onPress={hideModal}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.buttonText}>
                            {t('common.awesome', 'Awesome!')}
                        </Text>
                    </TouchableOpacity>

                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 9999,
    },
    confetti: {
        position: 'absolute',
        zIndex: 1, // Behind card? Or in front? In front of blur, behind card?
        // Let's make card zIndex higher
    },
    card: {
        width: width * 0.85,
        padding: 30,
        borderRadius: 30,
        alignItems: 'center',
        zIndex: 10,
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
    },
    header: {
        alignItems: 'center',
        marginBottom: 20,
    },
    congratsText: {
        fontSize: 24,
        fontWeight: '900',
        marginBottom: 8,
        textAlign: 'center',
    },
    subText: {
        fontSize: 16,
        opacity: 0.7,
        textAlign: 'center',
    },
    iconContainer: {
        marginVertical: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    placeholderBadge: {
        width: 100,
        height: 100,
        borderRadius: 50,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
    },
    badgeName: {
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 10,
        marginBottom: 30,
        textAlign: 'center',
    },
    button: {
        paddingVertical: 15,
        paddingHorizontal: 40,
        borderRadius: 25,
        width: '100%',
        alignItems: 'center',
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },

});
