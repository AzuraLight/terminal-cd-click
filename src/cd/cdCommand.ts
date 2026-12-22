/**
 * Builds the cd command in the syntax of a shell. For cmd it includes /d, without which cd does
 * not move to another drive.
 *
 * @param dirPath - The absolute path to move to.
 * @param shell - A value of vscode.TerminalState.shell, or undefined when unknown.
 * @param onWindows - Whether the shell runs on Windows.
 * @returns The command to send to the terminal.
 */
export function buildCdCommand(
  dirPath: string,
  shell: string | undefined,
  onWindows = process.platform === 'win32',
): string {
  if (shell === 'pwsh') {
    return buildForPowerShell(dirPath);
  }
  if (shell === 'cmd') {
    return `cd /d ${quoteForWindows(dirPath)}`;
  }
  if (shell === undefined && onWindows) {
    return `cd ${quoteForWindows(dirPath)}`;
  }
  return `cd ${quoteForPosix(dirPath)}`;
}

/**
 * Builds the cd command for PowerShell. Curly single quotes are doubled as well, because
 * PowerShell reads them as quotes.
 *
 * @param dirPath - The absolute path to move to.
 * @returns The command to send to the terminal.
 */
function buildForPowerShell(dirPath: string): string {
  if (/^[\w.:\\/-]+$/.test(dirPath)) {
    return `cd ${dirPath}`;
  }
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
