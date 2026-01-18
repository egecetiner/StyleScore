import { View, Text, Dimensions, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { BlurView } from 'expo-blur';

const ITEM_WIDTH = (Dimensions.get('window').width - 63) / 2;

interface FavoriteStyleBoxProps {
  image: any;
  score: string;
}

const FavoriteStyleBox = ({ image, score }: FavoriteStyleBoxProps) => {
  return (
    <View style={styles.container}>
      <Image
        contentFit="cover"
        style={styles.image}
        source={image}
      />
      <BlurView
        intensity={100}
        tint="extraLight"
        style={styles.badge}
      >
        <Text style={styles.score}>{score}</Text>
      </BlurView>
    </View>
  );
};

export default FavoriteStyleBox;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  image: {
    height: 200,
    width: ITEM_WIDTH,
    borderRadius: 10,
  },
  badge: {
    height: 25,
    width: 35,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    left: 0,
    bottom: 0,
    zIndex: 10,
    overflow: 'hidden',
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 8,
  },
  score: {
    fontSize: 12,
    fontFamily: 'ibmplexsans-bold',
    color: 'black',
  },
});
