import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
    container: {
      position: "relative",
    },
    title: {
      fontFamily: "SenBold",
      fontSize: 40,
      textAlign: "center",
    },
    subTitle: {
      fontFamily: "Sen",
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
      fontFamily: "SenBold",
      marginLeft: 8,
    },
    ruleDescription: {
      fontFamily: "Sen",
      fontSize: 16,
      marginTop: 6,
      marginBottom: 20,
      marginHorizontal: 40,
      textAlign: "justify",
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
      fontFamily: "IBMPlexSansBold",
      fontSize: 14,
    },
  });