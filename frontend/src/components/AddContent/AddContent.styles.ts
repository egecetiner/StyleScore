
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pollTitleContainer: {
    marginTop: 16,
  },
  label: {
    fontFamily: "sen-bold",
    fontSize: 16,
    marginHorizontal: 24,
  },
  textInput: {
     textAlignVertical: "center", 
    marginTop: 10,
    height: 46,
    borderRadius: 8,
    paddingLeft: 16,
    paddingRight: 16,
    fontSize: 14,
    fontFamily: "sen-regular",
    borderWidth: 1,
    marginHorizontal: 24,
  },
  mediaContentEmpty: {
    height: 160,
    marginTop: 10,
    borderRadius: 8,
    borderWidth: 1,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 24,
  },
  mediaContent: {
    height: 160,
    marginTop: 10,
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
    borderWidth: 1,
    marginLeft: 24,
  },
  mediaContentContainer: {
    display: "flex",
    alignItems: "center",
    paddingRight: 16
  },

  uploadText: {
    marginTop: 12,
    fontFamily: "sen-regular",
    color: "#0EA5E9",
  },
  mediaContainer: {
    marginTop: 16,
  },
  addMedia: {
    marginLeft: 16,
    width: 110,
    height: 110,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 8,
    display: "flex",
    justifyContent: "center",
    alignItems: "center"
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
    fontFamily: "sen-bold",
    fontSize: 20,
    lineHeight: 20,
  },
  contentContainer: {
    paddingBottom: 20,
  },
  menuText: {
    paddingRight: 16,
    paddingLeft: 16,
    height: 46,
    marginBottom: 0,
    borderRadius: 8,
    borderWidth: 0.5,
    marginHorizontal: 24,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexDirection: "row",
  },
  menuTextLabel: {
    fontSize: 14,
    fontFamily: "sen-regular",
  },
  mediaItemContainer: {
    marginLeft: 16,
    height: 110,
  },
  selectableListContainer: {
    justifyContent: "center",
  },
});