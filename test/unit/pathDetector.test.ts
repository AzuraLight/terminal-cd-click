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
