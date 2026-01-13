import { useThemeColor } from "@/hooks/useThemeColor";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ProfileHeader = ({
  title,
  icon,
  onPressIcon,
}: {
  title: string;
  icon: any;
  onPressIcon?: () => void;
}) => {
  const textColor = useThemeColor("text");
  const headerBackground = useThemeColor("background");
  const insets = useSafeAreaInsets();

  const headerStyle = [
    styles.profileHeader,
    {
      backgroundColor: headerBackground,
      paddingTop: insets.top - 5,
      height: 40 + insets.top,
    },
  ];

  return (
    <View style={headerStyle}>
      <Text style={[styles.title, { color: textColor }]}>
        {title}
      </Text>

      <TouchableOpacity
        onPress={onPressIcon}
        style={styles.rightIconContainer}
      >
        {icon}
      </TouchableOpacity>
    </View>
  );
};

export default ProfileHeader;

const styles = StyleSheet.create({
  profileHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  title: {
    paddingTop: 5,
    paddingBottom: 10,
    paddingLeft: 21,
    paddingRight: 12,
    fontSize: 24,
    lineHeight: 30,
    fontFamily: "IBMPlexSansSemiBold",
  },

  rightIconContainer: {
    height: 45,
    alignItems: "flex-end",
    justifyContent: "center",
    paddingBottom: 4,
    paddingRight: 16,
    paddingLeft: 8,
  },
});
