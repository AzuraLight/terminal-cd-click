import * as assert from 'assert';
import {execFileSync, spawnSync} from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import {buildCdCommand} from '../../src/cd/cdCommand';
import {canCreate, createTree, removeTree} from '../helpers/tree';

describe('cdCommand', () => {
  const cases: Array<[string, string | undefined, boolean, string]> = [
    ['/a/b-c_d.e', 'zsh', false, 'cd /a/b-c_d.e'],
    ['/a/My Folder', 'zsh', false, `cd '/a/My Folder'`],
    ['/a/$HOME', undefined, false, `cd '/a/$HOME'`],
    [`/a/it's`, 'bash', false, `cd '/a/it'\\''s'`],
    ['C:\\a', 'pwsh', true, 'cd C:\\a'],
    ['C:\\[id]', 'pwsh', true, `cd -LiteralPath 'C:\\[id]'`],
    [`C:\\it's`, 'pwsh', true, `cd -LiteralPath 'C:\\it''s'`],
    ['/a/[id]', 'pwsh', false, `cd -LiteralPath '/a/[id]'`],
    ['D:\\a', 'cmd', true, 'cd /d D:\\a'],
    ['D:\\a&b', 'cmd', true, 'cd /d "D:\\a&b"'],
    ['C:\\a b', 'gitbash', true, `cd 'C:\\a b'`],
    ['C:\\a', undefined, true, 'cd C:\\a'],
    ['C:\\a b', undefined, true, 'cd "C:\\a b"'],
  ];
  for (const [dirPath, shell, onWindows, expected] of cases) {
    it(`${shell ?? (onWindows ? '알 수 없는 Windows 셸' : '알 수 없는 셸')}: ${dirPath}`, () => {
      assert.strictEqual(buildCdCommand(dirPath, shell, onWindows), expected);
    });
  }
});

interface RealShell {
  file: string;
  shell: string;
  run: (command: string) => void;
}

function posixShell(file: string, shell: string): RealShell {
  return {
    file, shell,
    run: (command) => execFileSync(file, ['-c', `${command} && echo ok > marker`]),
  };
}

function powerShell(file: string): RealShell {
  const run = (command: string) => execFileSync(file, [
    '-NoProfile', '-NonInteractive', '-Command',
    `$ErrorActionPreference = 'Stop'; ${command}; ` +
    `[IO.File]::WriteAllText((Join-Path $PWD.ProviderPath 'marker'), 'ok')`,
  ]);
  return {file, shell: 'pwsh', run};
}

function realShells(): RealShell[] {
  if (process.platform !== 'win32') {
    return [posixShell('/bin/zsh', 'zsh'), posixShell('/bin/bash', 'bash')];
  }
  const windows = process.env.SystemRoot ?? 'C:\\Windows';
  const programs = process.env.ProgramFiles ?? 'C:\\Program Files';
  const cmd = path.join(windows, 'System32\\cmd.exe');
  return [
    {
      file: cmd, shell: 'cmd',
      run: (command) => spawnSync(
        cmd, ['/d', '/s', '/c', `"${command} && echo ok> marker"`],
        {windowsVerbatimArguments: true},
      ),
    },
    powerShell(path.join(windows, 'System32\\WindowsPowerShell\\v1.0\\powershell.exe')),
    powerShell(path.join(programs, 'PowerShell\\7\\pwsh.exe')),
    posixShell(path.join(programs, 'Git\\bin\\bash.exe'), 'gitbash'),
  ];
}

describe('cdCommand 실제 셸', function() {
  const names = [
    'plain', 'My Folder', '한글폴더', `it's`, 'it’s', 'a$b', 'a;b', '[id]', 'a*b', 'a?b', '{x,y}',
    '<in>', '~tilde', '#hash', 'a!b', 'a"b', 'a`b', 'a\\b', '(group)', 'a&b', 'a|b', '^a',
    'a,b', 'a=b', '100%', '@at',
  ].filter(canCreate);
  let root: string;

  before(() => {
    root = createTree(names);
  });

  after(() => removeTree(root));

  for (const {file, shell, run} of realShells().filter((s) => fs.existsSync(s.file))) {
    it(`${path.basename(file)}(${shell})에서 모든 이름으로 이동한다`, function() {
      // eslint-disable-next-line no-invalid-this
      this.timeout(120000);
      const failed = names.filter((name) => {
        const target = path.join(root, name);
        try {
          run(buildCdCommand(target, shell));
        } catch {
          return true;
        }
        const moved = fs.existsSync(path.join(target, 'marker'));
        fs.rmSync(path.join(target, 'marker'), {force: true});
        return !moved;
      });
      assert.deepStrictEqual(failed, []);
    });
  }
});
