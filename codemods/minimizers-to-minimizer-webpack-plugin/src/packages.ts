import { CSS_MINIMIZER, HTML_MINIMIZER } from "@webpack/minimizer-utils";

// The package was renamed: same options, and Terser is still its default.
export const TERSER_PACKAGE = "terser-webpack-plugin";
// Their minifiers are part of the new package, under other defaults.
export const MINIMIZERS = [CSS_MINIMIZER, HTML_MINIMIZER];
export const OLD_PACKAGES = [TERSER_PACKAGE, ...MINIMIZERS.map(({ packageName }) => packageName)];

// The latest version when this was written. `^` still installs the newest 5.x.
export const MINIMIZER_VERSION = "5.16.3";
