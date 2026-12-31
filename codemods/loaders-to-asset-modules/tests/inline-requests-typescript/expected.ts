import text from "raw.webpack[asset/source]!=!!!./file.txt";

declare module "raw.webpack[asset/source]!=!!!*" {
  const content: string;
  export default content;
}

declare module "raw.webpack[asset/source]!=!!!*.md" {
  const content: string;
  export default content;
}

export default text;
