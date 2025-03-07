import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    container: { height: 378, width: "100%" },
    countContainer: {
        height: 25,
        width: 35,
        alignItems: "center",
        justifyContent: "center",
        position: "absolute",
        borderRadius: 10,
        right: 8,
        top: 8,
        zIndex: 10,
        overflow: "hidden"
    },
    count: {
        fontFamily: "IBMPlexSansRegular",
        fontSize: 12,
        color: "white"
    },
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'black',
        justifyContent: 'center',
        alignItems: 'center',
    },
    text: {
        color: 'white',
        fontSize: 150,
        fontWeight: "bold",
        fontFamily: "IBMPlexSansBold",
    },
    carouselContainer: {
        height: 378,
        width: "100%",
        position: "relative",
    },
    imageWrapper: {
        justifyContent: "center",
        alignItems: "center",
    },
    image: {
        width: "100%",
        height: 378,
        resizeMode: "cover",
    },
    smallImage: {
        width: 75,
        height: 75,
        resizeMode: "cover",
        borderRadius: 10
    },
    removeOverlayWrapper: {
        position: "absolute",
        left: 0,
        bottom: 0,
        zIndex: 10,
        width: 70,
        height: 40,
        borderTopRightRadius: 10,
        overflow: "hidden",
    },
    selectWrapper: {
        position: "absolute",
        right: 0,
        bottom: 0,
        zIndex: 10,
        width: 120,
        height: 50,
        borderTopLeftRadius: 10,
        overflow: "hidden",
    },
    selectText:{
        color: 'white',
        fontSize: 16,
        fontWeight: "bold",
        fontFamily: "IBMPlexSansBold",
    },
    removeContainer: {
        flex: 1,
        backgroundColor: "transparent",
        borderTopRightRadius: 10,
    },
    selectContainer: {
        flex: 1,
        backgroundColor: "transparent",
        borderTopRightRadius: 10,
    },
    removePressable: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },
    selectPressable: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },
    video: {
        height: 378,
        backgroundColor: "black",
    },
});
