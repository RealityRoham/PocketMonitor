const { assert } = require("./files");
const fs = require("node:fs"),
  path = require("node:path");
function attachment(file) {
  const st = fs.lstatSync(file);
  assert(
    st.isFile() &&
      st.size <= 65536 &&
      !/^(\.env|pair\.key)|\.(pem|key|pfx|db|sqlite|exe|phar)$/i.test(
        path.basename(file),
      ),
    "Choose UTF-8 text up to 64 KiB",
  );
  const value = new TextDecoder("utf-8", { fatal: true }).decode(
    fs.readFileSync(file),
  );
  assert(
    !value.includes("\0") &&
      !/-----BEGIN .*PRIVATE KEY-----|(?:password|secret|token|api[_-]?key)\s*[:=]/i.test(
        value,
      ),
    "Remove sensitive values first",
  );
  return path.basename(file) + "\n" + value;
}
async function chat(a, confirm, transport = fetch) {
  const url = new URL(a.endpoint);
  assert(
    !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      (url.protocol === "https:" ||
        (url.protocol === "http:" &&
          ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname))),
    "Use HTTPS or local HTTP",
  );
  assert(
    a.model.trim() &&
      a.messages.length &&
      a.messages.length <= 32 &&
      JSON.stringify(a.messages).length < 250000,
    "Check model or clear conversation",
  );
  const messages = a.messages.map(({ role, content }) => {
    assert(["user", "assistant"].includes(role) && typeof content === "string");
    return { role, content };
  });
  const claude = a.provider === "anthropic";
  assert(
    await confirm(
      "Send conversation including selected text? / ارسال گفتگو و متن انتخابی؟",
      url.origin + " " + a.model + " · " + messages.length + " messages",
    ),
    "Cancelled",
  );
  const headers = { "content-type": "application/json" };
  if (claude) {
    headers["x-api-key"] = a.token;
    headers["anthropic-version"] = "2023-06-01";
  } else if (a.token) headers.authorization = "Bearer " + a.token;
  const res = await transport(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ model: a.model, messages, max_tokens: 2048 }),
    signal: AbortSignal.timeout(90000),
    redirect: "error",
  });
  assert(res.ok, "Provider HTTP " + res.status);
  let raw = "",
    bytes = 0;
  const decoder = new TextDecoder();
  for await (const part of res.body) {
    bytes += part.length;
    assert(bytes <= 2097152, "Reply too large");
    raw += decoder.decode(part, { stream: true });
  }
  const data = JSON.parse(raw + decoder.decode()),
    reply = claude
      ? data.content?.map((b) => b.text).join("\n")
      : data.choices?.[0]?.message?.content;
  assert(typeof reply === "string" && reply.length, "No text returned");
  return reply;
}
module.exports = { attachment, chat };
