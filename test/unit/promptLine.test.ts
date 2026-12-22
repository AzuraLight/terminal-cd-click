import * as assert from 'assert';
import {isShellPromptLine} from '../../src/detect/promptLine';

describe('promptLine', () => {
  for (const line of ['codnut@mac terminal % ls', 'user@host:~$ ls', 'terminal %', '$ ']) {
    it(`프롬프트로 본다: ${JSON.stringify(line)}`, () => {
      assert.strictEqual(isShellPromptLine(line), true);
    });
  }

  for (const line of ['', 'src  out', 'user@host', 'src 100%', 'progress 100% ']) {
    it(`출력으로 본다: ${JSON.stringify(line)}`, () => {
      assert.strictEqual(isShellPromptLine(line), false);
    });
  }
});
