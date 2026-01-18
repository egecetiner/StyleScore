const {
    withAndroidManifest,
    AndroidConfig,
} = require("@expo/config-plugins");

/**
 * Expo config plugin to disable Android Force Dark mode
 * This prevents the system from automatically inverting light colors to dark
 */
const withDisableForceDark = (config) => {
    return withAndroidManifest(config, async (config) => {
        const androidManifest = config.modResults;

        // Find the main activity
        const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(androidManifest);
        const mainActivity = AndroidConfig.Manifest.getMainActivityOrThrow(androidManifest);

        // Add android:forceDarkAllowed="false" to the activity
        mainActivity.$["android:forceDarkAllowed"] = "false";

        return config;
    });
};

module.exports = withDisableForceDark;
