import { Colors } from '@/utils/constants/Colors';
import { useColorScheme } from 'react-native';


export function useThemeColor(
  colorName: keyof typeof Colors.light & keyof typeof Colors.dark,
  props?: { light?: string; dark?: string },
) {
  const theme = useColorScheme() ?? 'light';
  let colorFromProps = undefined
  if (props) {
    colorFromProps = props[theme];
  }

  if (colorFromProps) {
    return colorFromProps;
  } else {
    return Colors[theme][colorName];
  }
}
