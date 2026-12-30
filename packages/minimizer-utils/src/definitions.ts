// What sets a minimizer plugin apart from `minimizer-webpack-plugin`.
export interface MinimizerDefinition {
  packageName: string;
  // Usual names of its import, which are safe to rename.
  names: string[];
  // Its defaults. The new package takes JavaScript files and runs Terser.
  test: string;
  // The image plugin has no default function: it asks for one.
  minify?: string;
  // Its minify functions, by the name they have in the new package.
  functions: Map<string, string>;
  // Whether the project's own minify functions are called the same way.
  keepsCustomFunctions: boolean;
  // What it installed for a minify function, by the function's old name. The
  // new package leaves these to the project.
  dependencies: Record<string, Record<string, string>>;
  // For a plugin whose options have another shape, which are then only
  // migrated when they are written in place.
  options?: {
    // The new name of each option that carries over.
    names: Map<string, string>;
    // Options without effect in the configurations that are migrated.
    dropped: string[];
    // The required option listing `{ implementation, options }` objects.
    descriptors: string;
    // Functions the new package doesn't run on inlined assets. They are only
    // migrated when the old plugin didn't either, with `loader: false`.
    filesOnly: string[];
  };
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

// Only for minifying: `generator` creates files and works in another way. The
// `filter`, `filename` and `severityError` options have no equivalent either.
export const IMAGE_MINIMIZER: MinimizerDefinition = {
  packageName: "image-minimizer-webpack-plugin",
  names: [
    "ImageMinimizerPlugin",
    "ImageMinimizerWebpackPlugin",
    "ImageMinimizer",
    "ImageMinimizerWebpack",
  ],
  test: String.raw`/\.(jpe?g|png|gif|tif|webp|svg|avif|jxl)$/i`,
  functions: new Map([
    ["svgoMinify", "svgoMinify"],
    ["sharpMinify", "sharpMinify"],
    ["imageminMinify", "imageminMinify"],
  ]),
  keepsCustomFunctions: false,
  // It already left the libraries to the project.
  dependencies: {},
  options: {
    names: new Map([
      ["test", "test"],
      ["include", "include"],
      ["exclude", "exclude"],
      ["minimizer", "minify"],
      ["concurrency", "parallel"],
    ]),
    // About inlined images, and about files that a minimizer renames.
    dropped: ["loader", "deleteOriginalAssets"],
    descriptors: "minimizer",
    filesOnly: ["sharpMinify", "imageminMinify"],
  },
};
