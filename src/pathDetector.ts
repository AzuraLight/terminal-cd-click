export interface PathCandidate {
  readonly text: string;
  readonly startIndex: number;
  readonly length: number;
}

export function findDirectoryCandidatesFromLine(
  line: string,
): PathCandidate[] {
  const results: PathCandidate[] = [];
  const seen = new Set<string>();

  const addUnique = (text: string, startIndex: number, length: number) => {
    const key = `${startIndex}:${length}`;
    if (!seen.has(key)) {
      seen.add(key);
      results.push({text, startIndex, length});
    }
  };

  matchAbsolutePaths(line, addUnique);
  matchRelativePaths(line, addUnique);
  matchBareDirectoryNames(line, addUnique);

  return results;
}

type AddFn = (text: string, startIndex: number, length: number) => void;

function matchAbsolutePaths(line: string, add: AddFn): void {
  const pattern = /(?:\/[\w.\-~]+(?:\/[\w.\-~]*)*|[A-Z]:\\[\w.\-~\\]+)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(line)) !== null) {
    add(match[0], match.index, match[0].length);
  }
}

function matchRelativePaths(line: string, add: AddFn): void {
  const pattern = /(?:\.\.?\/[\w.\-~/]*)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(line)) !== null) {
    add(match[0], match.index, match[0].length);
  }
}

function matchBareDirectoryNames(line: string, add: AddFn): void {
  const pattern = /(?<=\s|^)([\w.\-~][\w.\-~]*)\/?(?=\s|$)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(line)) !== null) {
    const word = match[1];
    if (!isBareWordSkippable(word)) {
      add(word, match.index, match[0].length);
    }
  }
}

function isBareWordSkippable(word: string): boolean {
  if (word.length <= 1) return true;
  if (/^\d+$/.test(word)) return true;
  if (/\.\w{1,5}$/.test(word) && !word.startsWith('.')) return true;
  return false;
}
