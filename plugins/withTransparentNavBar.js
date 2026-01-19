const { withMainActivity, withAndroidStyles } = require('@expo/config-plugins');

const withTransparentNavBar = (config) => {
    // 1. Modify MainActivity.kt
    config = withMainActivity(config, (config) => {
        let content = config.modResults.contents;

        // Add Imports
        if (!content.includes('import android.graphics.Color')) {
            if (content.includes('import android.os.Bundle')) {
                content = content.replace(
                    'import android.os.Bundle',
                    'import android.os.Bundle\nimport android.graphics.Color\nimport androidx.core.view.WindowCompat'
                );
            } else {
                content = content.replace(
                    /import .*/,
                    match => `${match}\nimport android.graphics.Color\nimport androidx.core.view.WindowCompat`
                );
            }
        }

        // Add Code to onCreate
        const logicCode = `
    // Enable edge-to-edge and make navigation bar transparent
    WindowCompat.setDecorFitsSystemWindows(window, false)
    window.navigationBarColor = Color.TRANSPARENT`;

        if (!content.includes('window.navigationBarColor = Color.TRANSPARENT')) {
            if (content.includes('super.onCreate(null)')) {
                content = content.replace(
                    'super.onCreate(null)',
                    'super.onCreate(null)' + logicCode
                );
            } else if (content.includes('super.onCreate(savedInstanceState)')) {
                content = content.replace(
                    'super.onCreate(savedInstanceState)',
                    'super.onCreate(savedInstanceState)' + logicCode
                );
            }
        }

        config.modResults.contents = content;
        return config;
    });

    // 2. Modify styles.xml
    config = withAndroidStyles(config, async (config) => {
        config.modResults = assignStylesValue(config.modResults, {
            add: true,
            parent: { name: 'AppTheme', parent: 'Theme.AppCompat.DayNight.NoActionBar' },
            item: { name: 'android:enforceNavigationBarContrast', value: 'false' },
        });
        return config;
    });

    return config;
};

// Helper function for styles
function assignStylesValue(xml, { add, parent, item }) {
    if (!xml.resources || !xml.resources.style) {
        return xml;
    }

    // Find AppTheme. We look for it by name 'AppTheme'.
    let style = xml.resources.style.find((s) => s.$.name === 'AppTheme');

    if (!style) {
        return xml;
    }

    if (!style.item) {
        style.item = [];
    }

    const existingItem = style.item.find((i) => i.$.name === item.name);

    if (add) {
        if (existingItem) {
            existingItem._ = item.value;
        } else {
            style.item.push({ $: { name: item.name }, _: item.value });
        }
    }

    return xml;
}

module.exports = withTransparentNavBar;
