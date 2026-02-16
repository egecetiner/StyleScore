import { useThemeColor } from "@/hooks/useThemeColor";
import { View, Text, TouchableOpacity, StyleSheet, Platform } from "react-native";
import BackIcon from "@/assets/icons/back.svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ProfileHeaderProps } from "@/utils/types";

const ProfileHeader = ({ title, icon, onPressIcon, onPressBack, secondaryIcon, onPressSecondaryIcon }: ProfileHeaderProps) => {
  const textColor = useThemeColor("text");
  const headerBackground = useThemeColor("background");
  const insets = useSafeAreaInsets();
  const headerHeight = Platform.OS === 'android' && insets.top < 30 ? 45 : 40;
  const headerPaddingTop = Platform.OS === 'android' && insets.top < 30 ? 5 : 0;

  // onPressBack varsa OtherProfile, yoksa Profile stilleri
  const isOtherProfile = !!onPressBack;

  const headerStyle = [
    styles.profileHeader,
    {
      backgroundColor: headerBackground,
      paddingTop: insets.top - 5 + headerPaddingTop,
      height: headerHeight + insets.top,
    },
  ];

  return (
    <View style={headerStyle}>
      <View style={styles.leftContainer}>
        {isOtherProfile && (
          <TouchableOpacity
            activeOpacity={1}
            onPress={onPressBack}
            style={styles.backButton}
          >
            <BackIcon width={18} height={18} color={textColor} />
          </TouchableOpacity>
        )}
        <Text
          style={[
            styles.title,
            { color: textColor },
            isOtherProfile ? {} : { paddingLeft: 21 },
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {title}
        </Text>
      </View>
      <View style={styles.rightContainer}>
        {secondaryIcon && (
          <TouchableOpacity onPress={onPressSecondaryIcon} style={styles.leftIconContainer}>
            {secondaryIcon}
          </TouchableOpacity>
        )}
        {icon && (
          <TouchableOpacity onPress={onPressIcon} style={styles.rightIconContainer}>
            {icon}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export default ProfileHeader;

const styles = StyleSheet.create({
  profileHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  leftContainer: {
    height: 45,
    flexDirection: "row",
    alignItems: "center",
    flex: 1, // Allow this container to take up available space
  },
  rightContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  backButton: {
    width: 55,
    height: 45,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontFamily: "ibmplexsans-semibold",
    flex: 1, // Ensure text takes up available space for truncation
  },
  titleContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  rightIconContainer: {
    height: 45,
    justifyContent: "center",
    paddingRight: 20,
    paddingLeft: 10,
  },
  leftIconContainer: {
    height: 45,
    justifyContent: "center",
    paddingRight: 10,
    paddingLeft: 16,
  },
});

