import { useThemeColor } from "@/hooks/useThemeColor";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import BackIcon from "@/assets/icons/back.svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const OtherProfileHeader = ({
  title,
  icon,
  onPressIcon,
  onPressBack,
}: {
  title: string;
  icon: any;
  onPressIcon?: () => void;
  onPressBack: () => void;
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
      <View style={styles.leftContainer}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={onPressBack}
          style={styles.backButton}
        >
          <BackIcon width={18} height={18} color={textColor} />
        </TouchableOpacity>

        <Text
          style={[
            styles.title,
            { color: textColor },
          ]}
        >
          {title}
        </Text>
      </View>

      <TouchableOpacity
        onPress={onPressIcon}
        style={styles.rightIconContainer}
      >
        {icon}
      </TouchableOpacity>
    </View>
  );
};

export default OtherProfileHeader;

const styles = StyleSheet.create({
  profileHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  leftContainer: {
    height: 45,
    flexDirection: "row",
    alignItems: "flex-end",
  },

  backButton: {
    width: 55,
    height: 45,
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 6,
  },

  title: {
    paddingTop: 5,
    paddingBottom: 10,
    fontSize: 24,
    lineHeight: 30,
    fontFamily: "IBMPlexSansSemiBold",
  },

  rightIconContainer: {
    height: 45,
    alignItems: "flex-end",
    justifyContent: "center",
    paddingBottom: 9,
    paddingRight: 12,
    paddingLeft: 8,
  },
});
