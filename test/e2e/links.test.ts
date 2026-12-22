import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import {linksOf, createWorkspaceTree, openTerminal} from '../helpers/terminal';
import {canCreate, removeTree} from '../helpers/tree';

describe('링크 감지', () => {
  let root: string;
  let terminal: vscode.Terminal;

  before(async () => {
    root = createWorkspaceTree([
      'src/lib', 'node_modules/@types', 'My Folder', '한글폴더', 'conf.d', 'my.app', 'next.js',
      'My Folder/src', 'app/[id]/page', 'a*b', 'C#',
    ]);
    fs.writeFileSync(path.join(root, 'Makefile'), '');
    terminal = await openTerminal(root);
  });

  after(() => {
    terminal.dispose();
    removeTree(root);
  });

  async function assertLinks(line: string, expected: Array<[string, string]>): Promise<void> {
    assert.deepStrictEqual(
      await linksOf(terminal, line),
      expected.map(([text, dirPath]) => ({text, dirPath})),
    );
  }

  it('확장이 활성화된다', async () => {
    const extension = vscode.extensions.getExtension('AzuraLight.terminal-cd-click');
    assert.ok(extension);
    await extension.activate();
    assert.strictEqual(extension.isActive, true);
  });

  it('폴더 이름만 링크로 만든다', () =>
    assertLinks('Makefile  src  missing', [['src', path.join(root, 'src')]]));

  it('절대 경로', () => assertLinks(root, [[root, root]]));

  it('./ 상대 경로', () => assertLinks('./src/lib', [['./src/lib', path.join(root, 'src/lib')]]));

  it('../ 상대 경로', () => {
    const line = `../${path.basename(root)}/src`;
    return assertLinks(line, [[line, path.join(root, 'src')]]);
  });

  it('프롬프트 줄은 건너뛴다', () => assertLinks('user@host src % ls src', []));

  it('터미널 cwd에 없으면 워크스페이스에서 찾는다', () => {
    const workspace = vscode.workspace.workspaceFolders?.[0].uri.fsPath;
    assert.ok(workspace);
    return assertLinks(
      'workspace-only', [['workspace-only', path.join(workspace, 'workspace-only')]],
    );
  });

  it('접두사 없는 상대 경로 src/lib', () =>
    assertLinks('src/lib', [['src/lib', path.join(root, 'src/lib')]]));

  it('@가 든 경로 node_modules/@types', () =>
    assertLinks('node_modules/@types', [
      ['node_modules/@types', path.join(root, 'node_modules/@types')],
    ]));

  it('공백이 든 폴더', () => assertLinks('My Folder', [['My Folder', path.join(root, 'My Folder')]]));

  it('한글 폴더', () => assertLinks('한글폴더', [['한글폴더', path.join(root, '한글폴더')]]));

  for (const name of ['conf.d', 'my.app', 'next.js']) {
    it(`확장자처럼 보이는 폴더 ${name}`, () => assertLinks(name, [[name, path.join(root, name)]]));
  }

  for (const name of ['My Folder/src', 'app/[id]/page', 'a*b'].filter(canCreate)) {
    it(`공백이나 특수 문자가 든 경로 ${name}`, async () => {
      await assertLinks(name, [[name, path.join(root, name)]]);
      await assertLinks(path.join(root, name), [[path.join(root, name), path.join(root, name)]]);
    });
  }

  it('기호로 끝나는 폴더 C#', () => assertLinks('src  C#', [
    ['src', path.join(root, 'src')], ['C#', path.join(root, 'C#')],
  ]));

  it('%로 끝나는 출력 줄', () => assertLinks('src 100%', [['src', path.join(root, 'src')]]));

  it('~/ 경로', () => {
    const name = fs.readdirSync(os.homedir(), {withFileTypes: true})
      .find((entry) => entry.isDirectory() && /^\w+$/.test(entry.name))?.name;
    assert.ok(name, '홈 폴더에 하위 폴더가 필요함');
    return assertLinks(`~/${name}`, [[`~/${name}`, path.join(os.homedir(), name)]]);
  });
});
