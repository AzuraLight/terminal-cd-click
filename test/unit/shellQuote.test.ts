import * as assert from 'assert';
import {execFileSync} from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import {escapeForPosixShell, escapeForWindowsShell} from '../../src/cd/shellQuote';
import {canCreate, createTree, removeTree} from '../helpers/tree';

describe('shellQuote', () => {
  it('POSIX: 특수 문자가 없으면 그대로 둔다', () => {
    assert.strictEqual(escapeForPosixShell('/a/b-c_d.e'), '/a/b-c_d.e');
  });

  it('POSIX: 공백과 $는 작은따옴표로 감싼다', () => {
    assert.strictEqual(escapeForPosixShell('/a/My Folder'), `'/a/My Folder'`);
    assert.strictEqual(escapeForPosixShell('/a/$HOME'), `'/a/$HOME'`);
  });

  it('POSIX: 작은따옴표를 이스케이프한다', () => {
    assert.strictEqual(escapeForPosixShell(`/a/it's`), `'/a/it'\\''s'`);
  });

  it('Windows: 공백과 &는 큰따옴표로 감싼다', () => {
    assert.strictEqual(escapeForWindowsShell('C:\\a'), 'C:\\a');
    assert.strictEqual(escapeForWindowsShell('C:\\My Folder'), '"C:\\My Folder"');
    assert.strictEqual(escapeForWindowsShell('C:\\a&b'), '"C:\\a&b"');
  });
});

describe('shellQuote 실제 셸', () => {
  const names = [
    'plain', 'My Folder', '한글폴더', `it's`, 'a$b', 'a;b', '[id]', 'a*b', 'a?b', '{x,y}',
    '<in>', '~tilde', '#hash', 'a!b', 'a"b', 'a`b', 'a\\b', '(group)', 'a&b', 'a|b', '^a',
  ].filter(canCreate);
  let root: string;

  before(() => {
    root = createTree(names);
  });

  after(() => removeTree(root));

  for (const shell of ['/bin/zsh', '/bin/bash'].filter((file) => fs.existsSync(file))) {
    for (const name of names) {
      it(`${shell}에서 이동한다: ${name}`, () => {
        const target = path.join(root, name);
        const command = `cd ${escapeForPosixShell(target)} && pwd`;
        assert.strictEqual(execFileSync(shell, ['-c', command], {encoding: 'utf8'}), `${target}\n`);
      });
    }
  }
});
