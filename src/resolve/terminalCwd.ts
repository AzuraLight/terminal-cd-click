import * as vscode from 'vscode';

/**
 * Returns the working directory that shell integration reports. The shellIntegration property
 * does not exist in VS Code 1.80, the oldest version engines.vscode allows.
 *
 * @param terminal - The terminal to read.
 * @returns The working directory, or null when it is unknown.
 */
export function getTerminalCwd(terminal: vscode.Terminal): string | null {
  const shellIntegration = terminal.shellIntegration as
    vscode.TerminalShellIntegration | undefined;
  return shellIntegration?.cwd?.fsPath ?? null;
}

export function getWorkspaceRoot(): string | null {
  return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? null;
}
