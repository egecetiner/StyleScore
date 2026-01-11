import { View, StyleSheet, Pressable } from 'react-native';
import FavoriteStyleBox from './FavoriteStyleBox';
import RandomGirl from "@/assets/images/randomGirl.png";
import Person2 from "@/assets/images/person2.webp";
import SectionHeader from './SectionHeader';
import { router } from 'expo-router';
import { routerPathnames } from '@/utils/constants/routes';
import { debounce } from '@/utils/scripts/basicScripts';

const STYLES = [
  { image: RandomGirl, score: '8.8' },
  { image: Person2, score: '7.6' },
];

const BestStyles = ({ textColor }: { textColor: string }) => (
 <Pressable onPress={debounce(() => {
           router.push({
             pathname: routerPathnames.bestStyles,
             params: { title: "✨  En Yüksek Puanlı Stiller" },
           });
         },500)} style={styles.sectionContainer}>
    <SectionHeader title="✨  En Yüksek Puanlı Stiller" textColor={textColor} />
    <View style={styles.rowBetween}>
      {STYLES.map((style, idx) => (
        <FavoriteStyleBox
          key={idx}
          image={style.image}
          score={style.score}
          textColor={textColor}
        />
      ))}
    </View>
  </Pressable>
);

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