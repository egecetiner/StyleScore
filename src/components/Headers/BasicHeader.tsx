import { useThemeColor } from "@/hooks/useThemeColor";
import { View, Text, StyleSheet } from "react-native";

const Header = ({ title }: { title: string }) => {
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  return (
    <View style={[styles.header, { borderColor: borderColor }]}>
      <Text style={[styles.headerText, { color: textColor }]}>{title}</Text>
    </View>
  );
};

export default Header;

const styles = StyleSheet.create({
  header: {
    display: "flex",
    flexDirection: "row",
    marginTop: 50,
    paddingLeft: 21,
    paddingBottom: 10,
    paddingRight: 12,
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
  },
  headerText: {
    paddingTop: 5,
    fontSize: 30,
    lineHeight: 30,
    fontFamily: "IBMPlexSansSemiBold",
  },
});
