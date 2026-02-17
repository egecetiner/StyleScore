import { View, Text, Dimensions, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import SectionHeader from './SectionHeader';
import { router } from 'expo-router';
import { routerPathnames } from '@/utils/constants/routes';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useTranslation } from 'react-i18next';
import { useBestStylistsPreview } from '@/api/queries';
import type { LeaderboardEntry } from '@/api/client';

const RANK_COLORS = ['#EDBE1A', '#B8B8B8', '#E68A00']; // Gold, Silver, Bronze

const STYLIST_BOX_HEIGHT = (Dimensions.get('window').height - 674) / 5;
const MIN_WIDTH = 250;
const MAX_WIDTH = Dimensions.get("window").width - 48;

const getBoxWidth = (score: number, maxScore: number) => {
  if (maxScore === 0) return MIN_WIDTH;
  const width = MIN_WIDTH + (score / maxScore) * (MAX_WIDTH - MIN_WIDTH);
  return width;
};

const BestStylists = () => {
  const progressBarBackground = useThemeColor('progressBarBackground');
  const textColor = useThemeColor('text');
  const { t } = useTranslation();

  const { data: stylists, isLoading, error } = useBestStylistsPreview();

  const maxScore = stylists && stylists.length > 0 ? stylists[0].score : 0;

  return (
    <Pressable
      onPress={() => {
        router.navigate({
          pathname: routerPathnames.stylists,
          params: { title: t("bestStylistsTitle") },
        });
      }}
      style={styles.sectionContainer}
    >
      <SectionHeader title={t("bestStylistsTitle")} />
      <View style={[styles.stylistList, { backgroundColor: progressBarBackground, alignItems: isLoading ? 'center' : 'flex-end', }]}>
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={textColor} />
          </View>
        ) : error ? (
          <View style={styles.loadingContainer}>
            <Text style={[styles.errorText, { color: textColor }]}>
              {t("common.errorLoading")}
            </Text>
          </View>
        ) : stylists && stylists.length > 0 ? (
          stylists.map((stylist: LeaderboardEntry, index: number) => (
            <View
              key={stylist.id}
              style={[
                styles.stylistBox,
                {
                  backgroundColor: stylist.score === 0 ? 'rgba(128,128,128,0.5)' : (RANK_COLORS[index] || '#888'),
                  height: STYLIST_BOX_HEIGHT,
                  width: getBoxWidth(stylist.score, maxScore)
                },
              ]}
            >
              <Text style={styles.stylistName}>
                {stylist.username.length > 15 ? `${stylist.username.substring(0, 15)}...` : stylist.username}
              </Text>
              <Text style={styles.stylistName}>{stylist.score} {t("pts")}</Text>
            </View>
          ))
        ) : (
          <View style={styles.loadingContainer}>
            <Text style={[styles.emptyText, { color: textColor }]}>
              {t("common.noData")}
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    marginBottom: 20,
  },
  stylistList: {
    height: Dimensions.get('window').height - 674,
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
    marginLeft: 24,
    marginTop: 16,
    justifyContent: 'space-evenly',
    paddingLeft: 24,
  },
  stylistBox: {
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
    opacity: 0.6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingLeft: 24,
    paddingRight: 24,
    marginBottom: 4,
  },
  stylistName: {
    fontSize: 14,
    fontFamily: 'ibmplexsans-bold',
    color: 'black',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 12,
    fontFamily: 'sen-regular',
    opacity: 0.5,
  },
  emptyText: {
    fontSize: 12,
    fontFamily: 'sen-regular',
    opacity: 0.5,
  },
});

export default BestStylists;