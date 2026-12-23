import * as vscode from 'vscode';
import { delimiter } from 'node:path';
import { commandLine, detectCo, parseArgs, parseCommands, readCo } from './cli';

const copy = 'Copy command';
const shortcuts = {
  doctor: ['doctor'],
  link: ['skills', 'link'],
  init: ['init'],
  terminal: [],
};
type Action = keyof typeof shortcuts | 'run';

async function install() {
  const choice = await vscode.window.showInformationMessage(
    'ConnectOnion CLI was not found. Install it with pip install connectonion, then click the status bar to retry.',
    'Copy install command', 'Open docs');
  if (choice === 'Copy install command') await vscode.env.clipboard.writeText('pip install connectonion');
  if (choice === 'Open docs') await vscode.env.openExternal(vscode.Uri.parse('https://docs.connectonion.com'));
}

async function choose(file: string, cwd: string | undefined, output: vscode.OutputChannel) {
  output.clear();
  output.appendLine('$ co commands');
  const items = parseCommands(await readCo(file, ['commands'], cwd));
  if (!items.length) throw Error('co commands returned no recognizable commands.');
  const item = await vscode.window.showQuickPick(items, {
    title: 'ConnectOnion • co commands', matchOnDescription: true,
    placeHolder: 'Choose a command to see its help'
  });
  if (!item) return;
  const args = item.label.split(' ').slice(1);
  output.appendLine('$ ' + item.label + ' --help');
  output.appendLine(await readCo(file, [...args, '--help'], cwd));
  output.show(true);
  const extra = await vscode.window.showInputBox({
    title: item.label, prompt: 'Optional arguments • Quote values containing spaces. Press Enter to review.',
    ignoreFocusOut: true,
    validateInput(value) {
      try { parseArgs(value); } catch (error) { return String(error); }
    }
  });
  if (extra !== undefined) return [...args, ...parseArgs(extra)];
}

export function activate(context: vscode.ExtensionContext) {
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left);
  const output = vscode.window.createOutputChannel('ConnectOnion CLI');
  context.subscriptions.push(status, output);
  status.command = 'connectonion.run';
  status.text = '$(sync~spin) co';
  status.show();

  async function check() {
    try {
      const cli = await detectCo();
      status.text = cli ? '$(terminal) co ' + cli.version : '$(warning) co not installed';
      status.tooltip = cli ? cli.file + ' --version • Run command' : 'Install ConnectOnion CLI or retry detection';
      return cli;
    } catch (error) {
      status.text = '$(warning) co unavailable';
      throw error;
    }
  }

  async function run(action: Action) {
    const cli = await check();
    if (!cli) return install();

    const folders = vscode.workspace.workspaceFolders;
    if (!folders?.length && action === 'link') {
      await vscode.window.showInformationMessage('Open a workspace folder to run co skills link.');
      return;
    }
    const folder = folders && folders.length > 1
      ? await vscode.window.showWorkspaceFolderPick() : folders?.[0];
    if (folders?.length && !folder) return;
    const cwd = folder?.uri.fsPath;
    const args = action === 'run' ? await choose(cli.file, cwd, output) : shortcuts[action];
    if (!args) return;

    const line = commandLine(args);
    const confirm = action === 'terminal' ? 'Open terminal' : 'Run';
    const details = [cwd, args[0] === 'skills' && args[1] === 'link'
      ? 'This can create links in your home directory.' : undefined];
    const choice = await vscode.window.showInformationMessage(line,
      { modal: true, detail: details.filter(Boolean).join('\n') }, confirm, copy);
    if (choice === copy) return vscode.env.clipboard.writeText(line);
    if (choice !== confirm) return;

    const env = { PATH: cli.dir + delimiter + (process.env.PATH ?? '') };
    if (action === 'terminal') {
      const terminal = vscode.window.createTerminal({ name: 'ConnectOnion', cwd, env });
      terminal.show();
      terminal.sendText('co ', false);
      return;
    }
    // ProcessExecution passes literal argv to the detected binary in a task terminal.
    const task = new vscode.Task({ type: 'connectonion' }, folder ?? vscode.TaskScope.Global,
      line, 'ConnectOnion', new vscode.ProcessExecution(cli.file, args, { cwd, env }));
    task.presentationOptions = { reveal: vscode.TaskRevealKind.Always, focus: true };
    await vscode.tasks.executeTask(task);
  }

  function report(error: unknown) {
    void vscode.window.showErrorMessage('ConnectOnion CLI: ' + String(error));
  }
  for (const action of ['run', ...Object.keys(shortcuts)] as Action[]) {
    context.subscriptions.push(vscode.commands.registerCommand('connectonion.' + action,
      () => run(action).catch(report)));
  }
  void check().then(cli => cli ? undefined : install()).catch(report);
}
