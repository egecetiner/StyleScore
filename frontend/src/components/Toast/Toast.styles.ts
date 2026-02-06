import { StyleSheet } from "react-native";

export const TOAST_HEIGHT = 56; // Approximate height of a toast
export const TOAST_GAP = 8; // Gap between stacked toasts

export const styles = StyleSheet.create({
    container: {
        position: "absolute",
        top: 60,
        left: 20,
        right: 20,
        zIndex: 9999,
    },
    toast: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 12,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 6,
    },
    iconContainer: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: "center",
        alignItems: "center",
        marginRight: 12,
    },
    textContainer: {
        flex: 1,
    },
    title: {
        fontSize: 14,
        fontFamily: "ibmplexsans-semibold",
        marginBottom: 2,
    },
    message: {
        fontSize: 13,
        fontFamily: "ibmplexsans-regular",
        lineHeight: 18,
    },
});
