---
"@webpack/plugins-to-native-options": patch
---

Fix configurations with characters such as `ñ` or emojis, which could end up with a duplicated comma, the wrong indentation or leftover blank lines.
