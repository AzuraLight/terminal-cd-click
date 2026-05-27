import * as vscode from 'vscode';
import {findDirectoryCandidatesFromLine} from './pathDetector';
import {resolveToDirectoryPath} from './pathResolver';
import {getActiveTerminalCwd} from './terminalCwd';
import {sendCdCommandToTerminal} from './cdExecutor';
import {localizedTooltip} from './i18n';

interface DirectoryLink extends vscode.TerminalLink {
  readonly dirPath: string;
}

class DirectoryLinkProvider
implements vscode.TerminalLinkProvider<DirectoryLink> {
  provideTerminalLinks(
    context: vscode.TerminalLinkContext,
  ): DirectoryLink[] {
    if (isShellPromptLine(context.line)) {
      return [];
    }

    const cwd = getActiveTerminalCwd();
    return buildDirectoryLinksFromLine(context.line, cwd);
  }

  handleTerminalLink(link: DirectoryLink): void {
    sendCdCommandToTerminal(link.dirPath);
  }
}

function buildDirectoryLinksFromLine(
  line: string,
  cwd: string | null,
): DirectoryLink[] {
  const candidates = findDirectoryCandidatesFromLine(line);
  const links: DirectoryLink[] = [];

  for (const candidate of candidates) {
    const resolvedPath = resolveToDirectoryPath(candidate.text, cwd);
    if (resolvedPath) {
      links.push({
        startIndex: candidate.startIndex,
        length: candidate.length,
        tooltip: localizedTooltip(resolvedPath),
        dirPath: resolvedPath,
      });
    }
  }

  return links;
}

function isShellPromptLine(line: string): boolean {
  return hasUserHostPrompt(line) || endsWithPromptSymbol(line);
}

function hasUserHostPrompt(line: string): boolean {
  return /[$%#>]\s/.test(line) && /\w+@\w+/.test(line);
}

function endsWithPromptSymbol(line: string): boolean {
  return /[$%#>]\s*$/.test(line);
}

export function createDirectoryLinkProvider(): vscode.TerminalLinkProvider {
  return new DirectoryLinkProvider();
}
