// ast-grep gives the positions of nodes in UTF-8 bytes, and takes those of the
// edits in bytes too, while JavaScript indexes strings in UTF-16 units. They
// only match when the text before the position is ASCII.

function utf8Length(text: string): number {
  let length = 0;
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0;
    if (code < 0x80) length += 1;
    else if (code < 0x800) length += 2;
    else length += code < 0x10000 ? 3 : 4;
  }
  return length;
}

// The index in the string of a position in bytes.
export function indexAt(source: string, position: number): number {
  let bytes = 0;
  let index = 0;
  for (const character of source) {
    if (bytes >= position) break;
    bytes += utf8Length(character);
    index += character.length;
  }
  return index;
}

// The position in bytes where the source ends.
export function endPosition(source: string): number {
  return utf8Length(source);
}

// The position in bytes where the line containing `position` starts.
export function lineStart(source: string, position: number): number {
  const index = indexAt(source, position);
  const start = source.lastIndexOf("\n", index - 1) + 1;
  return position - utf8Length(source.slice(start, index));
}

// The text between two positions in bytes.
export function textBetween(source: string, start: number, end: number): string {
  return source.slice(indexAt(source, start), indexAt(source, end));
}
