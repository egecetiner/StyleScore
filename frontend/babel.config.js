module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      // Lazy loading optimizasyonu
      ['@babel/plugin-transform-react-jsx', { runtime: 'automatic' }],
      // Reanimated plugin has to be listed last.
      "react-native-reanimated/plugin",
    ],
  };
};