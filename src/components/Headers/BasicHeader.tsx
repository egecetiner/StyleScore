import { useThemeColor } from "@/hooks/useThemeColor";
import { View, Text, TouchableOpacity } from "react-native";
import { styles } from "./Headers.styles";
import BackIcon from "@/assets/icons/back.svg";
import { usePathname } from "expo-router";

const Header = ({
  title,
  icon,
  onPressIcon,
  onPressBack,
}: {
  title: string;
  icon?: JSX.Element;
  onPressIcon?: () => void;
  onPressBack?: () => void;
}) => {
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const headerBackground = useThemeColor("headerBackground");
  const pathname = usePathname()
  if (onPressBack) {
    return (
      <View
        style={[
          styles.basicHeader,
          {
            borderColor,
            backgroundColor: headerBackground,
          },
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
           paddingBottom:pathname === "/votedPolls" ? 6: 12,
            }}
          >
            <BackIcon color={textColor} />
          </TouchableOpacity>
          <Text
            style={[
               pathname === "/votedPolls" ? styles.semiHeaderText : styles.basicHeaderText,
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
        },
      ]}
    >
      <Text
        style={[
          pathname === "/votedPolls" ? styles.semiHeaderText : styles.basicHeaderText,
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
          paddingBottom: 9,
          paddingRight: 12,
          paddingLeft: 8,
        }}
      >
        {icon}
      </TouchableOpacity>
    </View>
  );
};

export default Header;
