import * as path from 'path';
import * as vscode from 'vscode';

// state.shell은 오래된 VS Code에는 없고, 새 터미널에서는 잠시 비어 있다.
// 그동안은 터미널을 만들 때 지정한 셸이나 기본 셸의 실행 파일 이름으로 판별한다.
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
