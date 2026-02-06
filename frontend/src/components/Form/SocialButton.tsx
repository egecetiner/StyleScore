import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';
import { useThemeColor } from '@/hooks/useThemeColor';

interface SocialButtonProps {
    onPress: () => void;
    text: string;
    icon: React.ComponentType<{ height: number; width: number; color?: string; style?: ViewStyle }>;
    iconColor?: string;
    containerStyle?: ViewStyle;
    iconStyle?: ViewStyle;
    disabled?: boolean;
}

const SocialButton: React.FC<SocialButtonProps> = ({
    onPress,
    text,
    icon: Icon,
    iconColor,
    containerStyle,
    iconStyle,
    disabled
}) => {
    const continueButtonText = useThemeColor("continueButtonText");
    const continueGoogle = useThemeColor("continueGoogle");

    const iconProps = {
        height: 20,
        width: 20,
        ...(iconColor && { color: iconColor }),
        style: iconStyle,
    };

    return (
        <TouchableOpacity
            style={[styles.socialButton, { backgroundColor: continueGoogle }, containerStyle]}
            onPress={onPress}
            disabled={disabled}
        >
            <Icon {...iconProps} />
            <Text style={[styles.socialText, { color: continueButtonText }]}>
                {text}
            </Text>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    socialButton: {
        flex: 1,
        height: 48,
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "row",
        paddingHorizontal: 20,
        marginBottom: 20,
        marginHorizontal: 40,
    },
    socialText: {
        fontFamily: "ibmplexsans-bold",
        fontSize: 14,
        flex: 1,
        textAlign: "center",
    },
});

export default SocialButton;