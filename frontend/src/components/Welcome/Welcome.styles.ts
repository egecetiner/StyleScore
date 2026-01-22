import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    position: "relative",
  },
  title: {
    fontFamily: "sen-bold",
    fontSize: 40,
    textAlign: "center",
  },
  subTitle: {
    fontFamily: "sen-regular",
    fontSize: 16,
    marginTop: 26,
    marginBottom: 32,
    marginHorizontal: 40,
    textAlign: "center",
  },
  ruleRow: {
    flexDirection: "row",
    marginHorizontal: 40,
    alignItems: "center",
  },
  ruleTitle: {
    fontSize: 18,
    fontFamily: "sen-bold",
    marginLeft: 8,
  },
  ruleDescription: {
    fontFamily: "sen-regular",
    fontSize: 16,
    marginTop: 6,
    marginBottom: 20,
    marginHorizontal: 40,
    textAlign: "justify",
  },
  resendButton: {
    marginTop: 16,
    marginBottom: 4,
  },
  resendText: {
    fontFamily: "sen-regular",
    fontSize: 14,
    textDecorationLine: "underline",
  },
  linkButtonsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 4,
  },
  separator: {
    marginBottom: -12,
    marginHorizontal: 12,
    fontSize: 14,
  },
  button: {
    marginTop: 20,
    marginHorizontal: 40,
    height: 48,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    fontFamily: "ibmplexsans-bold",
    fontSize: 14,
  },
});