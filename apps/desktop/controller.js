const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  cp = require("node:child_process"),
  { Worker } = require("node:worker_threads");
const { DatabaseSync } = require("node:sqlite");
const { safe, assert, files, atomic, hash, stopped } = require("./files");
const { sample, agentDir } = require("./bridge");
const semver = require("semver");
const version = require("./package.json").version;
const clean = (s) =>
  s
    .replace(/\x1b\[[0-9;]*[A-Za-z]/g, "")
    .replace(
      /(?:password|token|secret|authorization|login|register)\b.*/gi,
      "[redacted]",
    )
    .replace(/gh[pousr]_\w+/g, "[redacted]");
function nextRelease(list, channel = "stable") {
  return (
    list
      .filter(
        (r) =>
          !r.draft &&
          semver.valid(r.tag_name) &&
          semver.gt(r.tag_name, version) &&
          ((!r.prerelease && !semver.prerelease(r.tag_name)) ||
            (channel !== "stable" &&
              semver.prerelease(r.tag_name)?.[0] === channel)),
      )
      .sort((a, b) => semver.rcompare(a.tag_name, b.tag_name))[0]?.tag_name ||
    null
  );
}
function host(root) {
  const cores = os
    .cpus()
    .map((c) => [
      c.times.idle,
      Object.values(c.times).reduce((a, b) => a + b, 0),
    ]);
  const per = cores.map(([idle, total], i) => {
    const prev = this.prev?.[i];
    return prev && total > prev[1]
      ? Math.round(100 * (1 - (idle - prev[0]) / (total - prev[1])))
      : null;
  });
  this.prev = cores;
  const disk = fs.statfsSync(root);
  return {
    cpu:
      per[0] == null
        ? null
        : Math.round(per.reduce((a, b) => a + b) / per.length),
    per,
    used: os.totalmem() - os.freemem(),
    total: os.totalmem(),
    free: disk.bavail * disk.bsize,
  };
}
class Controller {
  constructor(profile, home, notify = () => {}) {
    this.p = profile;
    this.notify = notify;
    this.root = profile.root;
    this.data = path.join(home, profile.id);
    fs.mkdirSync(this.data, { recursive: true });
    this.db = new DatabaseSync(path.join(this.data, "history.db"));
    this.db.exec(
      "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS samples(t INTEGER PRIMARY KEY,tps REAL,mspt REAL,online INT,php INT,cpu REAL,ram INT,host REAL,disk INT);CREATE TABLE IF NOT EXISTS events(t INT,msg TEXT);",
    );
    this.logs = [];
    this.logAt = 0;
    this.alerts = new Map();
    this.failures = 0;
    this.status = "…";
    this.state = null;
    this.process = "—";
    this.retries = 0;
  }
  log(text) {
    this.logs.push(...clean(text).split(/\r?\n/).filter(Boolean));
    this.logs = this.logs.slice(-600).map((x) => x.slice(0, 2000));
  }
  audit(op, ok) {
    const p = path.join(this.data, "audit.log");
    if (fs.existsSync(p) && fs.statSync(p).size > 2 ** 20)
      fs.renameSync(p, p + ".1");
    fs.appendFileSync(
      p,
      JSON.stringify([
        new Date(),
        this.p.id,
        this.p.admin ? "admin" : "observer",
        op,
        ok,
      ]) + "\n",
    );
  }
  alert(key, on) {
    let a = this.alerts.get(key);
    if (on) {
      if (!a) {
        this.alerts.set(key, { at: Date.now() });
        return;
      }
      if (a.sent || Date.now() - a.at < 4000) return;
      a.sent = true;
    } else {
      this.alerts.delete(key);
      if (!a?.sent) return;
    }
    const msg = (on ? "! " : "✓ ") + key;
    this.db.prepare("INSERT INTO events VALUES(?,?)").run(Date.now(), msg);
    if (this.p.notify) this.notify(this.p.name, msg);
  }
  installed() {
    return fs.existsSync(
      safe(this.root, "plugins/PocketMonitorAgent.phar", true),
    );
  }
  async tick() {
    if (this.busy || this.closed) return;
    this.busy = true;
    let s = null,
      proc = {};
    try {
      if (
        !fs.existsSync(safe(this.root, agentDir(this.root) + "pair.key", true))
      )
        throw Error(
          this.installed()
            ? "Restart required / راه‌اندازی لازم است"
            : "Agent missing / پلاگین نصب نیست",
        );
      const a = this.action;
      this.action = null;
      s = await sample(this.root, this.state?.instance, a?.cmd, a?.world);
      if (this.state?.instance === s.instance) assert(s.seq > this.state.seq);
      if (!this.p.remote)
        try {
          proc = await require("./process")(s, this.root, this.proc);
        } catch {}
      this.status = "Online";
      this.failures = 0;
    } catch (e) {
      this.status = e.message;
      this.failures++;
      s = null;
    }
    try {
      if (this.closed) return;
      if (!this.child) {
        const file = safe(this.root, "server.log");
        const st = fs.statSync(file, { throwIfNoEntry: false });
        if (st?.isFile() && this.logAt !== st.mtimeMs) {
          const fd = fs.openSync(file, "r");
          try {
            const b = Buffer.alloc(Math.min(st.size, 64000));
            fs.readSync(fd, b, 0, b.length, st.size - b.length);
            this.logs = [];
            this.log(b.toString());
            this.logAt = st.mtimeMs;
          } finally {
            fs.closeSync(fd);
          }
        }
      }
      if (
        s &&
        s.instance === this.state?.instance &&
        s.time > this.state.time
      ) {
        for (const k of ["rx", "tx"])
          s[k + "Rate"] = Math.max(
            0,
            (s[k] - this.state[k]) / (s.time - this.state.time),
          );
      }
      if (!s || this.state?.instance !== s.instance) this.trend = [];
      if (s) {
        (this.trend ??= []).push([Date.now(), s.rxRate, s.txRate, proc.memory]);
        if (this.trend.length > 150) this.trend.shift();
      }
      this.state = s;
      this.proc = proc;
      this.host = this.p.remote ? {} : host.call(this, this.root);
      const now = Date.now();
      this.db
        .prepare("INSERT OR REPLACE INTO samples VALUES(?,?,?,?,?,?,?,?,?)")
        .run(
          now,
          s?.tps ?? null,
          s?.mspt ?? null,
          s?.online ?? null,
          s?.php ?? null,
          proc.cpu ?? null,
          proc.memory ?? null,
          this.host.cpu ?? null,
          this.host.free ?? null,
        );
      if (!this.cleanup || now > this.cleanup) {
        for (const table of ["samples", "events"])
          this.db
            .prepare("DELETE FROM " + table + " WHERE t<?")
            .run(now - 86400000 * (this.p.days || 7));
        this.cleanup = now + 3600000;
      }
      this.alert("Agent", !s);
      this.alert("TPS", s && s.avg < (this.p.tps ?? 18));
      this.alert("MSPT", s && s.mspt > 45);
      this.alert("CPU", this.host.cpu > 90);
      this.alert("RAM", this.host.used / this.host.total > 0.9);
      this.alert("Disk", this.host.free < 1073741824);
      this.alert("Crash", this.process === "Crashed");
    } catch (e) {
      this.status = e.message;
    } finally {
      this.busy = false;
      if (!this.closed)
        this.timer = setTimeout(
          () => this.tick(),
          Math.min(12000, 1500 * 2 ** Math.min(3, this.failures)),
        );
    }
  }
  history(hours = 1, metric = "tps", offset = 0) {
    assert(
      ["tps", "mspt", "online", "php", "cpu", "ram", "host", "disk"].includes(
        metric,
      ) &&
        hours > 0 &&
        hours <= 720 &&
        offset >= 0 &&
        offset <= 720,
    );
    const end = Date.now() - offset * 3600000,
      start = end - hours * 3600000;
    const rows = this.db
      .prepare(
        "SELECT min(t) t, CASE WHEN count(" +
          metric +
          ")=count(*) THEN avg(" +
          metric +
          ") ELSE null END y FROM samples WHERE t BETWEEN ? AND ? GROUP BY t / ? ORDER BY t",
      )
      .all(start, end, Math.max(1000, Math.floor((hours * 3600000) / 600)));
    const stats = this.db
      .prepare(
        "SELECT min(" +
          metric +
          ") lo,max(" +
          metric +
          ") hi,avg(" +
          metric +
          ") mean,count(" +
          metric +
          ") n FROM samples WHERE t BETWEEN ? AND ?",
      )
      .get(start, end);
    if (stats.n >= 100)
      for (const p of [95, 99])
        stats["p" + p] = this.db
          .prepare(
            "SELECT " +
              metric +
              " x FROM samples WHERE t BETWEEN ? AND ? AND " +
              metric +
              " IS NOT NULL ORDER BY 1 LIMIT 1 OFFSET ?",
          )
          .get(start, end, Math.ceil((stats.n * p) / 100) - 1).x;
    return { rows, stats };
  }
  snapshot() {
    const b = path.join(this.data, "backups");
    return {
      p: this.p,
      trend: this.trend,
      s: this.state,
      host: this.host || {},
      proc: this.proc || {},
      status: this.status,
      process: this.process,
      logs: this.logs.slice(-250),
      pid: this.child?.pid,
      events: this.db
        .prepare("SELECT * FROM events ORDER BY t DESC LIMIT 100")
        .all(),
      backups: fs.existsSync(b)
        ? fs
            .readdirSync(b)
            .filter((x) => /^\d+\.json$/.test(x))
            .sort()
            .reverse()
        : [],
      busy: !!this.worker,
      pending: fs.existsSync(path.join(this.data, "restore-pending.json"))
        ? JSON.parse(
            fs.readFileSync(path.join(this.data, "restore-pending.json")),
          )
        : null,
    };
  }
  start() {
    assert(
      this.p.admin &&
        !this.p.remote &&
        !this.child &&
        !this.state &&
        !this.worker,
    );
    stopped(this.root);
    const script = this.p.script;
    const win = process.platform === "win32";
    assert(
      win
        ? /^[\p{L}\p{N} _.-]+\.(bat|cmd)$/iu.test(script)
        : /^[\w .-]+\.sh$/.test(script),
    );
    assert(fs.statSync(safe(this.root, script)).isFile());
    clearTimeout(this.restartTimer);
    this.stopWanted = false;
    this.process = "Starting";
    const child = (this.child = cp.spawn(
      win
        ? path.join(process.env.SystemRoot, "System32", "cmd.exe")
        : "/bin/sh",
      win
        ? ["/d", "/q", "/s", "/c", '"call ".\\' + script + '""']
        : ["./" + script],
      { cwd: this.root, windowsHide: true, windowsVerbatimArguments: win },
    ));
    child.stdin.on("error", (e) => this.log(e.message));
    for (const pipe of [child.stdout, child.stderr])
      pipe.on("data", (d) => this.log(d.toString()));
    child.on("spawn", () => (this.process = "Running"));
    child.on("error", (e) => this.log(e.message));
    child.once("close", (code) => {
      this.child = null;
      this.process = this.stopWanted || code === 0 ? "Stopped" : "Crashed";
      if (
        this.restart ||
        (!this.stopWanted && code !== 0 && this.p.auto && this.retries++ < 3)
      ) {
        this.restart = false;
        this.restartTimer = setTimeout(
          () => {
            if (!this.closed && !this.child && !this.state)
              try {
                this.start();
              } catch (e) {
                this.log(e.message);
              }
          },
          5000 * 2 ** this.retries,
        );
      }
    });
  }
  command(line) {
    assert(
      this.p.admin &&
        this.child &&
        typeof line === "string" &&
        line.length &&
        line.length < 512 &&
        !/[\x00-\x1f]/.test(line),
      "No writable console / کنسول در دسترس نیست",
    );
    if (/^\/?stop\s*$/i.test(line)) {
      this.stopWanted = true;
      this.process = "Stopping";
    }
    this.child.stdin.write(line + "\n");
  }
  async run(op, args = {}) {
    const allowed = [
      "list",
      "open",
      "save",
      "copy",
      "move",
      "delete",
      "recover",
      "trash",
      "mkdir",
      "new",
      "versions",
      "revision",
      "start",
      "stop",
      "restart",
      "command",
      "backup",
      "preview",
      "restore",
      "profile",
      "manage",
      "finish",
      "bench",
      "abort",
      "load",
      "unload",
      "install",
      "git",
      "settings",
      "permission",
    ];
    assert(allowed.includes(op));
    if (op === "settings") {
      assert(
        Number.isInteger(args.days) &&
          args.days >= 1 &&
          args.days <= 30 &&
          args.tps >= 1 &&
          args.tps <= 20,
      );
      Object.assign(this.p, {
        tps: +args.tps,
        days: args.days,
        notify: !!args.notify,
        auto: this.p.admin && !!args.auto,
      });
      return;
    }
    assert(
      (this.p.admin && !this.p.remote) ||
        ["list", "open", "versions", "revision"].includes(op),
    );
    assert(!this.worker, "Backup busy / پشتیبان‌گیری در جریان است");
    if (["backup", "preview", "restore"].includes(op)) {
      if (op !== "preview") {
        assert(!this.child && !this.state, "Stop server / سرور را متوقف کنید");
        stopped(this.root);
      }
      return new Promise((resolve, reject) => {
        const w = (this.worker = new Worker(path.join(__dirname, "worker.js"), {
          workerData: {
            root: this.root,
            zip: this.p.zip,
            data: this.data,
            id: args.id,
            scope: args.scope,
            level: args.level,
            selection: args.selection,
            op,
          },
        }));
        let answer, problem;
        w.once("message", (value) => {
          answer = value;
        });
        w.once("error", (error) => {
          problem = error;
        });
        w.once("exit", (code) => {
          this.worker = null;
          if (problem || code || answer === undefined)
            reject(
              problem ||
                Error("Backup worker interrupted / عملیات پشتیبان متوقف شد"),
            );
          else resolve(answer);
        });
      });
    }
    if (op === "start") {
      stopped(this.root);
      if (
        fs.existsSync(safe(this.root, agentDir(this.root) + "pair.key", true))
      ) {
        let active = false;
        try {
          await sample(this.root);
          active = true;
        } catch {}
        assert(!active, "Already online / سرور روشن است");
      }
      this.retries = 0;
      return this.start();
    }
    if (op === "command") return this.command(args.line);
    if (op === "stop" || op === "restart") {
      this.restart = op === "restart";
      return this.command("stop");
    }
    if (op === "install") {
      stopped(this.root);
      assert(!this.child && !this.state);
      if (!fs.existsSync(safe(this.root, "plugins")))
        fs.mkdirSync(safe(this.root, "plugins"));
      const p = safe(this.root, "plugins/PocketMonitorAgent.phar", true);
      const source = path.join(__dirname, "PocketMonitorAgent.phar");
      fs.copyFileSync(source, p, fs.constants.COPYFILE_EXCL);
      assert(hash(fs.readFileSync(p)) === hash(fs.readFileSync(source)));
      return;
    }
    if (op === "permission") {
      assert(["allow-control", "test-only"].includes(args.name));
      const p = safe(this.root, agentDir(this.root) + args.name, true);
      if (fs.existsSync(p)) fs.unlinkSync(p);
      else fs.writeFileSync(p, "", { flag: "wx" });
      return fs.existsSync(p);
    }
    if (
      [
        "profile",
        "finish",
        "bench",
        "abort",
        "load",
        "unload",
        "manage",
      ].includes(op)
    ) {
      assert(
        this.state?.control && !this.action,
        "Enable control / کنترل را فعال کنید",
      );
      this.action = { cmd: op, world: args.world };
      return;
    }
    if (op === "git") {
      assert(
        fs.existsSync(safe(this.root, ".git", true)),
        "No Git repository / مخزن گیت پیدا نشد",
      );
      assert(["status", "diff", "branch"].includes(args.name));
      return new Promise((res, rej) =>
        cp.execFile(
          "git",
          [
            "--no-pager",
            "-c",
            "core.fsmonitor=false",
            args.name,
            ...(args.name === "diff" ? ["--no-ext-diff", "--no-textconv"] : []),
          ],
          { cwd: this.root, timeout: 5000, windowsHide: true },
          (e, out) => (e ? rej(e) : res(out)),
        ),
      );
    }
    return files(this.root, this.data, op, args);
  }
  close() {
    this.closed = true;
    clearTimeout(this.timer);
    clearTimeout(this.restartTimer);
    this.db.close();
  }
}
module.exports = { Controller, nextRelease, clean };
