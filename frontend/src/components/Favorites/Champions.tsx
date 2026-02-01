import { View, StyleSheet, Pressable, Text, ActivityIndicator } from 'react-native';
import FavoriteStylistBox from './FavoriteStylistBox';
import SectionHeader from './SectionHeader';
import { router } from 'expo-router';
import { routerPathnames } from '@/utils/constants/routes';
import { useTranslation } from 'react-i18next';
import { useChampionsPreview } from '@/api/queries';
import { useThemeColor } from '@/hooks/useThemeColor';
import BlankProfile from "@/assets/images/blank-profile.webp";

const RANK_COLORS = ['#EDBE1A', '#B8B8B8', '#E68A00']; // Gold, Silver, Bronze

const Champions = () => {
  const { t } = useTranslation();
  const textColor = useThemeColor('text');
  const { data: champions, isLoading, error } = useChampionsPreview();

  return (
    <Pressable onPress={() => {
      router.navigate({
        pathname: routerPathnames.champs,
        params: { title: t("championsTitle") },
      });
    }} style={styles.sectionContainer}>
      <SectionHeader title={t("championsTitle")} />
      <View style={styles.rowBetween}>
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
        ) : champions && champions.length > 0 ? (
          champions.slice(0, 3).map((champ, index) => (
            <FavoriteStylistBox
              key={champ.id}
              image={champ.avatarUrl ? { uri: champ.avatarUrl } : BlankProfile}
              name={champ.username}
              point={String(champ.score)}
              borderColor={RANK_COLORS[index] || '#888'}
            />
          ))
        ) : (
          <View style={styles.loadingContainer}>
            <Text style={[styles.emptyText, { color: textColor }]}>
              {t("common.noData")}
            </Text>
          </View>
        )}
      </View>
    </Pressable >
  )
};

const styles = StyleSheet.create({
  sectionContainer: {
    marginBottom: 20,
  },
  rowBetween: {
    alignItems: 'center',
    justifyContent: 'space-between',
    flexDirection: 'row',
    marginHorizontal: 24,
    marginTop: 16,
    minHeight: 80,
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

export default Champions;
