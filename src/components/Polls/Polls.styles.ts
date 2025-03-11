import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 30,
    flexGrow: 1,
  },
  label: {
    fontFamily: "SenBold",
    fontSize: 16,
    marginHorizontal: 24,
    marginBottom: 10,
  },
  itemContainer: {
    marginLeft: 32,
    marginRight: 32,
    paddingBottom: 15,
    paddingTop: 15,
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  buttonContainer: {
    marginTop: 10,
    marginHorizontal: 24,
    height: 48,
    borderRadius: 10,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  iconContainer: {
    marginRight: 16,
  },
  row: {
    flexDirection: "row",
  },
  text: {
    fontSize: 16,
    lineHeight: 20,
    fontFamily: "IBMPlexSansRegular",
  },
  borderBottom: {
    borderBottomWidth: 1,
  },
  filterContainer: {
    display: "flex",
    justifyContent: "space-between",
    flexGrow: 1,
  },
  filterTop: { height: 360 },
  filterSectionContainer: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    marginRight: 24,
    marginTop: 20,
  },
});
