import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  pollContainer: {
    marginBottom: 16,
  },
  titleContainer: {
    width: "auto",
    paddingVertical: 9,
    backgroundColor: "#F7F7F7",
    paddingLeft: 16,
    paddingRight: 16,
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "bold",
    fontFamily: "IBMPlexSansBold",
    width: "90%",
  },
  textContainer: {
    flex: 1,
    marginLeft: 12,
  },
  voteContainer: {
    marginTop: 4,
    marginHorizontal: 16,
    flexDirection: "row",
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
    color: "white"
  },
  pollChoiceContainer: {
    marginBottom: 8,
    marginHorizontal: 16,
    marginTop: 16,
    flexDirection: "row",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pollChoiceNumber: {
    fontFamily: "Sen",
    fontSize: 35,
  },
  pollChoicePercentage: {
    marginTop: 4,
    textAlign: "center",
    fontFamily: "IBMPlexSansBold",
  },
  smallMediaContainer: {
    width: 75,
    height: 75,
    borderRadius: 10,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  removeContainer: {
    height: 20,
    width: 20,
    position: "absolute",
    top: -7,
    left: -7,
    backgroundColor: "#A52A2A",
    zIndex: 100,
    borderRadius: 10,
  },
  removeText: {
    textAlign: "center",
    color: "white",
    fontFamily: "SenBold",
    fontSize: 20,
    lineHeight: 20,
  },
  voteNumber: {
    fontSize: 14,
    fontFamily: "SenBold",
    marginLeft: 5,
  },
  genderSelectionContainer: {
    flexDirection: "row",
    display: "flex",
    justifyContent: "space-between",
    marginRight: 16,
    alignItems: "center",
  },
  responseContainer: {
    flexDirection: "row",
    display: "flex",
    alignItems: "center",
  },
});
