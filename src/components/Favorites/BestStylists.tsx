import { View, Text, Dimensions, StyleSheet, Pressable } from 'react-native';
import SectionHeader from './SectionHeader';
import { router } from 'expo-router';
import { routerPathnames } from '@/utils/constants/routes';
import { useThemeColor } from '@/hooks/useThemeColor';

const STYLISTS = [
  { name: 'egectnr', point: 567, color: '#EDBE1A', id: 11 },
  { name: 'senem12', point: 323, color: '#B8B8B8', id: 101 },
  { name: 'asd13d', point: 25, color: '#E68A00', id: 102 },
];

const STYLIST_BOX_HEIGHT = (Dimensions.get('window').height - 674) / 5;
const MIN_WIDTH = 250; // minimum genişlik
const MAX_WIDTH = Dimensions.get("window").width - 48;;

const getBoxWidth = (point: number) => {
  const maxPoint = STYLISTS[0].point; // stilistler listesindeki en yüksek point
  const width = MIN_WIDTH + (point / maxPoint) * (MAX_WIDTH - MIN_WIDTH);
  return width;
};

const BestStylists = () => {
  const progressBarBackground = useThemeColor('progressBarBackground');
  return (
    <Pressable onPress={() => {
      router.navigate({
        pathname: routerPathnames.stylists,
        params: { title: "👑  En İyi Stilistler" },
      });
    }} style={styles.sectionContainer}>
      <SectionHeader title="👑  En İyi Stilistler" />
      <View style={[styles.stylistList, { backgroundColor: progressBarBackground }]}>
        {STYLISTS.map((stylist) => (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              router.navigate({
                pathname: "/otherProfile",
                params: { userId: stylist.id },
              });
            }}
            key={stylist.name}
            style={[
              styles.stylistBox,
              { backgroundColor: stylist.color, height: STYLIST_BOX_HEIGHT, width: getBoxWidth(stylist.point) },
            ]}
          >
            <Text style={[styles.stylistName]} >{stylist.name}</Text>
            <Text style={styles.stylistName}>{stylist.point} Puan</Text>
          </Pressable>
        ))}
      </View>
    </Pressable>
  )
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
    alignItems: 'flex-end',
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
    fontFamily: 'IBMPlexSansBold',
    color: 'black',
  },
});

export default BestStylists; 