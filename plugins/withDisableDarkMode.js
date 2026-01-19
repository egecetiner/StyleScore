const { withMainActivity, withAndroidManifest } = require('@expo/config-plugins');

const withDisableDarkMode = (config) => {
  // Manifest düzenlemesi
  config = withAndroidManifest(config, (config) => {
    const mainApplication = config.modResults.manifest.application[0];
    mainApplication.$['android:forceDarkAllowed'] = 'false';
    return config;
  });

  // MainActivity düzenlemesi
  config = withMainActivity(config, (config) => {
    let content = config.modResults.contents;

    // Zaten eklenmişse tekrar ekleme
    if (content.includes('setDefaultNightMode')) {
      return config;
    }

    const isKotlin = content.includes('class MainActivity : ReactActivity');

    if (isKotlin) {
      // Kotlin için - Bundle import'unu kontrol et
      if (!content.includes('import android.os.Bundle')) {
        content = content.replace(
          'import com.facebook.react.ReactActivity',
          'import com.facebook.react.ReactActivity\nimport android.os.Bundle'
        );
      }
      
      // AppCompatDelegate import'unu ekle
      if (!content.includes('import androidx.appcompat.app.AppCompatDelegate')) {
        content = content.replace(
          'import com.facebook.react.ReactActivity',
          'import com.facebook.react.ReactActivity\nimport androidx.appcompat.app.AppCompatDelegate'
        );
      }

      if (content.includes('override fun onCreate')) {
        // Mevcut onCreate varsa
        content = content.replace(
          'override fun onCreate(savedInstanceState: Bundle?) {',
          'override fun onCreate(savedInstanceState: Bundle?) {\n    AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO)'
        );
      } else {
        // onCreate yoksa ekle
        content = content.replace(
          'class MainActivity : ReactActivity() {',
          `class MainActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO)
    super.onCreate(savedInstanceState)
  }`
        );
      }
    } else {
      // Java için
      if (!content.includes('import android.os.Bundle')) {
        content = content.replace(
          'import com.facebook.react.ReactActivity;',
          'import com.facebook.react.ReactActivity;\nimport android.os.Bundle;'
        );
      }
      
      if (!content.includes('import androidx.appcompat.app.AppCompatDelegate')) {
        content = content.replace(
          'import com.facebook.react.ReactActivity;',
          'import com.facebook.react.ReactActivity;\nimport androidx.appcompat.app.AppCompatDelegate;'
        );
      }

      if (content.includes('protected void onCreate(Bundle savedInstanceState)')) {
        // Mevcut onCreate varsa
        content = content.replace(
          'protected void onCreate(Bundle savedInstanceState) {',
          'protected void onCreate(Bundle savedInstanceState) {\n    AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO);'
        );
      } else {
        // onCreate yoksa ekle
        content = content.replace(
          'public class MainActivity extends ReactActivity {',
          `public class MainActivity extends ReactActivity {
  @Override
  protected void onCreate(Bundle savedInstanceState) {
    AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO);
    super.onCreate(savedInstanceState);
  }`
        );
      }
    }

    config.modResults.contents = content;
    return config;
  });

  return config;
};

module.exports = withDisableDarkMode;