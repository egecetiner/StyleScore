import React from "react";
import { View, Text, StyleSheet, ScrollView, Dimensions } from "react-native";
import { useTranslation } from "react-i18next";
import { useThemeColor } from "@/hooks/useThemeColor";
import { Entypo } from "@expo/vector-icons";

// Poll type icons
import HotOrNotIcon from "@/assets/icons/hot-or-not.svg";
import BestPieceIcon from "@/assets/icons/best-piece.svg";
import RateItIcon from "@/assets/icons/rate-it.svg";
import CompetitionIcon from "@/assets/icons/competition.svg";
import FontAwesome from '@expo/vector-icons/FontAwesome';
interface Props {
    handleDismiss: () => void;
}

const ICON_SIZE = 20;
const SCREEN_HEIGHT = Dimensions.get("window").height;
const MAX_CONTENT_HEIGHT = SCREEN_HEIGHT * 0.65; // 65% of screen height

const LeaderboardRulesContent: React.FC<Props> = () => {
    const { t } = useTranslation();
    const textColor = useThemeColor("text");
    const borderColor = useThemeColor("borderColor");

    return (
        <View style={styles.container}>
            <View style={[styles.headerContainer, { borderBottomColor: borderColor }]}>
                <Text style={[styles.headerText, { color: textColor }]}>
                    {t("leaderboardRules.title")}
                </Text>
            </View>

            <ScrollView
                style={[styles.scrollView, { maxHeight: MAX_CONTENT_HEIGHT }]}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={true}
                bounces={true}
                nestedScrollEnabled={true}
            >
                <View style={styles.pollTypeItem}>
                    <View style={styles.pollTypeIconContainer}>
                        <Entypo name="check" size={ICON_SIZE} color={textColor} />
                    </View>
                    <Text style={[styles.ruleText, { color: textColor }]}>
                        {t("leaderboardRules.rule2")}
                    </Text>
                </View>
                {/* Profile Votes */}
                <View style={styles.ruleItem}>
                    <FontAwesome name="remove" size={ICON_SIZE} color={"#E74C4C"} style={styles.ruleIcon} />
                    <Text style={[styles.ruleText, { color: textColor }]}>
                        {t("leaderboardRules.profileVotes")}
                    </Text>
                </View>

                {/* Hot or Not */}
                <View style={styles.pollTypeItem}>
                    <View style={styles.pollTypeIconContainer}>
                        <HotOrNotIcon width={ICON_SIZE} height={ICON_SIZE} />
                    </View>

                    <Text style={[styles.ruleText, { color: textColor }]}>
                        <Text style={[styles.ruleText, { color: textColor, fontWeight: "bold" }]}>
                            {t("hotOrNot")}:
                        </Text> {t("leaderboardRules.hotOrNotRule")}
                    </Text>
                </View>

                {/* Best Piece */}
                <View style={styles.pollTypeItem}>
                    <View style={styles.pollTypeIconContainer}>
                        <BestPieceIcon width={ICON_SIZE} height={ICON_SIZE} />
                    </View>
                    <Text style={[styles.ruleText, { color: textColor }]}>
                        <Text style={[styles.ruleText, { color: textColor, fontWeight: "bold" }]}>
                            {t("bestPiece")}:</Text> {t("leaderboardRules.bestChoiceRule")}
                    </Text>
                </View>

                {/* Rate It */}
                <View style={styles.pollTypeItem}>
                    <View style={styles.pollTypeIconContainer}>
                        <RateItIcon width={ICON_SIZE} height={ICON_SIZE} />
                    </View>
                    <Text style={[styles.ruleText, { color: textColor }]}>
                        <Text style={[styles.ruleText, { color: textColor, fontWeight: "bold" }]}> {t("rateIt")}:</Text> {t("leaderboardRules.rateItRule")}
                    </Text>
                </View>

                {/* Competition */}
                <View style={styles.pollTypeItem}>
                    <View style={styles.pollTypeIconContainer}>
                        <CompetitionIcon width={ICON_SIZE} height={ICON_SIZE} />
                    </View>
                    <Text style={[styles.ruleText, { color: textColor }]}>
                        <Text style={[styles.ruleText, { color: textColor, fontWeight: "bold" }]}> {t("competition")}:</Text> {t("leaderboardRules.competitionRule") + " " + t("leaderboardRules.competitionFairness")}
                    </Text>
                </View>

                {/* Initial Votes Rule */}
                <View style={styles.pollTypeItem}>
                    <Text style={styles.ruleIcon}>{"\u{23F3}"}</Text>
                    <Text style={[styles.ruleText, { color: textColor }]}>
                        {t("leaderboardRules.rule1")}
                    </Text>
                </View>

                <View style={styles.pollTypeItem}>
                    <Text style={styles.ruleIcon}>✨</Text>
                    <Text style={[styles.ruleText, { color: textColor }]}>
                        {t("leaderboardRules.minimumThresholdsInfo")}
                    </Text>
                </View>

                <View style={styles.pollTypeItem}>
                    <Text style={styles.ruleIcon}>{"\u{1F3C6}"}</Text>
                    <Text style={[styles.ruleText, { color: textColor }]}>
                        {t("leaderboardRules.championshipScoring")}
                    </Text>
                </View>

                <View style={styles.pollTypeItem}>
                    <Text style={styles.ruleIcon}>{"\u{1F550}"}</Text>
                    <Text style={[styles.ruleText, { color: textColor }]}>
                        {t("leaderboardRules.resetTimes")}
                    </Text>
                </View>

                <View style={styles.ruleItem}>
                    <Text style={styles.ruleIcon}>{"\u{1F3C5}"}</Text>
                    <Text style={[styles.ruleText, { color: textColor }]}>
                        {t("leaderboardRules.badgeDistribution")}
                    </Text>
                </View>

                <View style={styles.pollTypeItem}>
                    <Text style={styles.ruleIcon}>⚖️</Text>
                    <Text style={[styles.ruleText, { color: textColor }]}>
                        {t("leaderboardRules.stylistTiebreaker")}{"\n"}{t("leaderboardRules.stylesTiebreaker")}{"\n"}{t("leaderboardRules.championshipTiebreaker")}
                    </Text>
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
    },
    headerContainer: {
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        alignItems: "center",
    },
    headerText: {
        fontSize: 18,
        fontWeight: "700",
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: 16,
    },
    sectionHeader: {
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: "600",
        textAlign: "center"
    },
    ruleItem: {
        flexDirection: "row",
        marginBottom: 16,
        alignItems: "flex-start",
    },
    ruleIcon: {
        fontSize: 16,
        marginRight: 12,
        marginTop: 4,
        width: 20,
        textAlign: "center",
    },
    ruleText: {
        flex: 1,
        fontSize: 14,
        lineHeight: 22,
    },
    pollTypeSection: {
        marginBottom: 16,
    },
    pollTypeItem: {
        flexDirection: "row",
        marginBottom: 16,
        alignItems: "flex-start",
    },
    pollTypeIconContainer: {
        width: 22,
        marginRight: 12,
        alignItems: "center",
        marginTop: 4,
    },
    thresholdsContainer: {
        marginLeft: 34,
        marginTop: 12,
    },
    thresholdItem: {
        marginBottom: 6,
    },
    thresholdText: {
        fontSize: 14,
        lineHeight: 24,
    },
    section: {
        marginTop: 8,
        marginBottom: 16,
        paddingTop: 16,
    },
    bottomPadding: {
        height: 40,
    },
});

export default LeaderboardRulesContent;

