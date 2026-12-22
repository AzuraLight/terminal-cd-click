import * as vscode from 'vscode';
import {findDirectoryCandidatesFromLine, isSpecialName} from '../detect/pathDetector';
import {isShellPromptLine} from '../detect/promptLine';
import {listNames} from '../resolve/fileSystem';
import {resolveToDirectoryPath} from '../resolve/pathResolver';
import {getTerminalCwd, getWorkspaceRoot} from '../resolve/terminalCwd';
import {sendCdCommandToTerminal} from '../cd/cdExecutor';
import {localizedTooltip} from '../i18n';

export interface DirectoryLink extends vscode.TerminalLink {
  readonly dirPath: string;
  readonly terminal: vscode.Terminal;
}

class DirectoryLinkProvider
implements vscode.TerminalLinkProvider<DirectoryLink> {
  provideTerminalLinks(
    context: vscode.TerminalLinkContext,
  ): DirectoryLink[] {
    return buildDirectoryLinks(context.line, context.terminal);
  }

  handleTerminalLink(link: DirectoryLink): void {
    sendCdCommandToTerminal(link.terminal, link.dirPath);
  }
}

function buildDirectoryLinks(line: string, terminal: vscode.Terminal): DirectoryLink[] {
  const baseDirectories = findBaseDirectories(terminal);
  const listSpecialNames = (directory: string): string[] => {
    const directories = directory === '' ?
      baseDirectories :
      [resolveToDirectoryPath(directory, baseDirectories)];
    return directories
      .flatMap((found) => found === null ? [] : listNames(found))
      .filter(isSpecialName);
  };
  const candidates = findDirectoryCandidatesFromLine(line, listSpecialNames);
  const lineEnd = line.trimEnd().length;
  const endsWithName = candidates.some((c) => c.startIndex + c.length === lineEnd);
  if (isShellPromptLine(line, endsWithName)) {
    return [];
  }

  const links: DirectoryLink[] = [];
  for (const candidate of candidates) {
    const dirPath = resolveToDirectoryPath(candidate.text, baseDirectories);
    if (dirPath) {
      links.push({
        startIndex: candidate.startIndex,
        length: candidate.length,
        tooltip: localizedTooltip(dirPath),
        dirPath,
        terminal,
      });
    }
  }

  return links;
}

function findBaseDirectories(terminal: vscode.Terminal): string[] {
  const directories = [getTerminalCwd(terminal), getWorkspaceRoot()]
    .filter((directory): directory is string => directory !== null);
  return [...new Set(directories)];
}

export function createDirectoryLinkProvider(): vscode.TerminalLinkProvider<DirectoryLink> {
  return new DirectoryLinkProvider();
}
