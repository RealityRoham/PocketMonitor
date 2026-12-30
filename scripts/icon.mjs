import fs from "node:fs";
import * as pe from "pe-library";
import { Resource, Data } from "resedit";
const target = "build/portable/";
const exe = pe.NtExecutable.from(fs.readFileSync(target + "electron.exe"), {
  ignoreCert: true,
});
const res = pe.NtExecutableResource.from(exe);
const icons = Data.IconFile.from(
  fs.readFileSync("apps/desktop/assets/logo.ico"),
).icons.map((x) => x.data);
for (const group of Resource.IconGroupEntry.fromEntries(res.entries))
  Resource.IconGroupEntry.replaceIconsForResource(
    res.entries,
    group.id,
    group.lang,
    icons,
  );
for (const v of Resource.VersionInfo.fromEntries(res.entries)) {
  v.setFileVersion(0, 1, 0, 2, 1033);
  v.setProductVersion(0, 1, 0, 2, 1033);
  v.setStringValues(
    { lang: 1033, codepage: 1200 },
    {
      FileDescription: "PocketMonitor",
      ProductName: "PocketMonitor",
      OriginalFilename: "PocketMonitor.exe",
      CompanyName: "PocketMonitor Contributors",
      InternalName: "PocketMonitor",
      ProductVersion: "0.1.0-alpha.2",
    },
  );
  v.outputToResourceEntries(res.entries);
}
res.outputResource(exe);
fs.writeFileSync(target + "PocketMonitor.exe", Buffer.from(exe.generate()));
fs.unlinkSync(target + "electron.exe");
