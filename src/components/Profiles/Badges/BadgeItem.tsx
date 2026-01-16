import { View, Text, StyleSheet, useWindowDimensions } from "react-native";
import { memo } from "react";
import { Badge } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { BADGE_ICONS } from "@/utils/constants/badgeIcons";
import { useTranslation } from "react-i18next";

interface Props {
    badge: Badge;
    width: number;
    isEarned?: boolean;
    count?: number;
}





const BadgeItemComponent = ({
    badge,
    width,
    isEarned = true,
    count = 1,
}: Props) => {
    const textColor = useThemeColor("text");
    const backgroundColor = useThemeColor("background");
    const { t } = useTranslation();
    const layout = useWindowDimensions()

    const badgeKey = `${badge.category}-${badge.timeframe}-${badge.rank}`;
    const Icon = BADGE_ICONS[badgeKey as keyof typeof BADGE_ICONS];

    return (
        <View style={[styles.container, { width }]}>

            <View style={styles.iconSlot}>
                <View
                    style={[
                        styles.iconContainer,
                        { opacity: isEarned ? 1 : 0.1 },
                    ]}
                >
                    {Icon && <Icon width={width * 0.5} height={width * 0.5} />}
                </View>

                {isEarned && count > 1 && (
                    <View style={[styles.countBadge, { backgroundColor: textColor }]}>
                        <Text style={[styles.countText, { color: backgroundColor }]}>
                            x{count}
                        </Text>
                    </View>
                )}
            </View>

            <View style={[styles.textArea, { width: (layout.width - 60) / 3 }]}>
                <Text
                    numberOfLines={2}
                    ellipsizeMode="tail"

                    style={[
                        styles.title,
                        { color: textColor, opacity: isEarned ? 1 : 0.1, lineHeight: 12 },

                    ]}
                >
                    {t(`badges.${badgeKey}`)}
                </Text>

                {/* {isEarned && badge.date && (
          <Text style={[styles.date, { color: textColor }]}>
            {badge.date}
          </Text>
        )} */}
            </View>
        </View>
    );
};

const areEqual = (prevProps: Props, nextProps: Props) => {
    return (
        prevProps.isEarned === nextProps.isEarned &&
        prevProps.count === nextProps.count &&
        prevProps.width === nextProps.width &&
        prevProps.badge.category === nextProps.badge.category &&
        prevProps.badge.timeframe === nextProps.badge.timeframe &&
        prevProps.badge.rank === nextProps.badge.rank
    );
};

export default memo(BadgeItemComponent, areEqual);

const ICON_SLOT_HEIGHT = 80; // 🔒 Tüm item’lar için sabit

const styles = StyleSheet.create({
    container: {
        alignItems: "center",
    },

    /* ICON HİZASI KİLİTLİ */
    iconSlot: {
        marginTop: 8,
        height: ICON_SLOT_HEIGHT,
        justifyContent: "center",
        alignItems: "center",
        position: "relative",
    },

    iconContainer: {
        width: 48,
        height: 48,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "rgba(0,0,0,0.02)",
    },

    /* TEXT AŞAĞI DOĞRU AKAR */
    textArea: {
        alignItems: "center",
    },

    title: {
        fontSize: 10,
        fontWeight: "700",
        textAlign: "center",
    },

    date: {
        fontSize: 10,
        opacity: 0.7,
        marginTop: 2,
    },

    countBadge: {
        position: "absolute",
        top: 6,
        right: 12,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 10,
    },

    countText: {
        fontSize: 10,
        fontWeight: "bold",
    },
});
