import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  choiceContainer: {
    marginHorizontal: 8,
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  pollChoiceContainerLeft: {
    marginLeft: 8,
    marginRight: 8,
  },
  pollChoiceContainerRight: {
    marginLeft: 8,
    marginRight: 8,
  },
  choiceContainerTop: {
    marginTop: 16,
  },
  choiceContainerBottom: {
    marginTop: 12,
  },
  pollChoiceContainer: {
    height: 40,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EBECEC",
    borderRadius: 10,
    paddingLeft: 8,
    paddingRight: 8,
    justifyContent: "space-between",
  },
  pollChoiceText: {
    fontSize: 14,
    fontWeight: "bold",
    fontFamily: "IBMPlexSansBold",
    marginLeft: 5,
  },
  percentageText: {
    fontSize: 14,
    fontWeight: "bold",
    fontFamily: "IBMPlexSansBold",
    marginRight: 5,
  },
  layoutHot: {
    backgroundColor: "rgba(46, 46, 46, 0.2)",
    height: 40,
    position: "absolute",
    left: 0,
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
  },
  voteNumber: {
    marginLeft: 8,
    fontSize: 14,
    fontFamily: "SenBold",
  },
  genderSelectionContainer: {
    flexDirection: "row",
    display: "flex",
    justifyContent: "space-between",
    marginRight: 16,
    alignItems: "center",
    marginTop: 12,
  },
  responseContainer: {
    flexDirection: "row",
    display: "flex",
    alignItems: "center",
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
