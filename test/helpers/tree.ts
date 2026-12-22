import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

export function createTree(directories: string[], files: string[] = []): string {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'terminal-cd-click-')));
  directories.forEach((name) => fs.mkdirSync(path.join(root, name), {recursive: true}));
  files.forEach((name) => fs.writeFileSync(path.join(root, name), ''));
  return root;
}

export function removeTree(root: string): void {
  fs.rmSync(root, {recursive: true, force: true});
}
