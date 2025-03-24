import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import ArrowUp from "@/assets/icons/arrow-up.svg";
import { styles } from "./ProgressBar.styles";
import { OpenProgressBarContentProps } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";

const OpenProgressBarContent: React.FC<OpenProgressBarContentProps> = ({
  progress,
  targetProgress,
  progressPercentage,
  toggleProgressBar,
}) => {
  const { t } = useTranslation();
  const text = useThemeColor("text");
  const progressBar = useThemeColor("progressBar");
  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={toggleProgressBar}
      style={styles.openProgressBarContent}
    >
      <View style={styles.openProgressBarTextContainer}>
        <Text style={[styles.openProgressBarText, { color: text }]}>
          {t("mustVoteTarget", { targetProgress })}
        </Text>
        <View style={styles.arrow}>
          <ArrowUp color={text} />
        </View>
      </View>
      <Text style={[styles.openProgressBarCount, { color: text }]}>
        {progress}/{targetProgress}
      </Text>
      <View
        style={[
          styles.openProgressBarOutside,
          { backgroundColor: progressBar },
        ]}
      >
        <View
          style={[
            styles.openProgressBarInside,
            { width: `${progressPercentage}%`, backgroundColor: text },
          ]}
        ></View>
      </View>
    </TouchableOpacity>
  );
};

export default OpenProgressBarContent;
