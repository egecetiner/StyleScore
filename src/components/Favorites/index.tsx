import { useThemeColor } from '@/hooks/useThemeColor';
import { ScrollView } from 'react-native';
import BestStylists from './BestStylists';
import Champions from './Champions';
import BestStyles from './BestStyles';

const Favorites = () => {
  const background = useThemeColor('background');
  return (
    <ScrollView style={{ backgroundColor: background, flex: 1, paddingTop: 60 }}>
      <BestStylists  />
      <Champions />
      <BestStyles />
    </ScrollView>
  );
};

export default Favorites; 