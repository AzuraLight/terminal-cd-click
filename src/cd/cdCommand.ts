// shell은 vscode.TerminalState.shell의 값이며, 알 수 없으면 undefined다.
export function buildCdCommand(
  dirPath: string,
  shell: string | undefined,
  onWindows = process.platform === 'win32',
): string {
  if (shell === 'pwsh') {
    return buildForPowerShell(dirPath);
  }
  if (shell === 'cmd') {
    // /d가 없으면 다른 드라이브로 이동하지 않는다.
    return `cd /d ${quoteForWindows(dirPath)}`;
  }
  if (shell === undefined && onWindows) {
    return `cd ${quoteForWindows(dirPath)}`;
  }
  return `cd ${quoteForPosix(dirPath)}`;
}

function buildForPowerShell(dirPath: string): string {
  if (/^[\w.:\\/-]+$/.test(dirPath)) {
    return `cd ${dirPath}`;
  }
  // PowerShell은 굽은 작은따옴표도 따옴표로 읽으므로 함께 두 번 쓴다.
  return `cd -LiteralPath '${dirPath.replace(/['‘’‚‛]/g, '$&$&')}'`;
}

function quoteForWindows(dirPath: string): string {
  return /^[\w.:\\/-]+$/.test(dirPath) ? dirPath : `"${dirPath}"`;
}

function quoteForPosix(dirPath: string): string {
  if (/^[\w@%+=:,./-]+$/.test(dirPath)) {
    return dirPath;
  }
  return `'${dirPath.replace(/'/g, '\'\\\'\'')}'`;
}
