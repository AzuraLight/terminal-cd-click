export interface PathCandidate {
  readonly text: string;
  readonly startIndex: number;
  readonly length: number;
}

export function findDirectoryCandidatesFromLine(
  line: string,
  namesWithSpaces: readonly string[] = [],
): PathCandidate[] {
  const names = matchNamesWithSpaces(line, namesWithSpaces);
  const paths = matchPaths(line).filter((path) => !overlapsAny(path, names));
  return [...names, ...paths];
}

// 공백은 이름의 일부인지 구분자인지 글자만으로 알 수 없어 실제 이름과 대조한다.
// 긴 이름부터 찾아 "My Folder 2.txt" 안의 "My Folder"를 따로 잡지 않는다.
function matchNamesWithSpaces(line: string, names: readonly string[]): PathCandidate[] {
  const found: PathCandidate[] = [];
  const longestFirst = [...names].sort((a, b) => b.length - a.length);
  for (const name of longestFirst) {
    let start = line.indexOf(name);
    while (start !== -1) {
      const nameEnd = start + name.length;
      const end = line[nameEnd] === '/' ? nameEnd + 1 : nameEnd;
      const candidate = {text: name, startIndex: start, length: end - start};
      if (isSeparateWord(line, start, end) && !overlapsAny(candidate, found)) {
        found.push(candidate);
      }
      start = line.indexOf(name, nameEnd);
    }
  }
  return found;
}

function matchPaths(line: string): PathCandidate[] {
  const pattern = /[A-Z]:\\[\p{L}\p{M}\p{N}_.\-~@\\]+|[\p{L}\p{M}\p{N}_.\-~@/]+/gu;
  const results: PathCandidate[] = [];
  for (const match of line.matchAll(pattern)) {
    const raw = match[0];
    const startIndex = match.index as number;
    const isBareName = !/[\\/]./.test(raw) && !/^\.\.?\/$/.test(raw);
    if (/^\/+$/.test(raw)) continue;
    if (isBareName) {
      if (!isSeparateWord(line, startIndex, startIndex + raw.length)) continue;
      if (isBareNameSkippable(raw.replace(/\/$/, ''))) continue;
    }
    results.push({text: raw.replace(/(?<=.)\/$/, ''), startIndex, length: raw.length});
  }
  return results;
}

function isBareNameSkippable(name: string): boolean {
  return name.length <= 1 || /^\d+$/.test(name);
}

function isSeparateWord(line: string, start: number, end: number): boolean {
  return (start === 0 || /\s/.test(line[start - 1])) &&
    (end === line.length || /\s/.test(line[end]));
}

function overlapsAny(candidate: PathCandidate, others: readonly PathCandidate[]): boolean {
  return others.some((other) =>
    candidate.startIndex < other.startIndex + other.length &&
    other.startIndex < candidate.startIndex + candidate.length);
}
