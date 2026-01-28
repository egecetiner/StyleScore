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
    fontFamily: "sen-bold",
    fontSize: 16,
    marginHorizontal: 24,
    marginBottom: 10,
  },
  buttonContainer: {
    marginHorizontal: 24,
    height: 48,
    borderRadius: 10,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 20
  },
  filterSectionContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginRight: 24,
    marginTop: 20,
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
    fontFamily: "ibmplexsans-semibold",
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
  listStyle: {
    paddingTop: 45,
    flexGrow: 1,
  },
  gridItemContainer: {
    marginBottom: 1,
  },
  gridContainer: {
    borderTopWidth: 1,
    paddingTop: 1,
  },
  gridColumnWrapper: {
    justifyContent: "space-between",
  },
  flexContainer: {
    flex: 1,
  },
  stickyProgressBar: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'ibmplexsans-regular',
    fontSize: 16,
    opacity: 0.6
  },
});
