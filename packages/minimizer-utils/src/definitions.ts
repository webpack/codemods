// What sets a minimizer plugin apart from `minimizer-webpack-plugin`.
export interface MinimizerDefinition {
  packageName: string;
  // Usual names of its import, which are safe to rename.
  names: string[];
  // Its defaults. The new package takes JavaScript files and runs Terser.
  test: string;
  minify: string;
  // Its minify functions, by the name they have in the new package.
  functions: Map<string, string>;
  // Whether the project's own minify functions are called the same way.
  keepsCustomFunctions: boolean;
  // What it installed for a minify function, by the function's old name. The
  // new package leaves these to the project.
  dependencies: Record<string, Record<string, string>>;
}

export const CSS_MINIMIZER: MinimizerDefinition = {
  packageName: "css-minimizer-webpack-plugin",
  names: [
    "CssMinimizerPlugin",
    "CssMinimizerWebpackPlugin",
    "CSSMinimizerPlugin",
    "CSSMinimizerWebpackPlugin",
    "CssMinimizer",
  ],
  test: String.raw`/\.css(\?.*)?$/i`,
  minify: "cssnanoMinify",
  functions: new Map([
    ["cssnanoMinify", "cssnanoMinify"],
    ["cssoMinify", "cssoMinify"],
    ["cleanCssMinify", "cleanCssMinify"],
    ["lightningCssMinify", "lightningCssMinify"],
    ["esbuildMinify", "esbuildMinifyCss"],
    ["swcMinify", "swcMinifyCss"],
  ]),
  keepsCustomFunctions: true,
  dependencies: { cssnanoMinify: { cssnano: "^7.0.4", postcss: "^8.4.40" } },
};

export const HTML_MINIMIZER: MinimizerDefinition = {
  packageName: "html-minimizer-webpack-plugin",
  names: [
    "HtmlMinimizerPlugin",
    "HtmlMinimizerWebpackPlugin",
    "HTMLMinimizerPlugin",
    "HTMLMinimizerWebpackPlugin",
    "HtmlMinimizer",
  ],
  test: String.raw`/\.html(\?.*)?$/i`,
  minify: "htmlMinifierTerser",
  functions: new Map([
    ["htmlMinifierTerser", "htmlMinifierTerser"],
    ["minifyHtmlNode", "minifyHtmlNode"],
    ["swcMinify", "swcMinifyHtml"],
    ["swcMinifyFragment", "swcMinifyHtmlFragment"],
  ]),
  // It passes `(input, options)`; the new one, `(input, sourceMap, options)`.
  keepsCustomFunctions: false,
  dependencies: { htmlMinifierTerser: { "html-minifier-terser": "^7.2.0" } },
};
