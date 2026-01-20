import { useThemeColor } from '@/hooks/useThemeColor';
import { Platform, ScrollView, StyleSheet } from 'react-native';
import BestStylists from './BestStylists';
import Champions from './Champions';
import BestStyles from './BestStyles';

const Favorites = () => {
  const background = useThemeColor('background');

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: background }]}
      contentContainerStyle={styles.contentContainerStyle}
    >
      <BestStylists />
      <Champions />
      <BestStyles />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: Platform.select({
      android: 40,
      ios: 60,
      default: 40,
    }),
  },
  contentContainerStyle: {
    justifyContent: "space-between",
    flexGrow: 1,
  },
});

export default Favorites;
