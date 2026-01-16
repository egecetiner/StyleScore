import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({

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
    marginTop: 16,
    marginHorizontal: 16,
    flexDirection: "row",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pollChoiceNumber: {
    fontFamily: "Sen",
    fontSize: 28,
  },
  pollChoicePercentage: {
    fontSize: 12,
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
  percentageContainer: {
    height: 20,
    display: "flex",
    alignItems: "center",
    width: "100%",
    position: "absolute",
    justifyContent: "center",
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    bottom: -12,
    zIndex: 100,
    borderRadius: 8,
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
    marginLeft: 8,
  },
  actionContainer: {
    flexDirection: "row",
    display: "flex",
    alignItems: "center",
    marginLeft: 16,
  },
  iconButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 8,
    marginTop: 12,
    paddingTop: 20,
    paddingBottom: 16,
  },
  iconButtonWithMargin: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 8,
    paddingLeft: 8,
    marginTop: 12,
    paddingTop: 20,
    paddingBottom: 16,
  },
  container: {
    // Base container for poll - borderColor and marginBottom applied dynamically
  },
});
