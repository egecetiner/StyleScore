import { CommonActions, NavigationProp } from "@react-navigation/native";
import { RouterPathname } from "@/utils/constants/routes";

/**
 * Resets the navigation stack and navigates to the specified path.
 * Only supports specific patterns used in routerPathnames.
 * 
 * @param navigation The navigation object from useNavigation()
 * @param path The target path (value from routerPathnames)
 */
export const resetToPath = (navigation: any, path: string | RouterPathname) => {
    let action = null;

    if (path.includes("/(auth)/")) {
        // Expected: /(auth)/screenName
        const parts = path.split("/");
        const screen = parts[parts.length - 1];

        action = CommonActions.reset({
            index: 0,
            routes: [{ name: "(auth)", params: { screen } }],
        });
    } else if (path.includes("/(tabs)/")) {
        // Expected: /(tabs)/(group)/screenName
        // e.g. /(tabs)/(home)/home
        // parts: ["", "(tabs)", "(home)", "home"]
        const parts = path.split("/");
        if (parts.length >= 4) {
            const group = parts[2];
            const screen = parts[3];

            action = CommonActions.reset({
                index: 0,
                routes: [{
                    name: "(tabs)",
                    params: {
                        screen: group,
                        params: { screen }
                    }
                }],
            });
        }
    }

    if (action) {
        navigation.dispatch(action);
    } else {
        console.warn(`[resetToPath] Unhandled path pattern: ${path}`);
    }
};
