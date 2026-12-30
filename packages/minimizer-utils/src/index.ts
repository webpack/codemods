// Migration of the minimizer plugins that `minimizer-webpack-plugin` replaces.
// The logic is the same for all of them; `definitions.ts` holds what differs.
export * from "./bindings";
export * from "./definitions";
export * from "./manifest";
export * from "./migrate";
export * from "./remaining";
