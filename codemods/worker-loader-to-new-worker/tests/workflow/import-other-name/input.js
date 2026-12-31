import HashWorker from "../workers/hash.worker";
import { default as Parser } from "@/workers/parse.worker.js";
import "./styles.css";

export function run(data) {
  const hash = new HashWorker;
  const parser = new Parser();
  hash.postMessage(data);
  return [hash, parser];
}
