import * as vscode from 'vscode';

const runningExecutions = new WeakMap<vscode.Terminal, vscode.TerminalShellExecution>();

// 이 이벤트는 VS Code 1.93에서 생겼다. 더 낮은 버전에서는 실행 여부를 알 수 없다.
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
