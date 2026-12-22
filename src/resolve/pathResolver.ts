import * as os from 'os';
import * as path from 'path';
import {checkIsDirectory} from './fileSystem';

export function resolveToDirectoryPath(
  candidate: string,
  baseDirectories: readonly string[],
): string | null {
  if (candidate.startsWith('~/') || candidate.startsWith('~\\')) {
    return directoryOrNull(path.join(os.homedir(), candidate.slice(2)));
  }
  if (path.isAbsolute(candidate)) {
    return directoryOrNull(candidate);
  }
  for (const base of baseDirectories) {
    const resolved = directoryOrNull(path.resolve(base, candidate));
    if (resolved) {
      return resolved;
    }
  }
  return null;
}

function directoryOrNull(targetPath: string): string | null {
  return checkIsDirectory(targetPath) ? targetPath : null;
}
