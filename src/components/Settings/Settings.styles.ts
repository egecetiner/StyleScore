
import { Dimensions, StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    container: {
      flex: 1,
    },
    iconContainer: {
      marginTop: 30,
      alignSelf: "center",
    },
    infoText: {
      marginTop: 20,
      textAlign: "center",
      fontFamily: "sen-regular",
      fontSize: 16,
      marginHorizontal: 24,
      marginBottom: 10,
      lineHeight: 25,
    },
    headerText: {
      textAlign: "center",
      fontFamily: "sen-bold",
      fontSize: 20,
    },
    headerContainer: {
      marginTop: 10,
      paddingHorizontal: 24,
      paddingBottom: 15,
      borderBottomWidth: 1,
    },
    row: {
      height: 70,
      borderBottomWidth: 1,
      marginLeft: 48,
      paddingRight: 40,
      display: "flex",
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
    },
    containerTitle: {
      fontFamily: "sen-regular",
      fontSize: 18,
    },
    rightArrowContainer: {
      display: "flex",
      width: 20,
      height: 20,
      justifyContent: "center",
      alignItems: "center",
    },
    contentContainer: {
      paddingBottom: 20,
    },
    textInput: {
      fontSize: 14,
      fontFamily: "sen-regular",
      alignSelf: "center",
      paddingVertical: "auto",
      marginRight: 24,
      marginLeft: 24,
      width: Dimensions.get("window").width - 48,
      marginBottom: 16,
      borderWidth: 0.5,
      borderRadius: 8,
      display: "flex",
      paddingRight: 16,
      paddingLeft: 16,
      paddingBottom: 8,
      paddingTop: 8,
      height: 48,
    },
    buttonContainer: {
      marginTop: 8,
      marginBottom: 24,
      marginHorizontal: 24,
      height: 48,
      borderRadius: 10,
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
    },
  });