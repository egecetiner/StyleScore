import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
    container: {},

    title: {
        fontFamily: "sen-bold",
        fontSize: 40,
        marginBottom: 30,
        textAlign: "center",
    },

    socialRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginHorizontal: 40,
    },

    socialButton: {
        flex: 1,
        height: 48,
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "row",
        paddingHorizontal: 12,
        marginRight: 5,
    },

    socialButtonLeft: {
        marginLeft: 5,
        marginRight: 0,
    },

    socialText: {
        fontFamily: "ibmplexsans-bold",
        fontSize: 14,
        marginLeft: 8,
        marginRight: 10,
    },

    appleIcon: {
        marginBottom: 1.5,
    },

    dividerRow: {
        flexDirection: "row",
        alignItems: "center",
        marginVertical: 24,
        marginHorizontal: 40,
    },

    divider: {
        flex: 1,
        borderWidth: 0.5,
        height: 0,
    },

    orText: {
        marginHorizontal: 16,
        fontFamily: "ibmplexsans-regular",
        fontSize: 12,
    },

    textInput: {
        fontSize: 14,
        fontFamily: "sen-regular",
        alignSelf: "stretch",
        marginHorizontal: 40,
        marginBottom: 16,
        borderWidth: 0.5,
        borderRadius: 8,
        paddingHorizontal: 16,
        height: 48,
    },

    passwordInput: {
        marginBottom: 24,
        paddingRight: 48,
    },

    eyeButton: {
        position: "absolute",
        right: 42,
        top: 0,
        height: 48,
        width: 48,
        justifyContent: "center",
        alignItems: "center",
    },

    submitButton: {
        marginHorizontal: 40,
        height: 48,
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center",
    },

    submitText: {
        fontFamily: "ibmplexsans-bold",
        fontSize: 14,
    },

    loginRow: {
        marginTop: 24,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
    },

    loginText: {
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

    policy: {
        marginTop: 12,
        alignItems: "center",
        marginBottom: 50,
    },

    policyText: {
        fontFamily: "ibmplexsans-regular",
        fontSize: 14,
    },

    policyLink: {
        fontFamily: "ibmplexsans-bold",
        fontSize: 14,
        color: "#4D81E7",
    },

    errorText: {
        fontSize: 12,
        fontFamily: "ibmplexsans-regular",
        marginHorizontal: 40,
        marginTop: -12,
        marginBottom: 12,
    },
});