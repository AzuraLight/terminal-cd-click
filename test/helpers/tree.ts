import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

// Windows는 이 글자가 든 이름을 만들 수 없다.
export function canCreate(name: string): boolean {
  return process.platform !== 'win32' || !/[<>:"\\|?*]/.test(name);
}

export function createTree(directories: string[], files: string[] = []): string {
  // native는 Windows의 짧은 이름(RUNNER~1)도 실제 이름으로 바꾼다.
  const root = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), 'terminal-cd-click-')),
  );
  directories.filter(canCreate).forEach((name) => fs.mkdirSync(path.join(root, name), {recursive: true}));
  files.filter(canCreate).forEach((name) => fs.writeFileSync(path.join(root, name), ''));
  return root;
}

export function removeTree(root: string): void {
  fs.rmSync(root, {recursive: true, force: true, maxRetries: 10});
}
