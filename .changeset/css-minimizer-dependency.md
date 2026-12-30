---
"@webpack/css-plugins-to-native-css": minor
---

Remove `css-minimizer-webpack-plugin` from `package.json` once every use of it has been migrated to webpack's native CSS minifier. It stays when a file, a script or another field still names it.
