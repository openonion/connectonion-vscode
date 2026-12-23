# ConnectOnion CLI

Run `co` commands from VS Code, Cursor or Windsurf. The CLI is still the main interface. The extension reads commands and help from your installed CLI and runs it in the integrated terminal. It uses your existing `co auth` setup and stores no credentials.

[ConnectOnion documentation](https://docs.connectonion.com) · [CLI source](https://github.com/openonion/connectonion)

## Install and use

1. Install the CLI with `pip install connectonion` and check `co --version` in a terminal.
2. In the Command Palette, choose **Extensions: Install from VSIX…** and select the packaged file. Open a trusted workspace.
3. Click the **co** version in the status bar or choose **ConnectOnion: Run command**. Search for a command, read its help in the Output panel, then enter any extra arguments. For example, select `co skills link` and enter `--only co-discord`.
4. Review the command and working directory. **Run** starts the process, **Copy command** copies it without running it, and **Cancel** stops there. Check the CLI help before confirming actions that write, send or deploy.

Arguments are literal. Use single or double quotes for spaces. Pipes, redirects and environment variables are not expanded. Copied commands use POSIX shell quoting on macOS/Linux and PowerShell quoting on Windows. Avoid entering secrets in the picker or copying them to the clipboard.

If the status bar says **co not installed**, choose **Copy install command** or **Open docs**. Click the status again after installing. Detection checks PATH, `~/.local/bin`, `~/.cargo/bin` and common Homebrew paths. If a GUI launch misses your Python environment, launch the editor from a shell where `co --version` works.

## Commands

| Command Palette | CLI behavior |
| --- | --- |
| ConnectOnion: Run command | Reads `co commands`, shows `co <command> --help`, then runs the selected command with your arguments. |
| ConnectOnion: Doctor | Runs `co doctor`. |
| ConnectOnion: Link skills | Runs `co skills link` from the workspace. The CLI can create links in `~/.claude/skills` and `~/.codex/skills`. |
| ConnectOnion: Init | Runs `co init`. Review the CLI prompts for identity and setup choices. |
| ConnectOnion: Open terminal | Opens a terminal with `co ` typed. Add a command and press Enter yourself. |

In a multi-root workspace, select the folder to use as the working directory. The CLI and extension must be installed on the machine running the extension host. No CLI or Python runtime ships in the VSIX.

## Local development

Use Node.js 22 and npm. Open this repository in VS Code and run:

```sh
npm ci
npm run typecheck
npm test
npm run build
```

Press F5 to start the Extension Development Host. Rebuild after editing TypeScript and reload the development window. Check the version indicator, browse help, and try **Doctor**. To test a write command safely, choose **Copy command** or **Cancel**.

## Packaging

Run `npm run package` (equivalent to `npx @vscode/vsce package --no-dependencies`). The prepublish script builds the bundle. Inspect the archive with `unzip -l connectonion-*.vsix`. CI runs on pushes and pull requests and uploads the VSIX as the **connectonion-vsix** artifact.

## Release

The **Release** workflow supports a manual package-only run from a branch. Leave **package_only** checked to build and upload the artifact without contacting either store.

For publication, maintainers need access to the `openonion` publisher and Open VSX namespace. Add these repository secrets under **Settings → Secrets and variables → Actions**:

| Secret | How to obtain it |
| --- | --- |
| `VSCE_PAT` | In Azure DevOps under User settings → Personal access tokens, create a token for all accessible organizations with Marketplace **Manage** scope. See the [Marketplace publishing guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) for token support and retirement dates. |
| `OVSX_PAT` | Sign in to Open VSX, link an Eclipse account and sign the [publisher agreement](https://github.com/eclipse/openvsx/wiki/Publishing-Extensions). Generate a token in [Access Tokens](https://open-vsx.org/user-settings/tokens). |

Update the version in package.json and package-lock.json, update CHANGELOG.md and verify the package-only artifact. Pushing a tag matching `v<package.json version>` triggers publication. A manual publish also requires a matching tag and **package_only** unchecked. The workflow rejects mismatched tags and uploads the same VSIX to both stores. A missing secret skips that store with a warning.

## License

[MIT](LICENSE). The icon comes from the [ConnectOnion project](https://github.com/openonion/connectonion/blob/main/assets/connectonion-logo.png).
