import { useThemeColor } from '@/hooks/useThemeColor';
import { ScrollView } from 'react-native';
import BestStylists from './BestStylists';
import Champions from './Champions';
import BestStyles from './BestStyles';

const Favorites = () => {
  const background = useThemeColor('background');
  const progressBarBackground = useThemeColor('progressBarBackground');
  const text = useThemeColor('text');
  return (
    <ScrollView style={{ backgroundColor: background, flex: 1, paddingTop: 60 }}>
      <BestStylists textColor={text} progressBarBackground={progressBarBackground} />
      <Champions textColor={text} />
      <BestStyles textColor={text} />
    </ScrollView>
  );
};

export default Favorites; 