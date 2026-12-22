import * as path from 'path';
import * as vscode from 'vscode';

/**
 * Detects which shell a terminal runs. state.shell does not exist in older versions of VS Code
 * and is empty for a moment in a new terminal. Until it is known, the shell is taken from the
 * executable the terminal was created with, or from the default shell.
 *
 * @param terminal - The terminal to inspect.
 * @returns A value of vscode.TerminalState.shell, or undefined when unknown.
 */
export function detectShell(terminal: vscode.Terminal): string | undefined {
  const state: Partial<vscode.TerminalState> = terminal.state;
  if (state.shell) {
    return state.shell;
  }
  const options = terminal.creationOptions;
  const shellPath = ('shellPath' in options && options.shellPath) || vscode.env.shell;
  const name = path.win32.basename(shellPath).toLowerCase().replace(/\.exe$/, '');
  return name === 'powershell' ? 'pwsh' : name || undefined;
}
