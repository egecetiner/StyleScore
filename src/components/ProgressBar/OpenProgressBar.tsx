import React from "react";
import { View, Text, Pressable } from "react-native";
import ArrowUp from '@/assets/icons/arrow-up.svg';
import { styles } from "./ProgressBar.styles";
import { OpenProgressBarContentProps } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";

const OpenProgressBarContent: React.FC<OpenProgressBarContentProps> = ({
    progress,
    targetProgress,
    progressPercentage,
    toggleProgressBar,
}) => {
    const text = useThemeColor('text');
    const progressBar = useThemeColor('progressBar');
    return (
        <Pressable onPress={toggleProgressBar} style={styles.openProgressBarContent}>
            <View style={styles.openProgressBarTextContainer}>
                <Text style={[styles.openProgressBarText, { color: text }]}>
                    You must vote on {targetProgress} surveys to create one.
                </Text>
                <View style={styles.arrow} >
                    <ArrowUp color={text} />
                </View>
            </View>
            <Text style={[styles.openProgressBarCount, { color: text }]}>{progress}/{targetProgress}</Text>
            <View style={[styles.openProgressBarOutside, { backgroundColor: progressBar }]}>
                <View style={[styles.openProgressBarInside, { width: `${progressPercentage}%`, backgroundColor: text }]}></View>
            </View>
        </Pressable>
    );
};

export default OpenProgressBarContent;
