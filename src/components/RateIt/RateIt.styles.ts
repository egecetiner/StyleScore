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
  },
  voteText: {
    fontSize: 16,
    fontFamily: "IBMPlexSansRegular",
    fontWeight: "medium",
  },
  voteNumber: {
    fontSize: 14,
    fontFamily: "SenBold",
    marginLeft: 5,
  },
  belowStars: {
    marginTop: 4,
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
  },
  scoreText: {
    fontSize: 16,
    fontFamily: "IBMPlexSansBold",
    fontWeight: "bold",
    marginRight: 16,
  },
  starsContainer: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 16,
    marginBottom: 10,
  },
  rowContainer: {
    display: "flex",
    flexDirection: "row",
    marginRight: 16,
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    marginBottom: 16,
  },
  favResponseContainer: {
    flexDirection: "row",
    display: "flex",
    alignItems: "center",
    marginTop: 10,
    marginLeft: 16
  },
  responseContainer: {
    flexDirection: "row",
    display: "flex",
    alignItems: "center",
    marginTop: 10,
  },
});
