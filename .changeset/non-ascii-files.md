---
"@webpack/css-plugins-to-native-css": patch
"@webpack/html-plugins-to-native-html": patch
"@webpack/plugins-to-native-options": patch
---

Fix files with characters such as `ñ` or emojis, which could end up with a duplicated comma, the wrong indentation or leftover blank lines.
