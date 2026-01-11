import { View, StyleSheet, Pressable } from 'react-native';
import FavoriteStylistBox from './FavoriteStylistBox';
import RandomGirl from "@/assets/images/randomGirl.png";
import Person1 from "@/assets/images/person1.webp";
import Person2 from "@/assets/images/person2.webp";
import SectionHeader from './SectionHeader';
import { router } from 'expo-router';
import { routerPathnames } from '@/utils/constants/routes';
import { debounce } from '@/utils/scripts/basicScripts';

const CHAMPIONS = [
  { image: RandomGirl, name: 'egectnr', point: '688', borderColor: '#EDBE1A' },
  { image: Person2, name: 'asddas1123', point: '477', borderColor: '#B8B8B8' },
  { image: Person1, name: 'oguzhan_kocmar', point: '344', borderColor: '#E68A00' },
];

const Champions = ({ textColor }: { textColor: string }) => (
  <Pressable onPress={debounce(() => {
    router.push({
      pathname: routerPathnames.champs,
      params: { title: "👑  Yarışma Şampiyonası" },
    });
  }, 500)} style={styles.sectionContainer}>
    <SectionHeader title="👑  Yarışma Şampiyonası" textColor={textColor} />
    <View style={styles.rowBetween}>
      {CHAMPIONS.map((champ) => (
        <FavoriteStylistBox
          key={champ.name}
          image={champ.image}
          name={champ.name}
          point={champ.point}
          borderColor={champ.borderColor}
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

export default Champions; 