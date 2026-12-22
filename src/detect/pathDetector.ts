export interface PathCandidate {
  readonly text: string;
  readonly startIndex: number;
  readonly length: number;
}

// 폴더 경로(기준 폴더는 '')를 받아 그 안의 이름 중 isSpecialName인 것을 돌려준다.
export type ListSpecialNames = (directory: string) => readonly string[];

const PLAIN = '\\p{L}\\p{M}\\p{N}_.\\-~@';
const PLAIN_NAME = new RegExp(`^[${PLAIN}]+$`, 'u');
const PLAIN_LINE = new RegExp(`^[${PLAIN}/]*$`, 'u');

// 공백이나 [ ] * 같은 글자가 든 이름은 어디서 끝나는지 글자만으로 알 수 없다.
export function isSpecialName(name: string): boolean {
  return !PLAIN_NAME.test(name);
}

export function findDirectoryCandidatesFromLine(
  line: string,
  listSpecialNames: ListSpecialNames = () => [],
): PathCandidate[] {
  const list = PLAIN_LINE.test(line) ? () => [] : listSpecialNames;
  const ranges = [...matchSpecialNames(line, list), ...matchPlainPaths(line, list)];
  return keepLeftmostLongest(ranges).map(([start, end]) => ({
    text: line.slice(start, end).replace(/(?<=.)\/$/, ''),
    startIndex: start,
    length: end - start,
  }));
}

type Range = readonly [start: number, end: number];

function matchSpecialNames(line: string, list: ListSpecialNames): Range[] {
  const ranges: Range[] = [];
  for (const name of list('')) {
    if (name.length <= 1) continue;
    let start = line.indexOf(name);
    while (start !== -1) {
      const end = start + name.length;
      if (isWordStart(line, start) && isNameEnd(line, end)) {
        ranges.push([start, extendPath(line, start, skipPlainPath(line, end), list)]);
      }
      start = line.indexOf(name, start + 1);
    }
  }
  return ranges;
}

function matchPlainPaths(line: string, list: ListSpecialNames): Range[] {
  const pattern = new RegExp(`[A-Z]:\\\\[${PLAIN}\\\\]+|[${PLAIN}/]+`, 'gu');
  const ranges: Range[] = [];
  for (const match of line.matchAll(pattern)) {
    const start = match.index as number;
    const plainEnd = start + match[0].length;
    const end = extendPath(line, start, plainEnd, list);
    if (end > plainEnd || isPlainPath(line, start, plainEnd)) {
      ranges.push([start, end]);
    }
  }
  return ranges;
}

function isPlainPath(line: string, start: number, end: number): boolean {
  const text = line.slice(start, end);
  if (/^\/+$/.test(text)) return false;
  if (/[\\/]./.test(text) || /^\.\.?\/$/.test(text)) return true;
  const name = text.replace(/\/$/, '');
  return name.length > 1 && !/^\d+$/.test(name) &&
    isWordStart(line, start) && isWordEnd(line, end);
}

// 마지막 / 뒤가 그 폴더에 실제로 있는 특수한 이름이면 그 이름의 끝까지 경로를 늘린다.
function extendPath(line: string, start: number, end: number, list: ListSpecialNames): number {
  while (end < line.length) {
    const nameStart = line.lastIndexOf('/', end - 1) + 1;
    if (nameStart <= start) break;
    const nameEnds = list(line.slice(start, nameStart))
      .filter((name) => line.startsWith(name, nameStart))
      .map((name) => nameStart + name.length)
      .filter((nameEnd) => nameEnd > end && isNameEnd(line, nameEnd));
    if (nameEnds.length === 0) break;
    end = skipPlainPath(line, Math.max(...nameEnds));
  }
  return end;
}

function skipPlainPath(line: string, nameEnd: number): number {
  if (line[nameEnd] !== '/') return nameEnd;
  const rest = new RegExp(`[${PLAIN}/]*`, 'uy');
  rest.lastIndex = nameEnd;
  return nameEnd + (rest.exec(line)?.[0].length ?? 0);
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

function isNameEnd(line: string, index: number): boolean {
  return line[index] === '/' || isWordEnd(line, index);
}
