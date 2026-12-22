/**
 * Tells whether a terminal line is a shell prompt rather than command output.
 *
 * @param line - The terminal line.
 * @param endsWithName - Whether the line ends with the name of a real entry. The last symbol
 *     is then part of that name, like the # of C#.
 * @returns True when the line is a prompt.
 */
export function isShellPromptLine(line: string, endsWithName = false): boolean {
  return hasUserHostPrompt(line) || (!endsWithName && endsWithPromptSymbol(line));
}

function hasUserHostPrompt(line: string): boolean {
  return /[$%#>]\s/.test(line) && /\w+@\w+/.test(line);
}

/**
 * Tells whether a line ends with a prompt symbol. A % right after a digit is a percentage,
 * as in "100%", not a prompt.
 *
 * @param line - The terminal line.
 * @returns True when the last symbol is a prompt symbol.
 */
function endsWithPromptSymbol(line: string): boolean {
  return /(?:[$#>]|(?<!\d)%)\s*$/.test(line);
}
