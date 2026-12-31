---
"@webpack/html-plugins-to-native-html": minor
---

Move `html-minimizer-webpack-plugin` to `minimizer-webpack-plugin`, with the same engine and options, and replace it in `package.json`.

Fix the migration of `html-webpack-plugin` in configurations with other loaders for HTML files. `raw-loader` becomes `type: "asset/source"`, leaving the template alone, and is removed from `package.json`. The plugin stays when its template needs a loader such as `handlebars-loader`.

Fix files with characters such as `ñ` or emojis, which could end up with a duplicated comma, the wrong indentation or leftover blank lines.
