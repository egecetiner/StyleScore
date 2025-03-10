import { useAppContext } from "@/context/AppContext";
import { useThemeColor } from "@/hooks/useThemeColor";
import { TouchableOpacity, View, StyleSheet } from "react-native";
import Logo from "@/assets/icons/logo.svg";
import Filter from "@/assets/icons/filter.svg";

const Header = ({pathname}: {pathname: string}) => {
  const { setOpenFilters } = useAppContext();
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");

  return (
    <View style={[styles.header, { borderColor: borderColor }]}>
      <Logo color={textColor} />
      <TouchableOpacity
        onPress={() => {
          setOpenFilters(pathname);
        }}
        style={styles.filterContainer}
      >
        <Filter color={textColor} />
      </TouchableOpacity>
    </View>
  );
};

export default Header;

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    marginTop: 50,
    paddingLeft: 21,
    paddingBottom: 15,
    paddingRight: 12,
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
  },
  filterContainer: {
    height: 30,
    width: 30,
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "flex-end",
  },
});
