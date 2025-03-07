import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    container: {
        marginHorizontal: 12,
        marginVertical: 14,
        borderRadius: 15,
        overflow: "hidden",
    },
    openProgressBarContent: {
        flex: 1,
        justifyContent: "space-between",
        paddingVertical: 15,
        paddingLeft: 25,
        paddingRight: 25,
    },
    closeProgressBarContent: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingLeft: 30,
        paddingRight: 25,
        height: "100%",
    },
    closeProgressBarOutside: {
        width: 250,
        height: 5,
        borderRadius: 10
    },
    closeProgressBarInside: {
        height: 5,
        borderRadius: 10
    },
    openProgressBarOutside: {
        width: "100%",
        height: 5,
        borderRadius: 10
    },
    openProgressBarInside: {
        height: 5,
        borderRadius: 10
    },
    openProgressBarCount: {
        fontSize: 14,
        fontFamily: "IBMPlexSansRegular",
        fontWeight: "medium",
        textAlign: "right"
    },
    openProgressBarText: {
        fontSize: 16,
        fontFamily: "IBMPlexSansRegular",
        fontWeight: "medium",
        width: "80%"
    },
    openProgressBarTextContainer: {
        flexDirection: "row",
        justifyContent: "space-between",
        width: "100%",
    },
    arrow: {
        width: 50,
        display: "flex",
        alignItems: "flex-end"
    },
});


