const { parentPort, workerData: w } = require("node:worker_threads");
const { backup, restore } = require("./files");
parentPort.postMessage(
  w.op === "backup"
    ? backup(w.root, w.data, w.scope, w.level)
    : restore(w.root, w.data, w.id, w.op === "restore", w.selection),
);
