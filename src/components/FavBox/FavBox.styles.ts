import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    titleContainer: {
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        width: 150
    },
    iconStyle: {
        marginBottom: 4
    },
    title: {
        fontFamily: "SenBold",
        fontSize: 20,
        textAlign: "center",
        marginTop: 4,
    },
    imageHot: {
        left: 48,
        height: 155,
        width: 86,
        bottom: -0.167,
        zIndex: 10,
        position: "absolute"
    },
    imageStar: {
        right: 42,
        height: 155,
        width: 100,
        bottom: -0.167,
        zIndex: 10,
        position: "absolute"
    },
    imageRate: {
        left: 48,
        height: 155,
        width: 87,
        bottom: -0.167,
        zIndex: 10,
        position: "absolute"
    },
    imageCompetition: {
        right: 24,
        height: 150,
        width: 150,
        bottom: -0.167,
        zIndex: 10,
        position: "absolute"
    },
    boxHot: {
        position: "relative",
        marginTop: 30,
        width: "90%",
        height: 138,
        borderTopRightRadius: 30,
        borderBottomRightRadius: 30,
        marginBottom: 24,
        justifyContent: "center",
        paddingRight: 40,
        alignItems: "flex-end",
    },
    boxPiece: {
        width: "90%",
        height: 138,
        borderTopLeftRadius: 30,
        borderBottomLeftRadius: 30,
        marginBottom: 24,
        alignSelf: "flex-end",
        justifyContent: "center",
        paddingLeft: 40
    },
    boxRate: {
        width: "90%",
        height: 138,
        borderTopRightRadius: 30,
        borderBottomRightRadius: 30,
        marginBottom: 24,
        justifyContent: "center",
        alignItems: "flex-end",
        paddingRight: 40
    },
    boxCompetition: {
        width: "90%",
        height: 138,
        borderTopLeftRadius: 30,
        borderBottomLeftRadius: 30,
        alignSelf: "flex-end",
        marginBottom: 30,
        justifyContent: "center",
        paddingLeft: 15
    },
});