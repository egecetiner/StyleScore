import { View, Text, Dimensions, StyleSheet, Pressable } from 'react-native';
import SectionHeader from './SectionHeader';
import { router } from 'expo-router';
import { routerPathnames } from '@/utils/constants/routes';
import { debounce } from '@/utils/scripts/basicScripts';

const STYLISTS = [
  { name: 'egectnr', point: 567, color: '#EDBE1A' },
  { name: 'senem12', point: 323, color: '#B8B8B8' },
  { name: 'asd13d', point: 25, color: '#E68A00' },
];

const STYLIST_BOX_HEIGHT = (Dimensions.get('window').height - 674) / 5;

const BestStylists = ({ textColor, progressBarBackground }: { textColor: string; progressBarBackground: string }) => (
  <Pressable onPress={debounce(() => {
    router.push({
      pathname: routerPathnames.stylists,
      params: { title: "🏆  En İyi Stilistler" },
    });
  }, 500)} style={styles.sectionContainer}>
    <SectionHeader title="🏆  En İyi Stilistler" textColor={textColor} />
    <View style={[styles.stylistList, { backgroundColor: progressBarBackground }]}>
      {STYLISTS.map((stylist) => (
        <View
          key={stylist.name}
          style={[
            styles.stylistBox,
            { backgroundColor: stylist.color, height: STYLIST_BOX_HEIGHT },
          ]}
        >
          <Text style={styles.stylistName}>{stylist.name}</Text>
          <Text style={styles.stylistName}>{stylist.point} Puan</Text>
        </View>
      ))}
    </View>
  </Pressable>
);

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
    alignItems: 'center',
    paddingLeft: 24,
  },
  stylistBox: {
    width: '100%',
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
    fontFamily: 'IBMPlexSansBold',
    color: 'black',
  },
});

export default BestStylists; 