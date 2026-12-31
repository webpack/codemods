# @webpack/worker-loader-to-new-worker

Replaces [`worker-loader`](https://github.com/webpack-contrib/worker-loader), which is no longer maintained, with `new Worker(new URL("./worker.js", import.meta.url))`, which webpack 5 supports natively.

> Requires **webpack 5**. The codemod updates webpack 5 in `package.json` for you.

## Usage

Run it from the root of the project, so that it can read both the configuration and the code:

```bash
npx codemod run @webpack/worker-loader-to-new-worker
```

## Example

```js
// webpack.config.js, before
module: {
  rules: [
    { test: /\.css$/, use: ["style-loader", "css-loader"] },
    { test: /\.worker\.js$/, loader: "worker-loader" },
  ],
},

// After
module: {
  rules: [
    { test: /\.css$/, use: ["style-loader", "css-loader"] },
  ],
},
```

```js
// src/index.js, before
import HashWorker from "./hash.worker.js";

const worker = new HashWorker();

// After
const worker = new Worker(new URL("./hash.worker.js", import.meta.url));
```

## What it does

- Removes the loader from the rules, including those added with `rules.push()` and webpack-chain. Other loaders of the rule, such as `babel-loader`, stay.
- Replaces `new HashWorker()` for files loaded with `import` or `require()`, also in Vue and Svelte files, and for requests such as `worker-loader!./hash.js`.
- Writes a function that creates the worker when the code passes it around, as in `createPool(HashWorker)`, or exports it with `export { default as HashWorker } from "./hash.worker.js"`.
- Removes `worker-loader` from `package.json` once nothing uses it.

| Option                                | Migration                                             |
| ------------------------------------- | ----------------------------------------------------- |
| `worker`                              | `new Worker()` or `new SharedWorker()`, with its options |
| `filename`                            | `output.workerChunkFilename`                          |
| `chunkFilename`                       | Dropped: `output.chunkFilename` applies               |
| `publicPath`                          | Dropped: `output.publicPath` applies, as it already did to load the worker |
| `esModule`                            | Dropped                                               |

## Review after migrating

- The files of the workers have other names, such as `611.js` instead of `hash.worker.worker.js`. Set `output.workerChunkFilename` to choose them. `[name]` is now the id of the chunk, unless you name it with `/* webpackChunkName: "hash" */` before the URL.
- Tests that replace the worker with `jest.mock("./hash.worker.js")` have to mock `Worker` instead.
- Type declarations such as `declare module "*.worker.js"` are no longer needed. The codemod doesn't remove them.

## Left untouched

The rules and the imports have to change together: if the rule stayed, `new Worker()` would load a worker that only creates another one, without any error. So when one of these appears, no rule changes, nor any import that depends on them. `worker-loader` still works with webpack 5, and the codemod tells what to change before running it again:

```text
worker-loader was kept because of src/pool.js: "./hash.worker.js": it is loaded with `import()`
```


- The `inline` option, which webpack has no equivalent for.
- Options held in a variable, a `name` in the options of `worker`, and rules inside a condition or with other settings.
- Rules whose `test` doesn't ask for "worker", such as `/\.js$/` with an `include`.
- Several rules in a file when one of them sets `filename`.
- Rules that no import in the project matches.
- `import("./hash.worker.js")`, code that passes around a worker imported with the name `Worker`, and files with their own `Worker` or `URL`.
- `require()` in `.cjs` files or in packages with `"type": "commonjs"`, where webpack doesn't accept `import.meta`.

Requests with options or other loaders, such as `worker-loader?inline=no-fallback!./hash.js`, stay too, but don't stop the rest.
