import * as assert from 'assert';
import {findDirectoryCandidatesFromLine} from '../../src/detect/pathDetector';

function detect(line: string): Array<[string, number, number]> {
  return findDirectoryCandidatesFromLine(line)
    .map((c) => [c.text, c.startIndex, c.length]);
}

describe('pathDetector', () => {
  it('빈 줄과 공백 줄에서는 후보가 없다', () => {
    assert.deepStrictEqual(detect(''), []);
    assert.deepStrictEqual(detect('   '), []);
  });

  it('한 줄에 나열된 이름을 각각의 위치로 찾는다', () => {
    assert.deepStrictEqual(detect('src  node_modules  out'), [
      ['src', 0, 3], ['node_modules', 5, 12], ['out', 19, 3],
    ]);
  });

  it('같은 이름이 두 번 나오면 위치별로 찾는다', () => {
    assert.deepStrictEqual(detect('src src'), [['src', 0, 3], ['src', 4, 3]]);
  });

  it('끝 슬래시는 링크 길이에만 포함한다', () => {
    assert.deepStrictEqual(detect('src/').filter(([text]) => text === 'src'), [['src', 0, 4]]);
  });

  it('절대 경로를 찾는다', () => {
    assert.deepStrictEqual(detect('/usr/local/bin'), [['/usr/local/bin', 0, 14]]);
  });

  it('괄호로 감싼 절대 경로는 괄호를 뺀다', () => {
    assert.deepStrictEqual(detect('(/usr/local)'), [['/usr/local', 1, 10]]);
  });

  it('숫자만 있는 단어와 한 글자 단어는 제외한다', () => {
    assert.deepStrictEqual(detect('a  2026'), []);
  });

  it('점으로 시작하는 폴더를 찾는다', () => {
    assert.deepStrictEqual(detect('.git'), [['.git', 0, 4]]);
  });
});

describe('pathDetector Windows', () => {
  const names: Record<string, string[]> = {
    '': ['My Folder', '[id]'],
    'C:\\': ['My Folder'],
    'C:\\My Folder\\': ['[id]'],
    'src\\': ['[id]'],
  };

  function detectOnWindows(line: string): string[] {
    return findDirectoryCandidatesFromLine(line, (directory) => names[directory] ?? [], true)
      .map((c) => c.text);
  }

  const cases: Array<[string, string[]]> = [
    ['src\\lib', ['src\\lib']],
    ['src/lib', ['src/lib']],
    ['.\\src\\lib\\', ['.\\src\\lib']],
    ['..\\up', ['..\\up']],
    ['.\\', ['.']],
    ['~\\src', ['~\\src']],
    ['C:\\src\\lib', ['C:\\src\\lib']],
    ['c:/src/lib', ['c:/src/lib']],
    ['C:\\', ['C:\\']],
    ['C:\\My Folder', ['C:\\My Folder']],
    ['C:\\My Folder\\src', ['C:\\My Folder\\src']],
    ['C:\\My Folder\\[id]', ['C:\\My Folder\\[id]']],
    ['My Folder\\src', ['My Folder\\src']],
    ['src\\[id]\\page', ['src\\[id]\\page']],
    ['    Directory: C:\\src', ['C:\\src']],
  ];
  for (const [line, expected] of cases) {
    it(`찾는다: ${line}`, () => {
      assert.deepStrictEqual(detectOnWindows(line).filter((t) => t !== 'Directory:'), expected);
    });
  }

  for (const line of ['\\\\server\\share', 'https://example.com/src', 'fooC:\\Users']) {
    it(`네트워크 경로나 잘린 경로를 후보로 내지 않는다: ${line}`, () => {
      assert.deepStrictEqual(detectOnWindows(line), []);
    });
  }

  it('macOS와 Linux에서는 \\를 구분자로 보지 않는다', () => {
    const found = findDirectoryCandidatesFromLine('src\\lib', () => [], false);
    assert.deepStrictEqual(found, []);
  });
});
