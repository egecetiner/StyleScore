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
  buttonContainer: {
    marginTop: 10,
    marginHorizontal: 24,
    height: 48,
    borderRadius: 10,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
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
  listStyle: {
    paddingTop: 45
  },
  header: {
    position: "absolute",
    top: 0,
    right: 0,
    left: 0,
    elevation: 4,
    zIndex: 1,
    flex: 1,
    flexDirection: "row",
    paddingBottom: 15,
    paddingRight: 12,
    justifyContent: "space-between",
    borderBottomWidth: 1,
    height: 45,
    overflow: "hidden",
  },
  filterIconContainer: {
    height: 30,
    width: 30,
    alignItems: "flex-end",
    justifyContent: "flex-end",
  },
  semiHeaderText: {
    fontSize: 25,
    lineHeight: 30,
    fontFamily: "IBMPlexSansSemiBold",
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
});
