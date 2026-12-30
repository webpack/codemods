module.exports = {
  output: { copy: [
  {
    from: "public/robots.txt",
    transform: { transformer(content, absoluteFrom) {
      return `${content}!`;
    }, cache: false },
  },
  { from: "public/robots.txt", to: "a", transform: { async transformer(content) { return `${content}?`; }, cache: false } },
  { from: "public/robots.txt", to: "b", transform: { transformer: (content) => `${content}#`, cache: false } },
  { from: "public/robots.txt", to: "c", transform: { transformer: (content) => `${content}-`, cache: true } },
  { from: "public/robots.txt", to: "d", transform: { transformer: (content) => `${content}+`, cache: false } },
] },
};
