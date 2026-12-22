import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

/**
 * Tells whether this platform can create an entry with a name. Windows reserves some characters.
 *
 * @param name - The name or relative path to check.
 * @returns True when the name can be created.
 */
export function canCreate(name: string): boolean {
  return process.platform !== 'win32' || !/[<>:"\\|?*]/.test(name);
}

/**
 * Creates a temporary directory tree. The root is resolved with realpathSync.native, which also
 * turns a Windows short name such as RUNNER~1 into the real one.
 *
 * @param directories - The directories to create, relative to the root.
 * @param files - The empty files to create, relative to the root.
 * @returns The root of the tree.
 */
export function createTree(directories: string[], files: string[] = []): string {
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
