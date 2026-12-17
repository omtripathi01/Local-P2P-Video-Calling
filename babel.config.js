module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    [
      'module-resolver',
      {
        // "@/..." resolves to "src/...". Keep in sync with "paths" in tsconfig.json.
        alias: { '@': './src' },
      },
    ],
  ],
};
