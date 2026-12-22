export function isShellPromptLine(line: string): boolean {
  return hasUserHostPrompt(line) || endsWithPromptSymbol(line);
}

function hasUserHostPrompt(line: string): boolean {
  return /[$%#>]\s/.test(line) && /\w+@\w+/.test(line);
}

function endsWithPromptSymbol(line: string): boolean {
  // "100%"처럼 숫자에 붙은 %는 프롬프트가 아니라 진행률이다.
  return /(?:[$#>]|(?<!\d)%)\s*$/.test(line);
}
