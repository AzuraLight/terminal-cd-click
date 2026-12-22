export interface PathCandidate {
  readonly text: string;
  readonly startIndex: number;
  readonly length: number;
}

/**
 * Lists the names inside a directory for which {@link isSpecialName} is true. The directory is
 * given as written in the line, and is '' for the base directories.
 */
export type ListSpecialNames = (directory: string) => readonly string[];

const PLAIN = '\\p{L}\\p{M}\\p{N}_.\\-~@';
const PLAIN_NAME = new RegExp(`^[${PLAIN}]+$`, 'u');

interface PathSyntax {
  readonly isSeparator: (char: string | undefined) => boolean;
  readonly plainLine: RegExp;
  readonly plainPath: RegExp;
  readonly plainRest: RegExp;
  /**
   * Tells whether a match must not be read as a path.
   *
   * On Windows this skips \\server and the //host of a URL, because merely checking them opens
   * a network connection. It also skips the rest of a path cut at its drive letter (:\Users),
   * which would wrongly resolve against the current drive.
   */
  readonly isExcluded: (line: string, start: number, text: string) => boolean;
}

const POSIX: PathSyntax = {
  isSeparator: (char) => char === '/',
  plainLine: new RegExp(`^[${PLAIN}/]*$`, 'u'),
  plainPath: new RegExp(`[${PLAIN}/]+`, 'gu'),
  plainRest: new RegExp(`[${PLAIN}/]*`, 'uy'),
  isExcluded: () => false,
};

const WINDOWS: PathSyntax = {
  isSeparator: (char) => char === '/' || char === '\\',
  plainLine: new RegExp(`^[${PLAIN}/\\\\]*$`, 'u'),
  plainPath: new RegExp(`(?<![${PLAIN}])[A-Za-z]:[\\\\/][${PLAIN}/\\\\]*|[${PLAIN}/\\\\]+`, 'gu'),
  plainRest: new RegExp(`[${PLAIN}/\\\\]*`, 'uy'),
  isExcluded: (line, start, text) =>
    /^[\\/]{2}/.test(text) || (/^[\\/]/.test(text) && line[start - 1] === ':'),
};

/**
 * Tells whether a name has characters, such as a space or [ ] *, that make it impossible to see
 * from the text alone where the name ends.
 *
 * @param name - The name of a directory entry.
 * @returns True when the name has to be matched against the real entries.
 */
export function isSpecialName(name: string): boolean {
  return !PLAIN_NAME.test(name);
}

export function findDirectoryCandidatesFromLine(
  line: string,
  listSpecialNames: ListSpecialNames = () => [],
  onWindows = process.platform === 'win32',
): PathCandidate[] {
  const syntax = onWindows ? WINDOWS : POSIX;
  const list = syntax.plainLine.test(line) ? () => [] : listSpecialNames;
  const ranges = [
    ...matchSpecialNames(line, list, syntax),
    ...matchPlainPaths(line, list, syntax),
  ];
  return keepLeftmostLongest(ranges).map(([start, end]) => ({
    text: dropTrailingSeparator(line.slice(start, end), syntax),
    startIndex: start,
    length: end - start,
  }));
}

/**
 * Removes a trailing separator, except from a drive root: C: without its separator means the
 * current directory of that drive, not its root.
 *
 * @param text - The path as written in the line.
 * @param syntax - The path syntax of the platform.
 * @returns The path without its trailing separator.
 */
function dropTrailingSeparator(text: string, {isSeparator}: PathSyntax): string {
  const last = text.length - 1;
  const canDrop = last > 0 && isSeparator(text[last]) && text[last - 1] !== ':';
  return canDrop ? text.slice(0, -1) : text;
}

type Range = readonly [start: number, end: number];

function matchSpecialNames(
  line: string, list: ListSpecialNames, syntax: PathSyntax,
): Range[] {
  const ranges: Range[] = [];
  for (const name of list('')) {
    if (name.length <= 1) continue;
    let start = line.indexOf(name);
    while (start !== -1) {
      const end = start + name.length;
      if (isWordStart(line, start) && isNameEnd(line, end, syntax)) {
        const plainEnd = skipPlainPath(line, end, syntax);
        ranges.push([start, extendPath(line, start, plainEnd, list, syntax)]);
      }
      start = line.indexOf(name, start + 1);
    }
  }
  return ranges;
}

function matchPlainPaths(
  line: string, list: ListSpecialNames, syntax: PathSyntax,
): Range[] {
  const ranges: Range[] = [];
  for (const match of line.matchAll(syntax.plainPath)) {
    const start = match.index as number;
    if (syntax.isExcluded(line, start, match[0])) continue;
    const plainEnd = start + match[0].length;
    const end = extendPath(line, start, plainEnd, list, syntax);
    if (end > plainEnd || isPlainPath(line, start, plainEnd, syntax)) {
      ranges.push([start, end]);
    }
  }
  return ranges;
}

function isPlainPath(line: string, start: number, end: number, syntax: PathSyntax): boolean {
  const text = line.slice(start, end);
  const chars = [...text];
  if (chars.every(syntax.isSeparator)) return false;
  if (chars.slice(0, -1).some(syntax.isSeparator)) return true;
  const name = dropTrailingSeparator(text, syntax);
  if (name !== text && /^\.\.?$/.test(name)) return true;
  return name.length > 1 && !/^\d+$/.test(name) &&
    isWordStart(line, start) && isWordEnd(line, end);
}

/**
 * Extends a path while the part after its last separator starts a special name that really
 * exists in that directory.
 *
 * @param line - The terminal line.
 * @param start - Where the path starts.
 * @param end - Where the path ends so far.
 * @param list - Lists the special names in a directory.
 * @param syntax - The path syntax of the platform.
 * @returns Where the extended path ends.
 */
function extendPath(
  line: string, start: number, end: number, list: ListSpecialNames, syntax: PathSyntax,
): number {
  while (end < line.length) {
    let nameStart = end;
    while (nameStart > start && !syntax.isSeparator(line[nameStart - 1])) nameStart--;
    if (nameStart === start) break;
    const nameEnds = list(line.slice(start, nameStart))
      .filter((name) => line.startsWith(name, nameStart))
      .map((name) => nameStart + name.length)
      .filter((nameEnd) => nameEnd > end && isNameEnd(line, nameEnd, syntax));
    if (nameEnds.length === 0) break;
    end = skipPlainPath(line, Math.max(...nameEnds), syntax);
  }
  return end;
}

function skipPlainPath(line: string, nameEnd: number, syntax: PathSyntax): number {
  if (!syntax.isSeparator(line[nameEnd])) return nameEnd;
  syntax.plainRest.lastIndex = nameEnd;
  return nameEnd + (syntax.plainRest.exec(line)?.[0].length ?? 0);
}

function keepLeftmostLongest(ranges: readonly Range[]): Range[] {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const kept: Range[] = [];
  let lastEnd = 0;
  for (const range of sorted) {
    if (range[0] >= lastEnd) {
      kept.push(range);
      lastEnd = range[1];
    }
  }
  return kept;
}

function isWordStart(line: string, index: number): boolean {
  return index === 0 || /\s/.test(line[index - 1]);
}

function isWordEnd(line: string, index: number): boolean {
  return index === line.length || /\s/.test(line[index]);
}

function isNameEnd(line: string, index: number, {isSeparator}: PathSyntax): boolean {
  return isSeparator(line[index]) || isWordEnd(line, index);
}
