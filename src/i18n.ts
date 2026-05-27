import * as vscode from 'vscode';

export function localizedTooltip(dirPath: string): string {
  return vscode.l10n.t({message: 'cd {0}', args: [dirPath], comment: ['tooltip.cd']});
}

export function localizedNotification(dirPath: string): string {
  return vscode.l10n.t({message: 'cd → {0}', args: [dirPath], comment: ['cd.executed']});
}
