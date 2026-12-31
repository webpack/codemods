module.exports = [
  { output: { clean: { keep: "static/" } } },
  { output: { clean: { keep: "static-files" } } },
  { output: { clean: { keep: (file) => file === "stats.json" } } },
  { output: { clean: { keep: (file) => !file.includes("/") && file.endsWith(".html") } } },
  { output: { clean: { dry: true, keep: (file) => file.endsWith(".map") || file.startsWith("a/b/") } } },
];
