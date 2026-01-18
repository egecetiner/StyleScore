import { Dimensions, StyleSheet } from "react-native";

const { height } = Dimensions.get("window");

export const styles = StyleSheet.create({
  slideContainer: {
    width: Dimensions.get("window").width,
  },
  activeIndicator: {
    width: 10,
  },
  inactiveIndicator: {
    width: 5,
  },
  container: {
    flex: 1,
  },
  slide: {
    justifyContent: "center",
    alignItems: "center",
    height: height - 352,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
  },
  image: {
    position: "absolute",
    bottom: 0,
  },
  textContainer: {
    marginTop: 34,
    marginLeft: 30,
    marginRight: 30,
  },
  title: {
    fontFamily: "sen-bold",
    fontSize: 40,
    lineHeight: 56,
  },
  description: {
    fontFamily: "sen-regular",
    fontSize: 16,
    lineHeight: 26,
    marginTop: 10,
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    paddingLeft: 30,
    alignItems: "center",
  },
  indicatorContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginVertical: 20,
  },
  indicator: {
    marginRight: 8,
    height: 5,
    borderRadius: 5,
  },
  button: {
    width: 190,
    height: 70,
    borderTopLeftRadius: 34,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    fontFamily: "sen-bold",
    fontSize: 18,
  },
});