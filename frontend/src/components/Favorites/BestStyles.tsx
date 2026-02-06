import { View, StyleSheet, Pressable, Text, ActivityIndicator } from 'react-native';
import FavoriteStyleBox from './FavoriteStyleBox';
import SectionHeader from './SectionHeader';
import { router } from 'expo-router';
import { routerPathnames } from '@/utils/constants/routes';
import { useTranslation } from 'react-i18next';
import { useBestStylesPreview } from '@/api/queries';
import { useThemeColor } from '@/hooks/useThemeColor';
import { optimizePollImageUrl } from '@/utils/optimizeImageUrl';

const BestStyles = () => {
  const { t } = useTranslation();
  const textColor = useThemeColor('text');
  const { data: styles, isLoading, error } = useBestStylesPreview();

  return (
    <Pressable onPress={() => {
      router.navigate({
        pathname: routerPathnames.bestStyles,
        params: { title: t("bestStylesTitle") },
      });
    }} style={componentStyles.sectionContainer}>
      <SectionHeader title={t("bestStylesTitle")} />
      <View style={componentStyles.rowBetween}>
        {isLoading ? (
          <View style={componentStyles.loadingContainer}>
            <ActivityIndicator size="small" color={textColor} />
          </View>
        ) : error ? (
          <View style={componentStyles.loadingContainer}>
            <Text style={[componentStyles.errorText, { color: textColor }]}>
              {t("common.errorLoading")}
            </Text>
          </View>
        ) : styles && styles.length > 0 ? (
          styles.map((style) => {
            const firstMedia = style.media[0];
            const isVideo = firstMedia?.type?.toLowerCase().includes('video');
            const imageUrl = isVideo
              ? optimizePollImageUrl(firstMedia.thumbnailUrl)
              : firstMedia?.url;

            return (
              <FavoriteStyleBox
                key={style.id}
                image={imageUrl as string}
                score={style.ratingAverage.toFixed(1)}
              />
            );
          })
        ) : (
          <View style={componentStyles.loadingContainer}>
            <Text style={[componentStyles.emptyText, { color: textColor }]}>
              {t("common.noData")}
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  )
};

const componentStyles = StyleSheet.create({
  sectionContainer: {
    marginBottom: 20,
  },
  rowBetween: {
    alignItems: 'center',
    justifyContent: 'space-between',
    flexDirection: 'row',
    marginHorizontal: 24,
    marginTop: 16,
    minHeight: 200,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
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

export default BestStyles;
