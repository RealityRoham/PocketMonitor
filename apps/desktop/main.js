const {
  app,
  ipcMain,
  dialog,
  BrowserWindow,
  Notification,
  Tray,
  Menu,
  shell,
  session,
} = require("electron");
const path = require("node:path"),
  fs = require("node:fs"),
  crypto = require("node:crypto"),
  { pathToFileURL } = require("node:url");
const { Controller, nextRelease } = require("./controller"),
  { assert, atomic, safe } = require("./files");
const profiles = new Map(),
  index = path.join(__dirname, "index.html"),
  icon = path.join(__dirname, "assets/logo.png");
const repo = "RealityRoham/PocketMonitor";
let mini;
let win,
  home,
  store,
  tray,
  update = "…",
  channel = "stable";
const save = () =>
  atomic(
    store,
    JSON.stringify({
      channel,
      profiles: [...profiles.values()].map((c) => c.p),
    }),
  );
function add(p) {
  const c = new Controller(p, home, (title, body) =>
    new Notification({ title, body, icon }).show(),
  );
  profiles.set(p.id, c);
  c.tick();
}
async function check() {
  try {
    const res = await fetch(
      "https://api.github.com/repos/" + repo + "/releases",
      { signal: AbortSignal.timeout(7000), redirect: "error" },
    );
    if (!res.ok) throw Error();
    update = nextRelease(await res.json(), channel) || "—";
  } catch {
    update = "Unavailable / در دسترس نیست";
  }
}
async function confirm(title, detail) {
  return (
    (
      await dialog.showMessageBox(win, {
        type: "warning",
        message: title,
        detail,
        buttons: ["Cancel / لغو", "Confirm / تأیید"],
        defaultId: 0,
        cancelId: 0,
      })
    ).response === 1
  );
}
async function route(op, id, a) {
  assert(typeof op === "string" && JSON.stringify(a).length < 5000000);
  if (op === "add") {
    const d = await dialog.showOpenDialog(win, {
      properties: ["openDirectory"],
    });
    if (d.canceled) return;
    const root = fs.realpathSync(d.filePaths[0]);
    assert(
      ![...profiles.values()].some((c) => c.root === root) &&
        root !== path.parse(root).root &&
        home !== root &&
        !home.startsWith(root + path.sep) &&
        !root.startsWith(home + path.sep),
    );
    assert(
      ["server.properties", "pocketmine.yml", "PocketMine-MP.phar"].some((f) =>
        fs.existsSync(safe(root, f)),
      ),
      "Choose server root / ریشه سرور را انتخاب کنید",
    );
    const admin = !!a.admin && !a.remote;
    const script =
      a.script ||
      ["start.cmd", "start.bat", "start.sh"].find((f) =>
        fs.existsSync(safe(root, f)),
      ) ||
      "";
    if (script)
      assert(
        fs.existsSync(safe(root, script)),
        "Script missing / فایل اجرا پیدا نشد",
      );
    if (
      !(await confirm(
        admin
          ? "Allow full local control and file writes? / دسترسی کامل محلی؟"
          : "Read files and write Agent challenges? / خواندن فایل‌ها و نوشتن درخواست اتصال؟",
        root + "\n" + script,
      ))
    )
      return;
    const p = {
      id: crypto.randomUUID(),
      root,
      name: String(a.name || path.basename(root)).slice(0, 60),
      admin,
      remote: !!a.remote,
      script,
    };
    add(p);
    save();
    return p.id;
  }
  if (op === "updates") {
    assert(["stable", "alpha", "beta", "rc", "nightly"].includes(a.channel));
    channel = a.channel;
    save();
    await check();
    return update;
  }
  if (op === "release") {
    assert(/^v?\d+\.\d+\.\d+[\w.-]*$/.test(update));
    await shell.openExternal("https://github.com/" + repo + "/releases");
    return;
  }
  if (op === "state") {
    const list = [...profiles.values()].map((c) => ({
      id: c.p.id,
      name: c.p.name,
      status: c.status,
      tps: c.state?.tps,
      online: c.state?.online,
    }));
    const c = profiles.get(id) ?? profiles.values().next().value;
    return { list, current: c?.snapshot(), update, channel };
  }
  const c = profiles.get(id);
  assert(c);
  if (op === "chat") return require("./assistant").chat(a, confirm);
  if (op === "attach") {
    const d = await dialog.showOpenDialog(win, { properties: ["openFile"] });
    if (!d.canceled) return require("./assistant").attachment(d.filePaths[0]);
    return "";
  }
  if (op === "mini") {
    if (mini && !mini.isDestroyed()) {
      mini.close();
      return;
    }
    const view = (mini = new BrowserWindow({
      width: 364,
      height: 150,
      alwaysOnTop: true,
      autoHideMenuBar: true,
      resizable: false,
      backgroundColor: "#09111a",
      webPreferences: { sandbox: true, contextIsolation: true },
    }));
    await view.loadFile(path.join(__dirname, "mini.html"));
    const draw = () => {
      if (view.isDestroyed()) return;
      const s = c.state;
      const line =
        c.p.name +
        " · " +
        (s
          ? s.tps +
            " TPS · " +
            (c.proc?.cpu?.toFixed(1) ?? "—") +
            "% CPU · " +
            Math.round(s.php / 1048576) +
            " MiB PHP"
          : "Offline");
      view.webContents
        .executeJavaScript(
          "document.querySelector('p').textContent=" + JSON.stringify(line),
        )
        .catch(() => {});
    };
    draw();
    const timer = setInterval(draw, 2000);
    view.once("closed", () => clearInterval(timer));
    return;
  }
  if (op === "fields") return require("./studio").fields(a);
  if (op === "lint") return require("./studio").lint(a.text);
  if (["zipDir", "project", "packs", "docker", "manage"].includes(op)) {
    assert(c.p.admin && !c.p.remote && !c.worker, "Local admin required");
    if (op === "zipDir") {
      if (a.clear) delete c.p.zip;
      else {
        const d = await dialog.showOpenDialog(win, {
          properties: ["openDirectory", "createDirectory"],
        });
        if (d.canceled) return;
        const dest = fs.realpathSync(d.filePaths[0]);
        for (const root of [
          home,
          ...Array.from(profiles.values(), (x) => x.root),
        ])
          assert(
            dest !== root && !dest.startsWith(root + path.sep),
            "Select an external directory",
          );
        c.p.zip = dest;
      }
      save();
      return;
    }
    if (op === "manage") {
      assert(
        a.world &&
          JSON.stringify(a.world).length <= 500 &&
          (await confirm(c.p.name, JSON.stringify(a.world))),
      );
      return c.run(op, a);
    }
    if (op === "project") {
      assert(
        await confirm(
          a.create ? "Create under plugins" : "Build PHAR",
          c.root + "\n" + a.name,
        ),
      );
      const result = require("./studio").project(c.root, a.name, a.create);
      if (a.create) return result;
      const d = await dialog.showSaveDialog(win, {
        defaultPath: a.name + ".phar",
      });
      if (!d.canceled) {
        fs.writeFileSync(d.filePath, result, { flag: "wx" });
        return d.filePath;
      }
      return "";
    }
    const services = require("./services");
    if (op === "docker") {
      if (a.op) assert(await confirm("Docker · " + a.op, a.id));
      return services.docker(a.op, a.id);
    }
    if (a.file)
      assert(await confirm("Toggle resource pack", c.root + "\n" + a.file));
    return services.packs(c.root, a.file);
  }
  if (op === "history") return c.history(a.hours, a.metric, a.offset);
  if (op === "remove") {
    assert(!c.child && !c.worker);
    if (!(await confirm("Remove profile? / حذف پروفایل؟", c.root))) return;
    c.close();
    profiles.delete(id);
    save();
    return;
  }
  if (
    [
      "install",
      "delete",
      "recover",
      "permission",
      "start",
      "stop",
      "restart",
      "restore",
      "backup",
      "load",
      "unload",
      "bench",
      "command",
      "move",
      "save",
    ].includes(op)
  ) {
    const msg =
      {
        recover:
          op === "recover"
            ? (await c.run("trash")).find((e) => e.file === a.id)?.name
            : "",
        start: c.p.script,
        backup: "Confirm server is offline / توقف سرور را تأیید کنید",
        restore:
          "Offline only. Overwrites matching paths / جایگزینی فایل‌های هم‌نام",
        command: a.line,
      }[op] ||
      a.name ||
      a.world ||
      "";
    assert(
      await confirm(
        c.p.name + " · " + op,
        c.root +
          "\n" +
          msg +
          " " +
          (a.to || a.id || "") +
          " " +
          (a.selection || ""),
      ),
      "Cancelled / لغو شد",
    );
  }
  try {
    const result = await c.run(op, a);
    if (op === "settings") save();
    c.audit(op, true);
    return result;
  } catch (e) {
    c.audit(op, false);
    throw e;
  }
}
if (process.platform === "win32" && !app.requestSingleInstanceLock())
  app.quit();
