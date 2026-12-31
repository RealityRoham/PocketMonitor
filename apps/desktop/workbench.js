const chats = new Map();
function conversation() {
  if (!chats.has(id)) chats.set(id, { messages: [], draft: "" });
  return chats.get(id);
}
function aiPanel() {
  const c = conversation();
  return box(
    "<h2>AI · " +
      t("Private session", "نشست موقت") +
      "</h2><p>" +
      t(
        "Only this conversation and the text you insert go to the selected provider. Review the endpoint and remove secrets.",
        "فقط گفتگو و متن انتخابی به سرویس شما ارسال می‌شود. آدرس را بررسی و اطلاعات محرمانه را پاک کنید.",
      ) +
      "</p>" +
      row(
        '<select id="provider">' +
          options(
            [
              ["openai", "OpenAI compatible"],
              ["anthropic", "Anthropic"],
            ],
            c.provider || "openai",
          ) +
          '</select><input id="endpoint" class="fill" dir="ltr" value="' +
          esc(c.endpoint ?? "https://api.openai.com/v1/chat/completions") +
          '">',
      ) +
      row(
        '<input id="modelName" placeholder="Model" value="' +
          esc(c.model || "") +
          '"><input class="fill" id="secret" type="password" autocomplete="off" placeholder="API token">',
      ) +
      '<div class="thread">' +
      c.messages
        .map(
          (m) =>
            '<section class="bubble ' +
            m.role +
            '"><b>' +
            esc(m.role) +
            '</b><p dir="auto">' +
            esc(m.content) +
            "</p></section>",
        )
        .join("") +
      '</div><textarea id="draft" dir="auto" placeholder="' +
      t("Write a message…", "پیام بنویسید…") +
      '">' +
      esc(c.draft) +
      "</textarea>" +
      row(
        btn("xfile", t("Read file", "خواندن فایل"), "file-text") +
          btn("xclear", t("Clear session", "پاک کردن نشست")) +
          fill +
          btn(
            "xsend",
            c.busy ? "…" : t("Send", "ارسال"),
            "arrow-up-right",
            "primary",
            "",
            c.busy,
          ),
      ),
  );
}
function bindChat() {
  const c = conversation();
  $("#secret").value = c.token || "";
  for (const [selector, key] of Object.entries({
    secret: "token",
    endpoint: "endpoint",
    modelName: "model",
    draft: "draft",
  }))
    $("#" + selector).oninput = (e) => (c[key] = e.target.value);
  $("#provider").onchange = (e) => {
    c.provider = e.target.value;
    c.endpoint =
      c.provider === "anthropic"
        ? "https://api.anthropic.com/v1/messages"
        : "https://api.openai.com/v1/chat/completions";
    c.messages = [];
    c.token = "";
    render();
  };
  $(".thread").scrollTop = $(".thread").scrollHeight;
}
async function aiAction(a) {
  const c = conversation(),
    origin = id;
  if (a === "xclear") {
    chats.delete(id);
    render();
    return;
  }
  if (a === "xfile") {
    const value = await call("attach");
    if (value) {
      c.draft += "\n" + value + "\n";
      if ($("#draft")) $("#draft").value = c.draft;
    }
    return;
  }
  if (c.busy || !c.draft.trim()) return;
  c.busy = true;
  const messages = c.messages.concat({ role: "user", content: c.draft });
  const original = c.draft;
  try {
    const pending = call("chat", {
      provider: c.provider,
      model: c.model || "",
      endpoint: c.endpoint ?? $("#endpoint").value,
      token: c.token,
      messages,
    });
    render();
    const content = await pending;
    c.messages = messages.concat({ role: "assistant", content });
    if (c.draft === original) c.draft = "";
  } finally {
    c.busy = false;
    if (id === origin && page === 11) render();
  }
}
function studioView() {
  return (
    box(
      "<h2>Plugin Studio</h2><p>" +
        t(
          "Create a starter under plugins or build plugin.yml, src and resources into a new PHAR.",
          "پروژهٔ جدید در plugins ایجاد کنید یا سورس و منابع را در PHAR بسازید.",
        ) +
        "</p>" +
        row(
          '<input id="pluginName" placeholder="ExamplePlugin">' +
            btn("xcreate", t("Create", "ساخت پروژه"), "plus") +
            btn("xbuild", "Build PHAR", "blocks", "primary"),
        ),
    ) +
    box(
      "<h2>" +
        t("Resource packs", "ریسورس‌پک‌ها") +
        "</h2>" +
        btn("xpacks", t("Inspect ZIP and MCPACK", "بررسی بسته‌ها"), "search") +
        '<div id="packRows"></div>',
    )
  );
}
async function studioAction(a, v) {
  if (a === "xlint")
    return toast(await call("lint", { text: editor.getValue() }));
  if (a === "xfields") {
    const pairs = await call("fields", {
      ext: tab.name.split(".").pop(),
      text: editor.getValue(),
    });
    return modal(
      "<h2>" +
        esc(tab.name) +
        "</h2>" +
        pairs
          .map(([i, k, val]) =>
            row(
              "<label>" +
                esc(k) +
                '</label><input class="fill setting" dir="ltr" data-key="' +
                i +
                '" value="' +
                esc(val) +
                '">',
            ),
          )
          .join("") +
        btn("xapply", t("Apply to draft", "اعمال در پیش‌نویس")),
    );
  }
  if (a === "xapply") {
    const values = Object.fromEntries(
      [...document.querySelectorAll(".setting")].map((e) => [
        e.dataset.key,
        e.value,
      ]),
    );
    editor.setValue(
      await call("fields", {
        ext: tab.name.split(".").pop(),
        text: editor.getValue(),
        values,
      }),
    );
    $("dialog").close();
    return;
  }
  if (["xbuild", "xcreate"].includes(a))
    return toast(
      await call("project", {
        name: $("#pluginName").value,
        create: a === "xcreate",
      }),
    );
  if (a === "xpacks") {
    const rows = await call("packs", { file: v });
    $("#packRows").innerHTML = table(
      ["File", "Name", "Version", "UUID", "Status", ""],
      rows.map((p) => [p.file, p.name, p.version, p.uuid, p.error || "OK"]),
      (r, i) =>
        btn("xpacks", rows[i].enabled ? "Disable" : "Enable", "", "", r[0]),
    );
    return;
  }
  if (a === "xdocker") {
    const [op, key] = v.split("|"),
      rows = await call("docker", { op, id: key });
    $("#containers").innerHTML = table(
      ["ID", "Name", "Image", "Status", ""],
      rows,
      (r) =>
        ["start", "stop", "restart"]
          .map((x) => btn("xdocker", x, "", "", x + "|" + r[0]))
          .join(""),
    );
    return;
  }
}
function fleet() {
  return (
    box(
      table(
        [t("Server", "سرور"), "Agent", "TPS", names()[5], ""],
        model.list.map((r) => [r.name, r.status, r.tps, r.online]),
        (r, i) =>
          btn(
            "xjump",
            t("Open", "باز کردن"),
            "arrow-up-right",
            "",
            model.list[i].id,
          ),
      ),
    ) +
    box(
      "<h2>Docker</h2>" +
        btn("xdocker", t("List containers", "فهرست کانتینرها"), "layers") +
        '<div id="containers"></div>',
    )
  );
}
