import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  pollChoiceContainer: {
    marginLeft: 16,
    marginRight: 16,
    height: 40,
    flexDirection: "row",
    display: "flex",
    alignItems: "center",
    borderRadius: 10,
    justifyContent: "space-between",
    paddingLeft: 23,
  },
  pollChoiceContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  pollChoiceText: {
    fontSize: 16,
    fontFamily: "IBMPlexSansBold",
    marginLeft: 15,
    lineHeight: 20,
  },
  layoutHot: {
    height: 40,
    position: "absolute",
    left: 0,
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
  },
  percentageText: {
    fontSize: 16,
    fontWeight: "bold",
    marginRight: 15,
    fontFamily: "IBMPlexSansBold",
  },
  image: {
    height: 378,
    width: "auto",
  },
  voteNumber: {
    fontSize: 14,
    fontFamily: "SenBold",
    marginLeft: 8,
  },
  actionContainer: {
    flexDirection: "row",
    display: "flex",
    alignItems: "center",
    marginLeft: 16,
  },
  iconButton: {
    paddingTop: 20,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 8,
  },
  iconButtonWithMargin: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 8,
    paddingLeft: 8,
    paddingTop: 20,
    paddingBottom: 16,
  },
  container: {
    // Base container for poll - borderColor applied dynamically
  },
});
