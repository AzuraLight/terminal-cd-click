import * as vscode from 'vscode';

export function getActiveTerminalCwd(): string | null {
  return getShellIntegrationCwd() ?? getWorkspaceFolderPath();
}

function getShellIntegrationCwd(): string | null {
  const terminal = vscode.window.activeTerminal;
  if (!terminal) {
    return null;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const shellIntegration = (terminal as unknown as any).shellIntegration;
  const cwd = shellIntegration?.cwd;
  if (!cwd) {
    return null;
  }

  return cwd.fsPath ?? cwd.toString();
}

function getWorkspaceFolderPath(): string | null {
  const folders = vscode.workspace.workspaceFolders;
  if (!folders || folders.length === 0) {
    return null;
  }
  return folders[0].uri.fsPath;
}
