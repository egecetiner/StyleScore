import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  voteContainer: {
    flexDirection: "row",
    width: 150,
    height: 40,
    borderRadius: 10,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8
  },
  voteText: {
    fontSize: 16,
    fontFamily: "ibmplexsans-regular",
    fontWeight: "medium",
  },
  voteNumber: {
    fontSize: 14,
    fontFamily: "sen-bold",
    marginLeft: 8,
  },
  belowStars: {
    marginTop: 16,
    display: "flex",
    flexDirection: "row",
    marginLeft: 16,
    marginRight: 16,
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  scoreContainer: {
    display: "flex",
    justifyContent: "center",
    flexDirection: "row",
    alignItems: "center",
    marginRight: 8
  },
  scoreText: {
    fontSize: 16,
    fontFamily: "ibmplexsans-bold",
    fontWeight: "bold",
    marginRight: 16,
  },
  starsContainer: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 16,
  },

  iconButton: {
    paddingLeft: 8,
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 12
  },
  iconButtonWithMargin: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 8,
    paddingLeft: 8,
    paddingTop: 12,
    paddingBottom: 12
  },
  actionsContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
});
