---
"@webpack/html-plugins-to-native-html": patch
---

Import webpack's default export when migrating `HtmlWebpackPlugin.getHooks` in ES modules. The previous `import { html } from "webpack"` failed in Node.js.
