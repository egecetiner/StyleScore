import { useThemeColor } from "@/hooks/useThemeColor";
import { View, Text, TouchableOpacity, ViewStyle } from "react-native";
import { styles } from "./Headers.styles";
import BackIcon from "@/assets/icons/back.svg";
import { usePathname } from "expo-router";
import { hookPathnames } from "@/utils/constants/routes";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const Header = ({
  title,
  icon,
  onPressIcon,
  onPressBack,
  containerStyle
}: {
  title: string;
  icon?: JSX.Element;
  onPressIcon?: () => void;
  onPressBack?: () => void;
  containerStyle?: ViewStyle;
}) => {
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const headerBackground = useThemeColor("headerBackground");
  const pathname = usePathname()
  const insets = useSafeAreaInsets();
  if (onPressBack) {
    return (
      <View
        style={[
          styles.basicHeader,
          {
            borderColor,
            backgroundColor: headerBackground,
            paddingTop: insets.top - 5,
            height: 40 + insets.top,

          },
          containerStyle,
        ]}
      >
        <View
          style={{
            height: 45,
            flexDirection: "row",
            display: "flex",
            alignItems: "flex-end",
          }}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={onPressBack}
            style={{
              width: 55,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              height: 45,
              paddingBottom: 6,
            }}
          >
            <BackIcon width={18} height={18} color={textColor}  />
          </TouchableOpacity>
          <Text
            style={[
              pathname === hookPathnames.votedPolls ? styles.semiHeaderText : styles.basicHeaderText,
              { color: textColor, paddingBottom: 10 },
            ]}
          >
            {title}
          </Text>
        </View>

        <TouchableOpacity
          onPress={onPressIcon}
          style={{
            height: 45,
            alignItems: "flex-end",
            justifyContent: "center",
            paddingBottom: 9,
            paddingRight: 12,
            paddingLeft: 8,
          }}
        >
          {icon}
        </TouchableOpacity>
      </View>
    );
  }
  return (
    <View
      style={[
        styles.basicHeader,
        {
          borderColor,
          backgroundColor: headerBackground,
          paddingTop: insets.top - 5,
          height: 40 + insets.top,

        },
        containerStyle,
      ]}
    >
      <Text
        style={[
          pathname === hookPathnames.votedPolls ? styles.semiHeaderText : styles.basicHeaderText,
          {
            color: textColor,
            paddingLeft: 21,
            paddingBottom: 10,
            paddingRight: 12,
          },
        ]}
      >
        {title}
      </Text>
      <TouchableOpacity
        onPress={onPressIcon}
        style={{
          height: 45,
          alignItems: "flex-end",
          justifyContent: "center",
          paddingBottom: 4,
          paddingRight: 16,
          paddingLeft: 8,                      
        }}
      >
        {icon}
      </TouchableOpacity>
    </View>
  );
};

export default Header;
