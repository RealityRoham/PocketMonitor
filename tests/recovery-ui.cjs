const { app, dialog } = require("electron");
const path = require("node:path"),
  os = require("node:os"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const temp = fs.realpathSync(
  fs.mkdtempSync(path.join(os.tmpdir(), "pocket-ui-check-")),
);
const userData = path.join(temp, "ui"),
  root = path.join(temp, "test server");
fs.mkdirSync(userData);
fs.mkdirSync(root);
fs.writeFileSync(path.join(root, "server.properties"), "motd=Recovery lab");
fs.writeFileSync(path.join(root, "readme.txt"), "سلام");
app.setPath("userData", userData);
fs.writeFileSync(
  path.join(userData, "profiles.json"),
  JSON.stringify({
    channel: "stable",
    profiles: [
      { id: "lab", name: "Recovery lab", root, admin: true, script: "" },
    ],
  }),
);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let status = 1;
app.on("browser-window-created", (event, win) => {
  win.webContents.on("did-finish-load", async () => {
    win.setSize(1500, 1000);
    const run = (x) => win.webContents.executeJavaScript(x);
    const shot = async (name) => {
      if (!process.env.PM_CAPTURE) return;
      fs.mkdirSync(process.env.PM_CAPTURE, { recursive: true });
      fs.writeFileSync(
        path.join(process.env.PM_CAPTURE, name + ".png"),
        (await win.webContents.capturePage()).toPNG(),
      );
    };
    try {
      dialog.showMessageBox = async () => ({ response: 1 });
      await wait(1000);
      await run("act('page','3')");
      await run("act('open','readme.txt')");
      await run("act('delete')");
      assert(!fs.existsSync(path.join(root, "readme.txt")));
      await run("act('trash')");
      assert(await run("!!document.querySelector('[data-a=recover]')"));
      await shot("deleted");
      await run(
        "act('recover',document.querySelector('[data-a=recover]').dataset.v)",
      );
      assert.equal(
        fs.readFileSync(path.join(root, "readme.txt"), "utf8"),
        "سلام",
      );
      console.log("PASS: deleted file recovered from the editor");
      await run("act('page','8')");
      await run("act('backup')");
      await wait(300);
      const id = await run("current.backups[0]");
      assert.match(id, /^\d+\.json$/);
      fs.writeFileSync(path.join(root, "server.properties"), "motd=changed");
      fs.writeFileSync(path.join(root, "readme.txt"), "preserve");
      await run("act('lang')");
      await run("act('preview',current.backups[0])");
      await run(
        "document.querySelector('#selection').value='server.properties'",
      );
      await wait(400);
      await shot("selective");
      await run("act('restore',current.backups[0])");
      assert.equal(
        fs.readFileSync(path.join(root, "readme.txt"), "utf8"),
        "preserve",
      );
      assert.equal(
        fs.readFileSync(path.join(root, "server.properties"), "utf8"),
        "motd=Recovery lab",
      );
      assert.equal(await run("current.backups.length"), 2);
      console.log(
        "PASS: Persian UI selected one file and preserved its sibling",
      );
      status = 0;
    } catch (e) {
      console.error(e);
    } finally {
      app.exit(status);
    }
  });
});
require("../apps/desktop/main.js");
