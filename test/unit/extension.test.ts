import {vscodeStub} from '../helpers/vscodeStub';
import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import type * as vscode from 'vscode';
import {activate} from '../../src/extension';
import {createDirectoryLinkProvider, DirectoryLink} from '../../src/link/linkProvider';

const NOTICE = 'A command is running in this terminal, so cd was not sent.';

describe('명령 실행 중의 cd', () => {
  let subscriptions: vscode.Disposable[];
  let sent: string[];
  let terminal: vscode.Terminal;

  beforeEach(() => {
    vscodeStub.reset();
    subscriptions = [];
    ({terminal, sent} = fakeTerminal());
  });

  afterEach(() => subscriptions.forEach((subscription) => subscription.dispose()));

  function start(): void {
    activate({subscriptions} as unknown as vscode.ExtensionContext);
  }

  function click(target = terminal): void {
    createDirectoryLinkProvider()
      .handleTerminalLink({dirPath: '/a', terminal: target} as DirectoryLink);
  }

  it('실행 중이면 보내지 않고 이유를 알린다', () => {
    start();
    vscodeStub.executionStarted.fire({terminal, execution: {}});
    click();
    assert.deepStrictEqual(sent, []);
    assert.deepStrictEqual(vscodeStub.messages, [NOTICE]);
  });

  it('끝나면 다시 보낸다', () => {
    start();
    const execution = {};
    vscodeStub.executionStarted.fire({terminal, execution});
    vscodeStub.executionEnded.fire({terminal, execution});
    click();
    assert.deepStrictEqual(sent, ['cd /a']);
    assert.deepStrictEqual(vscodeStub.messages, []);
  });

  it('다른 터미널의 실행에는 영향받지 않는다', () => {
    start();
    vscodeStub.executionStarted.fire({terminal, execution: {}});
    const other = fakeTerminal();
    click(other.terminal);
    assert.deepStrictEqual(other.sent, ['cd /a']);
  });

  it('앞 명령의 종료가 늦게 와도 새 명령은 실행 중이다', () => {
    start();
    const first = {};
    vscodeStub.executionStarted.fire({terminal, execution: first});
    vscodeStub.executionStarted.fire({terminal, execution: {}});
    vscodeStub.executionEnded.fire({terminal, execution: first});
    click();
    assert.deepStrictEqual(sent, []);
  });

  it('실행 이벤트가 없는 VS Code에서는 그대로 보낸다', () => {
    vscodeStub.supportsExecutionEvents = false;
    start();
    click();
    assert.deepStrictEqual(sent, ['cd /a']);
  });

  it('안내 문구가 모든 언어 파일에 있다', () => {
    const directory = path.join(process.cwd(), 'l10n');
    for (const file of fs.readdirSync(directory)) {
      const bundle = JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8'));
      assert.ok(bundle[NOTICE], file);
    }
  });
});

function fakeTerminal(): {terminal: vscode.Terminal; sent: string[]} {
  const sent: string[] = [];
  const terminal = {
    state: {},
    creationOptions: {},
    sendText: (text: string) => sent.push(text),
  } as unknown as vscode.Terminal;
  return {terminal, sent};
}
