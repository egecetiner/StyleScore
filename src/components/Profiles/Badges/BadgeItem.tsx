import { View, Text, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Badge } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import TrophyIcon from "@/assets/icons/trophy-fill.svg";
import StarIcon from "@/assets/icons/star.svg";
import BestPieceIcon from "@/assets/icons/best-piece.svg";

interface Props {
    badge: Badge;
    width: number;
    isEarned?: boolean;
    count?: number;
}

export default function BadgeItem({ badge, width, isEarned = true, count = 1 }: Props) {
    const textColor = useThemeColor("text");
    const secondaryText = useThemeColor("tabIconDefault");

    // Colors for ranks
    const getRankColor = (rank: number) => {
        switch (rank) {
            case 1: return "#FFD700"; // Gold
            case 2: return "#C0C0C0"; // Silver
            case 3: return "#CD7F32"; // Bronze
            default: return "#FFD700";
        }
    };

    const getCategoryLabel = (cat: string) => {
        switch (cat) {
            case 'Stylist': return 'En İyi Stilist';
            case 'Champion': return 'Şampiyon';
            case 'Style': return 'En İyi Stil';
            default: return cat;
        }
    }

    const getTimeframeLabel = (tf: string) => {
        switch (tf) {
            case 'Daily': return 'Günün';
            case 'Weekly': return 'Haftanın';
            case 'Monthly': return 'Ayın';
            default: return tf;
        }
    }

    const renderIcon = (color: string) => {
        const size = width * 0.4;
        switch (badge.category) {
            case 'Champion':
                return <TrophyIcon width={size} height={size} color={color} />;
            case 'Stylist':
                return <StarIcon width={size} height={size} color={color} />;
            case 'Style':
                return <BestPieceIcon width={size} height={size} color={color} />;
            default:
                return <TrophyIcon width={size} height={size} color={color} />;
        }
    }

    const rankColor = isEarned ? getRankColor(badge.rank) : "#E0E0E0";
    const iconColor = isEarned ? rankColor : "#CCCCCC";
    const opacity = isEarned ? 1 : 0.5;

    // Visual distinction based on timeframe
    const getBorderWidth = () => {
        switch (badge.timeframe) {
            case 'Monthly': return 3;
            case 'Weekly': return 2;
            default: return 1.5;
        }
    }

    const getBorderStyle = () => {
        return badge.timeframe === 'Monthly' ? 'dashed' : 'solid';
    }

    return (
        <View style={[styles.container, { width, height: width * 1.3, opacity }]}>
            <View style={[
                styles.iconContainer,
                {
                    borderColor: rankColor,
                    borderWidth: getBorderWidth(),
                    borderStyle: getBorderStyle()
                }
            ]}>
                {renderIcon(iconColor)}

                {isEarned && (
                    <View style={[styles.rankBadge, { backgroundColor: rankColor }]}>
                        <Text style={styles.rankText}>{badge.rank}</Text>
                    </View>
                )}
            </View>

            {isEarned && count > 1 && (
                <View style={[styles.countBadge, { backgroundColor: textColor }]}>
                    <Text style={[styles.countText, { color: useThemeColor("background") }]}>x{count}</Text>
                </View>
            )}

            <Text style={[styles.title, { color: textColor }]}>
                {getTimeframeLabel(badge.timeframe)}
            </Text>
            <Text style={[styles.subtitle, { color: secondaryText }]}>
                {getCategoryLabel(badge.category)}
            </Text>
            {isEarned && badge.date ? (
                <Text style={[styles.date, { color: secondaryText }]}>
                    {badge.date}
                </Text>
            ) : (
                <View style={{ height: 10 }} />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
        padding: 4,
    },
    iconContainer: {
        width: '60%',
        aspectRatio: 1,
        borderRadius: 100,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        backgroundColor: 'rgba(0,0,0,0.02)'
    },
    rankBadge: {
        position: 'absolute',
        bottom: -5,
        right: -5,
        width: 22,
        height: 22,
        borderRadius: 11,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'white'
    },
    rankText: {
        color: 'white',
        fontSize: 11,
        fontWeight: 'bold'
    },
    countBadge: {
        position: 'absolute',
        top: 5,
        right: 15,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 10,
    },
    countText: {
        fontSize: 10,
        fontWeight: 'bold'
    },
    title: {
        fontSize: 13,
        fontWeight: '700',
        textAlign: 'center',
        marginBottom: 2
    },
    subtitle: {
        fontSize: 11,
        textAlign: 'center',
        marginBottom: 2,
        fontWeight: '500'
    },
    date: {
        fontSize: 10,
        opacity: 0.7
    }
});
