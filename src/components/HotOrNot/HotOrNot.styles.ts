import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  pollContainer: {
    marginBottom: 16,
  },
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
    marginLeft: 10,
  },
  actionContainer: {
    flexDirection: "row",
    display: "flex",
    justifyContent: "space-between",
    marginRight: 16,
    alignItems: "center",
    marginTop: 20,
  },
  leftActionsContainer: {
    flexDirection: "row",
    display: "flex",
    alignItems: "center",
    marginLeft: 16,
    justifyContent: "space-between",
    flex: 1,
  },
  iconButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconButtonWithMargin: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 15,
  },
  rightAlignedButton: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 8,
  },
  leftAlignedActions: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 8,
  },
});
