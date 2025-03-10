import { useAppContext } from "@/context/AppContext";
import { useThemeColor } from "@/hooks/useThemeColor";
import {
  Pressable,
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
} from "react-native";
import FilterIcon from "@/assets/icons/filter.svg";
import BackIcon from "@/assets/icons/back.svg";
import { router } from "expo-router";

const DetailsHeader = ({
  title,
  pathname,
  hasFilter,
}: {
  title: string;
  pathname?: string;
  hasFilter?: boolean;
}) => {
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const { setOpenFilters } = useAppContext();
  return (
    <View
      style={[
        styles.header,
        styles.detailsHeader,
        { borderColor: borderColor },
      ]}
    >
      <View style={styles.detailsHeaderLeft}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <BackIcon color={textColor} />
        </Pressable>
        <Text style={[styles.semiHeaderText, { color: textColor }]}>
          {title}
        </Text>
      </View>
      {hasFilter && pathname ? (
        <TouchableOpacity
          onPress={() => {
            setOpenFilters(pathname);
          }}
          style={styles.filterContainer}
        >
          <FilterIcon color={textColor} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

export default DetailsHeader;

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
  semiHeaderText: {
    fontSize: 25,
    lineHeight: 30,
    fontFamily: "IBMPlexSansSemiBold",
  },
  detailsHeader: {
    paddingTop: 5,
    paddingLeft: 0,
  },
  detailsHeaderLeft: {
    flexDirection: "row",
    display: "flex",
    alignItems: "center",
  },
  backButton: {
    width: 55,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: 30,
  },
  filterContainer: {
    height: 30,
    width: 30,
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "flex-end",
    paddingBottom: 5,
  },
});
