---
"@webpack/css-plugins-to-native-css": minor
---

Move `css-minimizer-webpack-plugin` configurations without a native equivalent, such as Lightning CSS, to `minimizer-webpack-plugin` instead of leaving them untouched. Update `package.json` accordingly: the old plugin is removed, or replaced with the packages the configuration needs, unless something still names it.
