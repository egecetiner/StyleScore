import { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { Asset } from 'expo-asset';

import { PollType } from '@/utils/types';
import FavBox from '@/components/FavBox';
import { useThemeColor } from '@/hooks/useThemeColor';

const Favorites = () => {
  const [loading, setLoading] = useState(true);
  const background = useThemeColor('background');

  useEffect(() => {
    const preloadAssets = async () => {
      try {
        const images = [
          require('@/assets/images/best-hot.png'),
          require('@/assets/images/star-pieces.png'),
          require('@/assets/images/top-rated.png'),
          require('@/assets/images/competition-winners.png'),
        ];

        await Promise.all(images.map((image) => Asset.fromModule(image).downloadAsync()));
        setLoading(false);
      } catch (error) {
        console.error('Error preloading assets:', error);
        setLoading(false);
      }
    };

    preloadAssets();
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#000" />
      </View>
    );
  }

  const pollTypes = [
    PollType.HotOrNot,
    PollType.BestPiece,
    PollType.RateIt,
    PollType.Competition,
  ];

  return (
    <ScrollView showsVerticalScrollIndicator={false} style={[styles.container, { backgroundColor: background }]}>
      {pollTypes.map((type) => (
        <FavBox key={type} type={type} />
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default Favorites;
