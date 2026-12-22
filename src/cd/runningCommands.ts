import * as vscode from 'vscode';

const runningExecutions = new WeakMap<vscode.Terminal, vscode.TerminalShellExecution>();

/**
 * Events added in VS Code 1.93. In older versions there is no way to tell whether a command is
 * running.
 */
type ExecutionEvents = Partial<Pick<
  typeof vscode.window,
  'onDidStartTerminalShellExecution' | 'onDidEndTerminalShellExecution'
>>;

export function trackRunningCommands(): vscode.Disposable[] {
  const events: ExecutionEvents = vscode.window;
  const started = events.onDidStartTerminalShellExecution?.(({terminal, execution}) => {
    runningExecutions.set(terminal, execution);
  });
  const ended = events.onDidEndTerminalShellExecution?.(({terminal, execution}) => {
    if (runningExecutions.get(terminal) === execution) {
      runningExecutions.delete(terminal);
    }
  });
  return [started, ended].filter((d): d is vscode.Disposable => d !== undefined);
}

export function isCommandRunning(terminal: vscode.Terminal): boolean {
  return runningExecutions.has(terminal);
}
