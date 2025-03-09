import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    pollContainer: {
        marginBottom: 16
    },
    countContainer: {
        height: 25,
        width: 40,
        backgroundColor: "#BFA5A8",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 20,
        position: "absolute",
        zIndex: 100,
        right: 16,
        top: 16
    },
    count: {
        fontSize: 12,
        fontFamily: "IBMPlexSansRegular",
        fontWeight: "regular"
    },
    voteContainer: {
        flexDirection: "row",
        width: 150,
        height: 40,
        borderRadius: 10,
        display: "flex",
        justifyContent: "center",
        alignItems: "center"
    },
    voteText: {
        fontSize: 16,
        fontFamily: "IBMPlexSansRegular",
        fontWeight: "medium",
    },
    voteNumber: {
        fontSize: 14,
        fontFamily: "SenBold",
        marginTop: 10
    },
    belowStars: {
        marginTop: 4,
        display: "flex",
        flexDirection: "row",
        marginLeft: 16,
        marginRight: 24,
        justifyContent: "space-between",
        alignItems: "center"
    },
    scoreContainer: {
        display: "flex",
        justifyContent: "center",
        flexDirection: "row",
        alignItems: "center"
    },
    scoreText: {
        fontSize: 16,
        fontFamily: "IBMPlexSansBold",
        fontWeight: "bold",
        marginRight: 16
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
        justifyContent: "space-between"
    }
});
