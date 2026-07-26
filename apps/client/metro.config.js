const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Zustand's ESM middleware references import.meta.env. Metro's development
// bundle is currently emitted as a classic script on web, so prefer the
// package's CommonJS entry until that syntax is transformed by Expo.
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
