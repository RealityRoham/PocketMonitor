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
      {
        id: "lab",
        name: "Juniper Valley",
        root: process.env.PM_LAB,
        admin: true,
        script: "",
      },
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
      await wait(3500);
      console.log(
        await run(
          "JSON.stringify([s?.control,s?.atlas?.tiles.length,names().length,current.status])",
        ),
      );
      assert(await run("s.control && s.atlas.tiles.length>0"));
      for (const i of [0, 11, 12, 14, 15, 5, 13]) {
        await run("act('page','" + i + "')");
        await wait(400);
        await shot("screen" + i);
        console.log(
          "PASS page",
          i,
          await run('document.querySelector("article").innerText.length'),
        );
      }
      await run("act('lang')");
      await wait(500);
      await shot("faAtlas");
      if (await run("!!s.atlas.preview")) {
        await run("act('xpreview')");
        await wait(400);
        assert(await run("selectedMap().tiles.length===256"));
        await shot("seed");
        console.log("PASS seed preview");
      }
      status = 0;
    } catch (e) {
      console.error(e);
    } finally {
      app.exit(status);
    }
  });
});
require("../apps/desktop/main.js");
