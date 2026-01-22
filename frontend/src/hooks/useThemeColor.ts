import { Colors } from '@/utils/constants/Colors';
import { useThemeContext } from '@/context/ThemeContext';

export function useThemeColor(
  colorName: keyof typeof Colors.light & keyof typeof Colors.dark,
  props?: { light?: string; dark?: string },
) {
  const { colors, colorScheme } = useThemeContext();

  if (props) {
    const colorFromProps = props[colorScheme];
    if (colorFromProps) {
      return colorFromProps;
    }
  }

  return colors[colorName];
}
