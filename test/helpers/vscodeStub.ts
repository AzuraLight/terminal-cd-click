import Module = require('module');

// 단위 테스트에는 VS Code가 없으므로 확장이 쓰는 API만 대신한다.
export const vscodeStub = {
  workspaceFolder: undefined as string | undefined,
  showNotification: false,
  messages: [] as string[],
  reset(): void {
    this.workspaceFolder = undefined;
    this.showNotification = false;
    this.messages = [];
  },
};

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
    // 활성 터미널을 쓰면 안 되므로, 쓰는 순간 실패하게 한다.
    get activeTerminal() {
      throw new Error('activeTerminal을 사용함');
    },
    showInformationMessage: (message: string) => {
      vscodeStub.messages.push(message);
    },
  },
  l10n: {
    t: ({message, args}: {message: string; args: string[]}) =>
      message.replace(/\{(\d+)\}/g, (_, index) => args[Number(index)]),
  },
};

type Load = (request: string, ...rest: unknown[]) => unknown;
const loader = Module as unknown as {_load: Load};
const originalLoad = loader._load;
loader._load = function(request, ...rest) {
  return request === 'vscode' ? api : originalLoad.call(loader, request, ...rest);
};
