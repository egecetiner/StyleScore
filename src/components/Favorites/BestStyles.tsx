import { View, StyleSheet, Pressable } from 'react-native';
import FavoriteStyleBox from './FavoriteStyleBox';
import RandomGirl from "@/assets/images/randomGirl.png";
import Person2 from "@/assets/images/person2.webp";
import SectionHeader from './SectionHeader';
import { router } from 'expo-router';
import { routerPathnames } from '@/utils/constants/routes';
import { useTranslation } from 'react-i18next';

const STYLES = [
  { image: RandomGirl, score: '8.8' },
  { image: Person2, score: '7.6' },
];

const BestStyles = () => {
  const { t } = useTranslation();

  return (
    <Pressable onPress={() => {
      router.navigate({
        pathname: routerPathnames.bestStyles,
        params: { title: t("bestStylesTitle") },
      });
    }} style={styles.sectionContainer} accessibilityRole="button" accessibilityLabel={t("bestStylesTitle")}>
      <SectionHeader title={t("bestStylesTitle")} />
      <View style={styles.rowBetween}>
        {STYLES.map((style, idx) => (
          <FavoriteStyleBox
            key={idx}
            image={style.image}
            score={style.score}
          />
        ))}
      </View>
    </Pressable>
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
  },
});

export default BestStyles; 