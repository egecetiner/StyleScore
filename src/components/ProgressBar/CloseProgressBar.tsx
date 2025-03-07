import React from "react";
import { View, Pressable } from "react-native";
import ArrowDown from '@/assets/icons/arrow-down.svg';
import { styles } from "./ProgressBar.styles";
import { CloseProgressBarProps } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";

const CloseProgressBar: React.FC<CloseProgressBarProps> = ({ progressPercentage, toggleProgressBar }) => {
    const text = useThemeColor('text');
    const progressBar = useThemeColor('progressBar');
    return (
        <Pressable onPress={toggleProgressBar} style={styles.closeProgressBarContent}>
            <View style={[styles.closeProgressBarOutside, { backgroundColor: progressBar }]}>
                <View style={[styles.closeProgressBarInside, { width: `${progressPercentage}%`, backgroundColor: text }]}></View>
            </View>
            <View >
                <ArrowDown color={text} />
            </View>
        </Pressable>
    );
};

export default CloseProgressBar;
