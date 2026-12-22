import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import {
  activateTerminal, clickDirectory, clickLink, createWorkspaceTree, linksOf, openTerminal,
  waitForCwd, waitUntil,
} from '../helpers/terminal';
import {canCreate, removeTree} from '../helpers/tree';

const NAMES = ['plain', 'My Folder', '한글폴더', `it's`, 'a$b', 'a;b', '[id]', 'a*b'].filter(canCreate);

describe('cd 실행', () => {
  let root: string;
  let terminal: vscode.Terminal;

  before(() => {
    root = createWorkspaceTree([...NAMES, 'src/lib', 'My Folder/[id]', 'first/only-first', 'second']);
  });

  beforeEach(async () => {
    terminal = await openTerminal(root);
  });

  afterEach(() => {
    vscode.window.terminals.forEach((t) => t.dispose());
  });

  after(() => {
    removeTree(root);
  });

  it('링크를 누르면 이동하고, 다음 링크는 옮긴 위치에서 찾는다', async () => {
    await clickLink(terminal, 'src', 'src');
    await waitForCwd(terminal, path.join(root, 'src'));
    await clickLink(terminal, 'lib', 'lib');
    await waitForCwd(terminal, path.join(root, 'src/lib'));
  });

  it('공백과 특수 문자가 든 경로 링크를 누르면 이동한다', async () => {
    await clickLink(terminal, 'My Folder/[id]', 'My Folder/[id]');
    await waitForCwd(terminal, path.join(root, 'My Folder/[id]'));
  });

  for (const name of NAMES) {
    it(`폴더로 이동한다: ${name}`, async () => {
      await clickDirectory(terminal, path.join(root, name));
      await waitForCwd(terminal, path.join(root, name));
    });
  }

  it('활성 터미널이 아니라 링크가 속한 터미널의 cwd로 찾는다', async () => {
    const first = await openTerminal(path.join(root, 'first'));
    await openTerminal(path.join(root, 'second'));
    assert.deepStrictEqual(await linksOf(first, 'only-first'), [
      {text: 'only-first', dirPath: path.join(root, 'first/only-first')},
    ]);
  });

  it('활성 터미널이 아니라 링크가 속한 터미널에서 cd한다', async () => {
    const second = await openTerminal(path.join(root, 'second'));
    await activateTerminal(terminal);
    const target = path.join(root, 'src');
    await clickLink(second, target, target);
    await waitForCwd(second, target);
  });

  describe('알림 설정', () => {
    const original = vscode.window.showInformationMessage;
    let messages: string[];

    beforeEach(() => {
      messages = [];
      vscode.window.showInformationMessage = (async (message: string) => {
        messages.push(message);
      }) as typeof original;
    });

    afterEach(async () => {
      vscode.window.showInformationMessage = original;
      await setShowNotification(undefined);
    });

    it('명령이 실행 중이면 입력하지 않고 알리며, 끝나면 이동한다', async () => {
      const captured = path.join(root, 'captured.txt');
      const events: string[] = [];
      const listeners = [
        vscode.window.onDidStartTerminalShellExecution(() => events.push('start')),
        vscode.window.onDidEndTerminalShellExecution(() => events.push('end')),
      ];
      const onWindows = process.platform === 'win32';
      terminal.sendText(onWindows ?
        `Read-Host | Set-Content '${captured}'` :
        `head -n 1 > ${captured}`);
      await waitUntil(() => '명령 시작', () => events.includes('start'));
      await clickDirectory(terminal, path.join(root, 'plain'));
      terminal.sendText('typed');
      await waitUntil(() => '명령 종료', () => events.includes('end'));
      listeners.forEach((listener) => listener.dispose());
      assert.strictEqual(fs.readFileSync(captured, 'utf8').trimEnd(), 'typed');
      assert.strictEqual(messages.length, 1);
      await clickDirectory(terminal, path.join(root, 'plain'));
      await waitForCwd(terminal, path.join(root, 'plain'));
    });

    it('기본값에서는 알림이 없다', async () => {
      await clickDirectory(terminal, path.join(root, 'plain'));
      assert.deepStrictEqual(messages, []);
    });

    it('켜면 이동한 경로를 알린다', async () => {
      await setShowNotification(true);
      await clickDirectory(terminal, path.join(root, 'plain'));
      assert.deepStrictEqual(messages, [`cd → ${path.join(root, 'plain')}`]);
    });
  });
});

async function setShowNotification(value: boolean | undefined): Promise<void> {
  await vscode.workspace.getConfiguration('terminalCdClick')
    .update('showNotification', value, vscode.ConfigurationTarget.Global);
}
