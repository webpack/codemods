import text from "!!raw-loader!./file.txt";

declare module "!!raw-loader!*" {
  const content: string;
  export default content;
}

declare module "raw-loader!*.md" {
  const content: string;
  export default content;
}

export default text;
