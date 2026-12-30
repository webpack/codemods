---
"@webpack/html-plugins-to-native-html": patch
---

Stop adding a `webpackChunkName` comment to the script of a migrated template. It repeated the name of the HTML entry, which fails with `ERR_WEBPACK_TAG_CHUNK_NAME_CONFLICT` since webpack 5.113.
