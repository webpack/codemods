import dep from "./dep";

export default [new Worker(new URL("./heavy.js", import.meta.url)), new Worker(new URL("./second.js", import.meta.url))];
