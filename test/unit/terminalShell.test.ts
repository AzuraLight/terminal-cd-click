import {vscodeStub} from '../helpers/vscodeStub';
import * as assert from 'assert';
import type * as vscode from 'vscode';
import {detectShell} from '../../src/cd/terminalShell';

describe('terminalShell', () => {
  const powershell = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
  const cases: Array<[string, object, object, string, string | undefined]> = [
    ['VS Code가 알려 준 셸이 먼저다', {shell: 'cmd'}, {shellPath: powershell}, '/bin/zsh', 'cmd'],
    ['터미널에 지정한 셸', {}, {shellPath: powershell}, 'C:\\Windows\\System32\\cmd.exe', 'pwsh'],
    ['기본 셸 cmd', {}, {}, 'C:\\Windows\\System32\\cmd.exe', 'cmd'],
    ['기본 셸 PowerShell 7', {}, {}, 'C:\\Program Files\\PowerShell\\7\\pwsh.exe', 'pwsh'],
    ['기본 셸 zsh', {}, {}, '/bin/zsh', 'zsh'],
    ['아무 정보도 없음', {}, {}, '', undefined],
  ];
  for (const [title, state, creationOptions, defaultShell, expected] of cases) {
    it(title, () => {
      vscodeStub.reset();
      vscodeStub.defaultShell = defaultShell;
      const terminal = {state, creationOptions} as unknown as vscode.Terminal;
      assert.strictEqual(detectShell(terminal), expected);
    });
  }
});
