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

    description: {
        fontFamily: "sen-regular",
        fontSize: 16,
        textAlign: "justify",
        marginTop: 20,
        marginBottom: 32,
        marginHorizontal: 40,
    },

    textInput: {
        fontSize: 14,
        fontFamily: "sen-regular",
        alignSelf: "stretch",
        marginHorizontal: 40,
        marginBottom: 24,
        borderWidth: 0.5,
        borderRadius: 8,
        paddingHorizontal: 16,
        height: 48,
    },

    button: {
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

    footer: {
        marginTop: 24,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
    },

    footerText: {
        lineHeight: 17,
        fontFamily: "ibmplexsans-regular",
        fontSize: 14,
    },

    loginText: {
        color: "#4D81E7",
        fontFamily: "ibmplexsans-bold",
        lineHeight: 17,
        fontSize: 14,
        marginLeft: 6,
    },
    loginRow: {
        marginTop: 24,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
    },

    loginText2: {
        fontFamily: "ibmplexsans-regular",
        fontSize: 14,
        lineHeight: 17,
    },

    loginLink: {
        marginLeft: 6,
        fontFamily: "ibmplexsans-bold",
        fontSize: 14,
        lineHeight: 17,
        color: "#4D81E7",
    },

    errorText: {
        fontSize: 12,
        fontFamily: "ibmplexsans-regular",
        marginHorizontal: 40,
        marginTop: -20,
        marginBottom: 20,
    },
});
