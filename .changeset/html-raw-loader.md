---
"@webpack/html-plugins-to-native-html": patch
---

Fix the migration of `html-webpack-plugin` in configurations with other loaders for HTML files. `raw-loader` becomes `type: "asset/source"`, leaving the template alone, and is removed from `package.json`. The plugin stays when its template needs a loader such as `handlebars-loader`.
