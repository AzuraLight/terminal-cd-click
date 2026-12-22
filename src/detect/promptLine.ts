// endsWithName: 줄 끝이 실제 이름이면 C#의 #처럼 끝 기호도 이름의 일부다.
export function isShellPromptLine(line: string, endsWithName = false): boolean {
  return hasUserHostPrompt(line) || (!endsWithName && endsWithPromptSymbol(line));
}

function hasUserHostPrompt(line: string): boolean {
  return /[$%#>]\s/.test(line) && /\w+@\w+/.test(line);
}

function endsWithPromptSymbol(line: string): boolean {
  // "100%"처럼 숫자에 붙은 %는 프롬프트가 아니라 진행률이다.
  return /(?:[$#>]|(?<!\d)%)\s*$/.test(line);
}
