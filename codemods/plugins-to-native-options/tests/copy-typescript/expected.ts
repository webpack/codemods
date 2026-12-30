import type { Configuration } from "webpack";

const config: Configuration = {
  output: { copy: [{ from: "public", transform: { transformer: (content: Buffer) => content.toString(), cache: false } }] },
};

export default config;
