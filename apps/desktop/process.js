const fs = require("node:fs"),
  path = require("node:path");
const { promisify } = require("node:util"),
  exec = promisify(require("node:child_process").execFile);
const { assert } = require("./files");
async function measure(s, root, previous) {
  assert(Number.isSafeInteger(s.pid) && s.pid > 0);
  if (process.platform === "linux") {
    const dir = "/proc/" + s.pid;
    assert(
      fs.realpathSync(dir + "/cwd") === root &&
        /^php[0-9.]*$/.test(path.basename(fs.realpathSync(dir + "/exe"))),
    );
    return require("pidusage")(s.pid);
  }
  if (process.platform !== "win32") return {};
  const ps = path.join(
    process.env.SystemRoot,
    "System32",
    "WindowsPowerShell",
    "v1.0",
    "powershell.exe",
  );
  const script =
    "$p=Get-Process -Id " +
    s.pid +
    ' -ErrorAction Stop; if($p.ProcessName -eq "php"){[pscustomobject]@{memory=$p.WorkingSet64;seconds=$p.TotalProcessorTime.TotalSeconds;started=$p.StartTime.ToUniversalTime().Ticks.ToString()}|ConvertTo-Json -Compress}';
  const { stdout } = await exec(
    ps,
    ["-NoLogo", "-NonInteractive", "-NoProfile", "-Command", script],
    { windowsHide: true, timeout: 3500 },
  );
  const sample = JSON.parse(stdout);
  sample.time = Date.now();
  if (sample.started === previous?.started && sample.time > previous.time)
    sample.cpu =
      (100000 * (sample.seconds - previous.seconds)) /
      (sample.time - previous.time);
  return sample;
}
module.exports = measure;
