import {vscodeStub} from '../helpers/vscodeStub';
import * as assert from 'assert';
import * as os from 'os';
import * as path from 'path';
import type * as vscode from 'vscode';
import {createDirectoryLinkProvider, DirectoryLink} from '../../src/link/linkProvider';
import {canCreate, createTree, removeTree} from '../helpers/tree';

interface FakeTerminal {
  terminal: vscode.Terminal;
  sent: string[];
}

function fakeTerminal(cwd?: string): FakeTerminal {
  const sent: string[] = [];
  const terminal = {
    shellIntegration: cwd === undefined ? undefined : {cwd: {fsPath: cwd}},
    state: {},
    creationOptions: {},
    sendText: (text: string) => sent.push(text),
  } as unknown as vscode.Terminal;
  return {terminal, sent};
}

function linksOf(terminal: vscode.Terminal, line: string): DirectoryLink[] {
  const token = {} as vscode.CancellationToken;
  return createDirectoryLinkProvider()
    .provideTerminalLinks({terminal, line}, token) as DirectoryLink[];
}

describe('linkProvider', () => {
  let root: string;
  let workspace: string;

  before(() => {
    root = createTree([
      'src/lib', 'node_modules/@types', 'My Folder', 'My', '한글폴더', '한글 폴더',
      'conf.d', 'my.app', 'next.js', '.git', 'first/only-first', 'second', 'a*b',
      'My Folder/src', 'My Folder/Sub Folder/deep', 'app/[id]/page', 'app/[id]/[slug]',
      'app/my', 'app/my notes', 'app/my notes old', '*', `it's`, 'a$b', '(group)', '한글 폴더/하위 폴더',
      'C#', 'cash$', 'a>', 'langs/C#', '50 %',
    ], ['F#', 'app/my notes.txt', 'Makefile', 'README.md', 'My Folder 2.txt', 'src notes.txt']);
    workspace = createTree(['workspace-only', 'Work Space', 'src']);
  });

  after(() => {
    removeTree(root);
    removeTree(workspace);
  });

  beforeEach(() => vscodeStub.reset());

  function assertLinks(line: string, expected: Array<[string, string]>): void {
    const actual = linksOf(fakeTerminal(root).terminal, line).map((link) => [
      line.slice(link.startIndex, link.startIndex + link.length), link.dirPath,
    ]);
    assert.deepStrictEqual(actual, expected);
  }

  const inRoot: Array<[string, string]> = [
    ['src', 'src'],
    ['src/', 'src'],
    ['./src/lib', 'src/lib'],
    ['src/lib', 'src/lib'],
    ['src/lib/', 'src/lib'],
    ['node_modules/@types', 'node_modules/@types'],
    ['My Folder', 'My Folder'],
    ['My Folder/', 'My Folder'],
    ['한글폴더', '한글폴더'],
    ['한글 폴더', '한글 폴더'],
    ['conf.d', 'conf.d'],
    ['my.app', 'my.app'],
    ['next.js', 'next.js'],
    ['.git', '.git'],
    ['My Folder/src', 'My Folder/src'],
    ['./My Folder/src', 'My Folder/src'],
    ['My Folder/Sub Folder', 'My Folder/Sub Folder'],
    ['My Folder/Sub Folder/deep/', 'My Folder/Sub Folder/deep'],
    ['한글 폴더/하위 폴더', '한글 폴더/하위 폴더'],
    ['app/my notes', 'app/my notes'],
    ['app/my notes old', 'app/my notes old'],
    ['a*b', 'a*b'],
    [`it's`, `it's`],
    ['a$b', 'a$b'],
    ['(group)', '(group)'],
    ['C#', 'C#'],
    ['cash$', 'cash$'],
    ['a>', 'a>'],
    ['50 %', '50 %'],
    ['langs/C#', 'langs/C#'],
    ['app/[id]', 'app/[id]'],
    ['app/[id]/page', 'app/[id]/page'],
    ['app/[id]/[slug]', 'app/[id]/[slug]'],
  ];
  if (process.platform === 'win32') {
    inRoot.push(
      ['src\\lib', 'src\\lib'],
      ['.\\src\\lib', 'src\\lib'],
      ['src\\', 'src'],
      ['My Folder\\src', 'My Folder\\src'],
      ['app\\[id]\\page', 'app\\[id]\\page'],
      ['한글 폴더\\하위 폴더', '한글 폴더\\하위 폴더'],
    );
  }
  const creatable = inRoot.filter(([, name]) => canCreate(name.replace(/\\/g, '/')));
  for (const [text, directory] of creatable) {
    it(`링크 하나로 잡는다: ${text}`, () => {
      assertLinks(text, [[text, path.join(root, directory)]]);
    });
    it(`ls -l 줄에서 잡는다: ${text}`, () => {
      assertLinks(`drwxr-xr-x@ 2 me  staff  64 Dec 22 15:04 ${text}`, [
        [text, path.join(root, directory)],
      ]);
    });
  }

  it('절대 경로와 ../ 경로', () => {
    assertLinks(root, [[root, root]]);
    const parent = `../${path.basename(root)}/src`;
    assertLinks(parent, [[parent, path.join(root, 'src')]]);
    assertLinks('../', [['../', path.dirname(root)]]);
    assertLinks('./', [['./', root]]);
  });

  it('공백과 특수 문자가 든 절대 경로와 ../ 경로', () => {
    for (const directory of ['My Folder', 'My Folder/Sub Folder/deep', 'app/[id]/page', 'a*b'].filter(canCreate)) {
      const absolute = path.join(root, directory);
      assertLinks(absolute, [[absolute, absolute]]);
      assertLinks(`cd ${absolute} done`, [[absolute, absolute]]);
      const parent = `../${path.basename(root)}/${directory}`;
      assertLinks(parent, [[parent, absolute]]);
    }
  });

  it('하위 경로에서도 공백이 든 파일의 일부를 폴더로 잡지 않는다', () => {
    assertLinks('app/my notes.txt', []);
    assertLinks('My Folder/missing', []);
  });

  it('특수 문자 이름과 다른 이름이 한 줄에 섞여도 각각 잡는다', () => {
    assertLinks('app/[id]  a$b  My Folder/src  src', [
      ['app/[id]', path.join(root, 'app/[id]')],
      ['a$b', path.join(root, 'a$b')],
      ['My Folder/src', path.join(root, 'My Folder/src')],
      ['src', path.join(root, 'src')],
    ]);
  });

  it('~/ 경로는 홈 폴더에서 찾는다', () => {
    const originalHome = process.env.HOME;
    const originalProfile = process.env.USERPROFILE;
    process.env.HOME = process.env.USERPROFILE = root;
    try {
      assert.strictEqual(os.homedir(), root);
      const links = linksOf(fakeTerminal(workspace).terminal, '~/src/lib');
      assert.deepStrictEqual(links.map((l) => [l.startIndex, l.length, l.dirPath]), [
        [0, 9, path.join(root, 'src/lib')],
      ]);
      const [spaced] = linksOf(fakeTerminal(workspace).terminal, '~/My Folder/src');
      assert.strictEqual(spaced?.dirPath, path.join(root, 'My Folder/src'));
    } finally {
      restoreEnv('HOME', originalHome);
      restoreEnv('USERPROFILE', originalProfile);
    }
  });

  it('한 줄에 섞인 이름을 각각 잡는다', () => {
    assertLinks('My Folder\tMy Folder 2.txt\tconf.d\t\tsrc\t한글폴더', [
      ['My Folder', path.join(root, 'My Folder')],
      ['conf.d', path.join(root, 'conf.d')],
      ['src', path.join(root, 'src')],
      ['한글폴더', path.join(root, '한글폴더')],
    ]);
  });

  it('공백이 든 파일 이름의 일부를 폴더로 잡지 않는다', () => {
    assertLinks('My Folder 2.txt', []);
    assertLinks('src notes.txt', []);
  });

  it('다른 글자에 붙은 이름은 잡지 않는다', () => {
    assertLinks('한글 폴더들', []);
    assertLinks('새한글 폴더', []);
    assertLinks('src:', []);
    assertLinks('(src)', []);
    assertLinks(':src', []);
    assertLinks(':한글 폴더', []);
    assertLinks('app/my notesX', [['app/my', path.join(root, 'app/my')]]);
  });

  it('없는 경로의 뒷부분만 잘라 절대 경로로 잡지 않는다', () => {
    assertLinks(`없는폴더${root}`, []);
    assertLinks(`missing@${root}`, []);
  });

  it('특수 문자 한 글자는 폴더가 있어도 잡지 않는다', () => {
    assertLinks('a * b', []);
  });

  it('기준 폴더가 없어도 절대 경로는 잡는다', () => {
    const links = linksOf(fakeTerminal().terminal, root);
    assert.deepStrictEqual(links.map((l) => l.dirPath), [root]);
  });

  it('공백 이름이 여러 번 나오면 모두 잡는다', () => {
    const target = path.join(root, 'My Folder');
    assertLinks('My Folder  My Folder', [['My Folder', target], ['My Folder', target]]);
  });

  it('파일과 없는 이름은 링크가 아니다', () => {
    assertLinks('Makefile  README.md  missing  missing/src  /missing', []);
    assertLinks('', []);
    assertLinks('/ // 2026 a', []);
  });

  it('진행률 줄은 읽고 프롬프트 줄은 건너뛴다', () => {
    assertLinks('src 100%', [['src', path.join(root, 'src')]]);
    assertLinks('src %', []);
    assertLinks('user@host src % ls src', []);
  });

  it('기호로 끝나는 실제 이름이 줄 끝에 있으면 프롬프트로 보지 않는다', () => {
    const src: [string, string] = ['src', path.join(root, 'src')];
    assertLinks('src  C#', [src, ['C#', path.join(root, 'C#')]]);
    assertLinks('src  C#  ', [src, ['C#', path.join(root, 'C#')]]);
    assertLinks('src  F#', [src]);
  });

  it('기호가 이름에 붙지 않았거나 없는 이름이면 프롬프트로 본다', () => {
    for (const line of ['src #', 'src $', 'src >', 'C# #', 'C# src $', 'src missing#']) {
      assertLinks(line, []);
    }
    assertLinks('user@host $ ls C#', []);
  });

  it('cwd에 없으면 워크스페이스에서 찾고, 둘 다 있으면 cwd가 먼저다', () => {
    vscodeStub.workspaceFolder = workspace;
    assertLinks('workspace-only', [['workspace-only', path.join(workspace, 'workspace-only')]]);
    assertLinks('Work Space', [['Work Space', path.join(workspace, 'Work Space')]]);
    assertLinks('src', [['src', path.join(root, 'src')]]);
  });

  it('셸 통합이 없으면 워크스페이스에서 찾고, 워크스페이스도 없으면 링크가 없다', () => {
    assert.deepStrictEqual(linksOf(fakeTerminal().terminal, 'src'), []);
    vscodeStub.workspaceFolder = workspace;
    const links = linksOf(fakeTerminal().terminal, 'src');
    assert.deepStrictEqual(links.map((l) => l.dirPath), [path.join(workspace, 'src')]);
  });

  it('링크가 속한 터미널의 cwd로 찾고 그 터미널에만 cd를 보낸다', () => {
    const first = fakeTerminal(path.join(root, 'first'));
    const second = fakeTerminal(path.join(root, 'second'));
    assert.deepStrictEqual(linksOf(second.terminal, 'only-first'), []);
    const [link] = linksOf(first.terminal, 'only-first');
    createDirectoryLinkProvider().handleTerminalLink(link);
    assert.deepStrictEqual(first.sent, [`cd ${path.join(root, 'first/only-first')}`]);
    assert.deepStrictEqual(second.sent, []);
  });

  it('알림은 설정을 켰을 때만 띄운다', () => {
    const {terminal} = fakeTerminal(root);
    const provider = createDirectoryLinkProvider();
    const [link] = linksOf(terminal, 'src');
    provider.handleTerminalLink(link);
    assert.deepStrictEqual(vscodeStub.messages, []);
    vscodeStub.showNotification = true;
    provider.handleTerminalLink(link);
    assert.deepStrictEqual(vscodeStub.messages, [`cd → ${path.join(root, 'src')}`]);
  });
});

function restoreEnv(name: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}
