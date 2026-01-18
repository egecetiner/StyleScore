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
        alignItems: "center",
        justifyContent: "space-between",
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

    orWrapper: {
        flexDirection: "row",
        marginVertical: 24,
        marginHorizontal: 40,
        alignItems: "center",
    },

    separator: {
        borderWidth: 0.5,
        flex: 1,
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

    forgotPasswordWrapper: {
        marginBottom: 24,
        alignItems: "center",
    },

    forgotPasswordText: {
        color: "#4D81E7",
        fontFamily: "ibmplexsans-bold",
        fontSize: 14,
    },

    loginButton: {
        marginHorizontal: 40,
        height: 48,
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center",
    },

    loginButtonText: {
        fontFamily: "ibmplexsans-bold",
        fontSize: 14,
    },

    signUpWrapper: {
        marginTop: 24,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
    },

    signUpText: {
        fontFamily: "ibmplexsans-regular",
        fontSize: 14,
    },

    signUpLink: {
        color: "#4D81E7",
        fontFamily: "ibmplexsans-bold",
        fontSize: 14,
        marginLeft: 6,
    },

    errorText: {
        fontSize: 12,
        fontFamily: "ibmplexsans-regular",
        marginHorizontal: 40,
        marginTop: -12,
        marginBottom: 12,
    },
});
