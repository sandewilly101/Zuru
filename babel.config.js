module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // Transforms import.meta.* into CommonJS equivalents so Hermes can run it.
      // This fixes @supabase/supabase-js and @tanstack/react-query v5 on Android/iOS.
      'babel-plugin-transform-import-meta',
      [
        'module-resolver',
        {
          root: ['./'],
          alias: {
            '@': './',
          },
        },
      ],
      'react-native-reanimated/plugin', // must always be last
    ],
  };
};