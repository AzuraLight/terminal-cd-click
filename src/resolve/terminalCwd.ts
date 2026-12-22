import * as vscode from 'vscode';

export function getTerminalCwd(terminal: vscode.Terminal): string | null {
  // shellIntegration은 engines.vscode의 최소 버전(1.80)에 없을 수 있다.
  const shellIntegration = terminal.shellIntegration as
    vscode.TerminalShellIntegration | undefined;
  return shellIntegration?.cwd?.fsPath ?? null;
}

export function getWorkspaceRoot(): string | null {
  return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? null;
}
