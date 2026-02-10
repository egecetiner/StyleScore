import React, { useEffect } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Image } from "expo-image";
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    withSequence,
    runOnJS,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColor } from "@/hooks/useThemeColor";
import { styles, TOAST_HEIGHT, TOAST_GAP } from "./Toast.styles";

export type ToastVariant = "success" | "error" | "info";

interface ToastProps {
    visible: boolean;
    title?: string;
    message: string;
    variant?: ToastVariant;
    duration?: number;
    onHide: () => void;
    onPress?: () => void;
    persistent?: boolean; // If true, toast won't auto-hide
    index?: number; // Position in the toast stack
    totalToasts?: number; // Total number of toasts currently showing
    image?: string | null;
}

const ICON_MAP: Record<ToastVariant, keyof typeof Ionicons.glyphMap> = {
    success: "checkmark-circle",
    error: "alert-circle",
    info: "information-circle",
};

export default function Toast({
    visible,
    title,
    message,
    variant = "info",
    duration = 3000,
    onHide,
    onPress,
    persistent = false,
    index = 0,
    totalToasts = 1,
    image,
}: ToastProps) {
    const translateY = useSharedValue(-100);
    const opacity = useSharedValue(0);

    // Theme colors
    const successBg = useThemeColor("toastSuccessBackground");
    const successText = useThemeColor("toastSuccessText");
    const errorBg = useThemeColor("toastErrorBackground");
    const errorText = useThemeColor("toastErrorText");
    const infoBg = useThemeColor("toastInfoBackground");
    const infoText = useThemeColor("toastInfoText");

    const colorMap = {
        success: { bg: successBg, text: successText },
        error: { bg: errorBg, text: errorText },
        info: { bg: infoBg, text: infoText },
    };

    const colors = colorMap[variant];

    // Calculate vertical offset based on index - only stack when multiple toasts exist
    const verticalOffset = totalToasts > 1 ? index * (TOAST_HEIGHT + TOAST_GAP) : 0;

    useEffect(() => {
        if (visible) {
            translateY.value = withTiming(verticalOffset, { duration: 300 });
            opacity.value = withTiming(1, { duration: 300 });

            // Only auto-hide if not persistent
            if (!persistent && duration > 0) {
                const timer = setTimeout(() => {
                    translateY.value = withTiming(-100, { duration: 300 });
                    opacity.value = withSequence(
                        withTiming(0, { duration: 300 }),
                        withTiming(0, { duration: 0 }, () => {
                            runOnJS(onHide)();
                        })
                    );
                }, duration);

                return () => clearTimeout(timer);
            }
        }
    }, [visible, duration, onHide, translateY, opacity, persistent, verticalOffset]);

    // Update position when index changes (other toasts removed)
    useEffect(() => {
        if (visible) {
            translateY.value = withTiming(verticalOffset, { duration: 200 });
        }
    }, [verticalOffset, visible, translateY]);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: translateY.value }],
        opacity: opacity.value,
    }));

    if (!visible) return null;

    const toastContent = (
        <Animated.View
            style={[
                styles.toast,
                { backgroundColor: colors.bg },
                animatedStyle,
            ]}
        >
            <View style={[styles.iconContainer, { backgroundColor: colors.text + "20", overflow: 'hidden' }]}>
                {image ? (
                    <Image
                        source={{ uri: image }}
                        style={{ width: '100%', height: '100%', borderRadius: 999 }}
                        contentFit="cover"
                        transition={200}
                    />
                ) : (
                    <Ionicons name={ICON_MAP[variant]} size={18} color={colors.text} />
                )}
            </View>
            <View style={styles.textContainer}>
                {title && (
                    <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
                )}
                <Text style={[styles.message, { color: colors.text }]}>{message}</Text>
            </View>
        </Animated.View>
    );

    return (
        <View style={styles.container} pointerEvents="box-none">
            {onPress ? (
                <TouchableOpacity activeOpacity={1} onPress={() => { onPress(); onHide(); }}>
                    {toastContent}
                </TouchableOpacity>
            ) : (
                toastContent
            )}
        </View>
    );
}
