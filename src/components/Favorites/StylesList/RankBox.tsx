import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useThemeColor } from '@/hooks/useThemeColor';

interface FavoriteStylistBoxProps {
  image: any;
  name: string;
  point: string;
  borderColor: string;
  textColor: string;
  rank: number;
}

const RankBox = ({
  image,
  name,
  point,
  borderColor,
  textColor,
  rank,
}: FavoriteStylistBoxProps) => {
  const background = useThemeColor('background');

  return (
    <View style={styles.container}>
      <View style={[styles.avatarWrapper, { borderColor }]}>
        <Image
          contentFit="cover"
          source={image}
          style={[styles.avatarImage, { borderColor: background }]}
        />
        <View style={[styles.rankBadge, { backgroundColor: borderColor }]}>
          <Text style={[styles.rankText, { color: background }]}>
            {rank}
          </Text>
        </View>
      </View>

      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        style={[styles.nameText, { color: textColor }]}
      >
        {name}
      </Text>
      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        style={[styles.pointText, { color: textColor }]}
      >
        {point} Puan
      </Text>
    </View>
  );
};

export default RankBox;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: 100,
    justifyContent: 'flex-end',
  },
  avatarWrapper: {
    borderRadius: 100,
    borderWidth: 2,
    width: 85,
    height: 85,
    marginBottom: 16,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 100,
    borderWidth: 1,
  },
  rankBadge: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 100,
    bottom: -14,
    left: 28.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 14,
    fontFamily: 'ibmplexsans-bold',
    textAlign: 'center',
  },
  nameText: {
    fontSize: 14,
    fontFamily: 'ibmplexsans-bold',
  },
  pointText: {
    fontSize: 12,
    fontFamily: 'ibmplexsans-regular',
    marginTop: 2,
  },
});
