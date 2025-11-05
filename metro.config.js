const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Убираем svg из ресурсов (assetExts) и добавляем в исходный код (sourceExts)
config.resolver.assetExts = config.resolver.assetExts.filter((ext) => ext !== 'svg');
config.resolver.sourceExts = [...config.resolver.sourceExts, 'svg'];

// Используем svg-transformer только для svg файлов
config.transformer.babelTransformerPath = require.resolve('react-native-svg-transformer');

module.exports = config;
