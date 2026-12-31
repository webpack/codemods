---
"@webpack/worker-loader-to-new-worker": major
---

Replace `worker-loader` with `new Worker(new URL(...))` in the configuration, the code that creates the workers and `package.json`.
