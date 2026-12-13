/** The desktop app: starts the local server on this computer only, and shows it in a window. */
const { app, BrowserWindow, Menu, utilityProcess, shell, dialog, clipboard } = require("electron");
const { randomBytes } = require("node:crypto");
const { existsSync, readFileSync, writeFileSync, createWriteStream } = require("node:fs");
const { join } = require("node:path");

const PORT = Number(process.env.DONEONCE_PORT ?? 47821);
const URL_BASE = `http://127.0.0.1:${PORT}`;
const serverDir = app.isPackaged ? join(process.resourcesPath, "server") : join(__dirname, "..", "build", "server");

let server;
let win;

/** Lets your own scripts and MCP clients talk to the app. Made once, kept private. */
function token() {
  const file = join(app.getPath("userData"), "token.txt");
  if (!existsSync(file)) writeFileSync(file, randomBytes(24).toString("hex"), { mode: 0o600 });
  return readFileSync(file, "utf8").trim();
}

function startServer() {
  const log = createWriteStream(join(app.getPath("userData"), "server.log"));
  server = utilityProcess.fork(join(serverDir, "server.js"), [], {
    cwd: serverDir,
    stdio: "pipe",
    env: {
      ...process.env,
      NODE_ENV: "production",
      HOSTNAME: "127.0.0.1",
      PORT: String(PORT),
      DONEONCE_DATA: join(app.getPath("userData"), "data"),
      DONEONCE_TOKEN: token(),
      NEXT_TELEMETRY_DISABLED: "1",
    },
  });
  server.stdout.pipe(log);
  server.stderr.pipe(log);
  server.on("exit", (code) => {
    if (app.isQuitting) return;
    dialog.showErrorBox("DoneOnce stopped", `The local server closed (code ${code}). Is DoneOnce already running? Details are in server.log in ${app.getPath("userData")}.`);
    app.quit();
  });
}

async function waitForServer() {
  for (let i = 0; i < 150; i++) {
    try {
      if ((await fetch(`${URL_BASE}/api/health`)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("The local server did not start.");
}

const isOurs = (url) => url === URL_BASE || url.startsWith(`${URL_BASE}/`);

function lockDown(contents) {
  // Only our own pages open inside the app; other links go to your normal browser.
  contents.setWindowOpenHandler(({ url }) => {
    if (isOurs(url)) return { action: "allow", overrideBrowserWindowOptions: { autoHideMenuBar: true } };
    if (/^https?:/.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
  contents.on("will-navigate", (event, url) => {
    if (!isOurs(url)) event.preventDefault();
  });
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("web-contents-created", (_e, contents) => lockDown(contents));
  app.on("second-instance", () => {
    win?.restore();
    win?.focus();
  });
  app.on("window-all-closed", () => app.quit());
  app.on("before-quit", () => {
    app.isQuitting = true;
    server?.kill();
  });

  app.whenReady().then(async () => {
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([
        ...(process.platform === "darwin" ? [{ role: "appMenu" }] : []),
        { role: "editMenu" },
        { role: "viewMenu" },
        {
          label: "Help",
          submenu: [
            { label: "Open data folder", click: () => void shell.openPath(app.getPath("userData")) },
            { label: "Copy access token (for MCP and scripts)", click: () => clipboard.writeText(token()) },
          ],
        },
      ]),
    );
    try {
      startServer();
      await waitForServer();
      win = new BrowserWindow({ width: 1280, height: 860, minWidth: 420, title: "DoneOnce", autoHideMenuBar: true });
      await win.loadURL(URL_BASE);
      if (process.env.DONEONCE_SMOKE) {
        // Used by the release build to prove the packaged app really starts.
        const title = await win.webContents.executeJavaScript("document.querySelector('h1')?.textContent");
        console.log(`SMOKE ${title}`);
        app.quit();
      }
    } catch (err) {
      dialog.showErrorBox("DoneOnce could not start", String(err?.message ?? err));
      app.quit();
    }
  });
}
