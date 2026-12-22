import * as fs from 'fs';

export function checkIsDirectory(targetPath: string): boolean {
  try {
    return fs.statSync(targetPath).isDirectory();
  } catch {
    return false;
  }
}

export function listNamesWithSpaces(directory: string): string[] {
  try {
    return fs.readdirSync(directory).filter((name) => name.includes(' '));
  } catch {
    return [];
  }
}
