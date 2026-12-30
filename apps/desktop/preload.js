const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("pm", {
  call: (op, id, args) => ipcRenderer.invoke("pm", op, id, args),
});