else
  app.whenReady().then(() => {
    home = app.getPath("userData");
    store = path.join(home, "profiles.json");
    if (fs.existsSync(store)) {
      const conf = JSON.parse(fs.readFileSync(store));
      channel = conf.channel;
      for (const p of conf.profiles) add(p);
    }
    win = new BrowserWindow({
      show: !app.commandLine.hasSwitch("headless"),
      width: 1420,
      height: 910,
      minWidth: 940,
      minHeight: 660,
      icon,
      backgroundColor: "#09111a",
      autoHideMenuBar: true,
      webPreferences: {
        offscreen: app.commandLine.hasSwitch("headless"),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        preload: path.join(__dirname, "preload.js"),
      },
    });
    session.defaultSession.setPermissionRequestHandler((w, p, cb) => cb(false));
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.webContents.on("will-navigate", (e) => e.preventDefault());
    ipcMain.handle("pm", async (e, op, id, a = {}) => {
      try {
        assert(
          e.sender === win.webContents &&
            e.senderFrame === win.webContents.mainFrame &&
            e.senderFrame.url === pathToFileURL(index).href,
        );
        return { value: await route(op, id, a) };
      } catch (err) {
        return { error: err.message };
      }
    });
    win.on("close", (e) => {
      if ([...profiles.values()].some((c) => c.child || c.worker)) {
        e.preventDefault();
        dialog.showErrorBox(
          "PocketMonitor",
          "Stop managed servers and wait for backups. / ابتدا سرور و پشتیبان‌گیری را متوقف کنید.",
        );
      }
    });
    win.on("closed", () => app.quit());
    app.on("second-instance", () => {
      win.show();
      win.focus();
    });
    win.loadFile(index);
    if (process.platform === "win32") {
      tray = new Tray(icon);
      tray.on("click", () => win.show());
      tray.setContextMenu(
        Menu.buildFromTemplate([
          { label: "PocketMonitor", click: () => win.show() },
          { role: "quit" },
        ]),
      );
      setInterval(
        () =>
          tray.setToolTip(
            "PocketMonitor · " +
              [...profiles.values()].filter((c) => c.state).length +
              " online",
          ),
        3000,
      );
    }
    check();
    setInterval(check, 6 * 3600000);
  });
