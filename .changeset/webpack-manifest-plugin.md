---
"@webpack/plugins-to-native-options": minor
---

Replace `webpack-manifest-plugin` with webpack's own `ManifestPlugin`, and remove it from `package.json`. The manifest is still a flat list of names and files, and functions such as `generate` and `filter` keep working. Images and other assets are now named by their path in the sources.
