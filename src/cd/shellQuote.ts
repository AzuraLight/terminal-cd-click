import * as os from 'os';

export function escapePathForShell(filePath: string): string {
  return os.platform() === 'win32' ?
    escapeForWindowsShell(filePath) :
    escapeForPosixShell(filePath);
}

export function escapeForPosixShell(filePath: string): string {
  if (/^[\w@%+=:,./-]+$/.test(filePath)) {
    return filePath;
  }
  return `'${filePath.replace(/'/g, '\'\\\'\'')}'`;
}

export function escapeForWindowsShell(filePath: string): string {
  if (/[\s&|<>^()"]/.test(filePath)) {
    return `"${filePath.replace(/"/g, '""')}"`;
  }
  return filePath;
}
