const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

config.resolver.platforms = ['ios', 'android', 'native', 'web'];

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // zustand ships .mjs files with import.meta — force CJS build
  if (moduleName === 'zustand') {
    return {
      filePath: path.resolve(__dirname, 'node_modules/zustand/index.js'),
      type: 'sourceFile',
    };
  }
  if (moduleName === 'zustand/shallow') {
    return {
      filePath: path.resolve(__dirname, 'node_modules/zustand/shallow.js'),
      type: 'sourceFile',
    };
  }
  if (moduleName === 'zustand/middleware') {
    return {
      filePath: path.resolve(__dirname, 'node_modules/zustand/middleware.js'),
      type: 'sourceFile',
    };
  }
  if (moduleName === 'zustand/vanilla') {
    return {
      filePath: path.resolve(__dirname, 'node_modules/zustand/vanilla.js'),
      type: 'sourceFile',
    };
  }
  if (moduleName === 'zustand/context') {
    return {
      filePath: path.resolve(__dirname, 'node_modules/zustand/context.js'),
      type: 'sourceFile',
    };
  }

  // package-json-from-dist shim (CJS, no import.meta)
  if (moduleName === 'package-json-from-dist') {
    return {
      filePath: path.resolve(__dirname, 'modules/package-json-from-dist-shim.js'),
      type: 'sourceFile',
    };
  }

  // ws is a Node.js WebSocket library used by @supabase/realtime-js.
  // React Native has a native WebSocket global — shim ws to use it instead
  // so Metro never tries to bundle ws's Node-only dependencies (stream, etc.)
  if (moduleName === 'ws') {
    return {
      filePath: path.resolve(__dirname, 'modules/ws-shim.js'),
      type: 'sourceFile',
    };
  }

  // Resolve @stripe/stripe-react-native to web mock on web
  if (platform === 'web' && moduleName === '@stripe/stripe-react-native') {
    return {
      filePath: path.resolve(__dirname, 'modules/stripe-web-mock.js'),
      type: 'sourceFile',
    };
  }

  return context.resolveRequest(context, moduleName, platform);
};

// Remove 'mjs' — it causes Metro to pick up ESM files with import.meta
config.resolver.sourceExts = [
  ...config.resolver.sourceExts.filter(ext => ext !== 'mjs'),
  'cjs',
];

module.exports = config;