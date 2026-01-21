const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const withPodfileConfig = (config) => {
  return withDangerousMod(config, [
    'ios',
    async (config) => {
      const podfilePath = path.join(
        config.modRequest.platformProjectRoot,
        'Podfile'
      );
      
      let podfileContent = fs.readFileSync(podfilePath, 'utf8');

      // use_modular_headers! ekle (platform :ios'tan önce)
      if (!podfileContent.includes('use_modular_headers!')) {
        podfileContent = podfileContent.replace(
          /platform :ios/,
          'use_modular_headers!\nplatform :ios'
        );
      }

      // Post install bloğunu güncelle
      const postInstallAddition = `
    # Firebase için non-modular includes izni
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |config|
        config.build_settings['CLANG_ALLOW_NON_MODULAR_INCLUDES_IN_FRAMEWORK_MODULES'] = 'YES'
      end
      
      # React-Core için modular headers devre dışı
      if target.name == 'React-Core'
        target.build_configurations.each do |config|
          config.build_settings['DEFINES_MODULE'] = 'NO'
        end
      end
    end
`;

      // Mevcut post_install bloğunu bul ve güncelle
      if (podfileContent.includes('post_install do |installer|')) {
        // Eğer CLANG ayarı yoksa ekle
        if (!podfileContent.includes('CLANG_ALLOW_NON_MODULAR_INCLUDES_IN_FRAMEWORK_MODULES')) {
          podfileContent = podfileContent.replace(
            /(post_install do \|installer\|[\s\S]*?)(\n\s*end\s*\n\s*end)/,
            `$1${postInstallAddition}$2`
          );
        }
      }

      fs.writeFileSync(podfilePath, podfileContent);
      return config;
    },
  ]);
};

module.exports = withPodfileConfig;