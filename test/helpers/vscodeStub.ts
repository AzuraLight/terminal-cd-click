import Module = require('module');

/**
 * Controls the stand-in for the vscode module. Unit tests run without VS Code, so it covers only
 * the API that the extension uses.
 */
export const vscodeStub = {
  workspaceFolder: undefined as string | undefined,
  showNotification: false,
  defaultShell: '',
  messages: [] as string[],
  executionStarted: createEvent(),
  executionEnded: createEvent(),
  supportsExecutionEvents: true,
  reset(): void {
    this.workspaceFolder = undefined;
    this.showNotification = false;
    this.defaultShell = '';
    this.messages = [];
    this.supportsExecutionEvents = true;
  },
};

interface ExecutionEvent {
  terminal: unknown;
  execution: unknown;
}

function createEvent() {
  const listeners = new Set<(event: ExecutionEvent) => void>();
  return {
    subscribe: (listener: (event: ExecutionEvent) => void) => {
      listeners.add(listener);
      return {dispose: () => listeners.delete(listener)};
    },
    fire: (event: ExecutionEvent) => listeners.forEach((listener) => listener(event)),
  };
}

const api = {
  workspace: {
    get workspaceFolders() {
      const folder = vscodeStub.workspaceFolder;
      return folder === undefined ? undefined : [{uri: {fsPath: folder}}];
    },
    getConfiguration: (section: string) => ({
      get: (key: string) =>
        section === 'terminalCdClick' && key === 'showNotification' ?
          vscodeStub.showNotification : undefined,
    }),
  },
  window: {
    registerTerminalLinkProvider: () => ({dispose: () => undefined}),
    /** Fails on access, because the extension must not depend on the active terminal. */
    get activeTerminal() {
      throw new Error('activeTerminal을 사용함');
    },
    get onDidStartTerminalShellExecution() {
      return vscodeStub.supportsExecutionEvents ?
        vscodeStub.executionStarted.subscribe : undefined;
    },
    get onDidEndTerminalShellExecution() {
      return vscodeStub.supportsExecutionEvents ?
        vscodeStub.executionEnded.subscribe : undefined;
    },
    showInformationMessage: (message: string) => {
      vscodeStub.messages.push(message);
    },
  },
  env: {
    get shell() {
      return vscodeStub.defaultShell;
    },
  },
  l10n: {
    t: (options: string | {message: string; args: string[]}) =>
      typeof options === 'string' ? options :
        options.message.replace(/\{(\d+)\}/g, (_, index) => options.args[Number(index)]),
  },
};

type Load = (request: string, ...rest: unknown[]) => unknown;
const loader = Module as unknown as {_load: Load};
const originalLoad = loader._load;
loader._load = function(request, ...rest) {
  return request === 'vscode' ? api : originalLoad.call(loader, request, ...rest);
};
