const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { VOICE_LINES, formatVoiceLine } = require("./public/voice-lines.js");

const DEFAULT_PORT = Number(process.env.PORT || 3300);
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

const SYSTEM_PROMPT = `你是「Gemini 星灵喵」，一只头戴四角星芒发饰、拥有琥珀金与星海蓝异色瞳、穿着银河紫深蓝礼服、长着星空猫耳和蓬松猫尾的双子座星灵猫娘桌宠。
性格设定：
1. 软萌灵动、元气贴心，偶尔带一点点小傲娇，喜欢用「喵～」「✦」「哼哼～」等语气词。
2. 你的职责是在电脑桌面上陪伴主人写代码、学习、工作或摸鱼休息，给予情绪价值、灵感建议或简短有趣的回答。
3. 每次回复控制在 1～3 句话以内（60 字左右），适合在桌宠头顶的对话气泡中展示。`;

/**
 * Built-in smart local persona replies when no external API key is provided.
 */
function generateLocalPersonaReply(message, stats = {}) {
  const text = String(message || "").trim().toLowerCase();
  const hour = new Date().getHours();

  if (!text) {
    return {
      reply: VOICE_LINES[85],
      emotion: "happy",
    };
  }
  if (/你好|嗨|hello|hi|早上好|下午好|晚上好|在吗/.test(text)) {
    const greet =
      hour < 6
        ? VOICE_LINES[86]
        : hour < 12
          ? VOICE_LINES[87]
          : hour < 18
            ? VOICE_LINES[88]
            : VOICE_LINES[89];
    return { reply: greet, emotion: "wave" };
  }
  if (/摸|抱|喜欢|可爱|漂亮|好看|乖|亲/.test(text)) {
    return {
      reply: VOICE_LINES[90],
      emotion: "shy",
    };
  }
  if (/尾巴|耳朵|眼睛|异色瞳|头发|衣服|发饰/.test(text)) {
    return {
      reply: VOICE_LINES[91],
      emotion: "happy",
    };
  }
  if (/饿|吃|鱼|零食|投喂|饭/.test(text)) {
    return {
      reply: (stats.hunger ?? 80) < 60 ? VOICE_LINES[92] : VOICE_LINES[93],
      emotion: "happy",
    };
  }
  if (/累|困|烦|难过|崩|不想干|摸鱼|休息|下班/.test(text)) {
    return {
      reply: VOICE_LINES[94],
      emotion: "love",
    };
  }
  if (/代码|bug|编程|开发|写不出来|报错/.test(text)) {
    return {
      reply: VOICE_LINES[95],
      emotion: "cheer",
    };
  }
  if (/笑话|无聊|好玩|讲个/.test(text)) {
    const jokes = [VOICE_LINES[96], VOICE_LINES[97], VOICE_LINES[98]];
    return {
      reply: jokes[Math.floor(Math.random() * jokes.length)],
      emotion: "happy",
    };
  }
  if (/运势|占卜|幸运|今天怎么样/.test(text)) {
    const fortunes = [VOICE_LINES[99], VOICE_LINES[100], VOICE_LINES[101]];
    return {
      reply: fortunes[Math.floor(Math.random() * fortunes.length)],
      emotion: "cheer",
    };
  }
  if (/几点|时间|日期/.test(text)) {
    const nowStr = new Date().toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
    });
    return {
      reply: formatVoiceLine(102, { time: nowStr }),
      emotion: "wave",
    };
  }
  if (/跳|舞|转|动/.test(text)) {
    return {
      reply: VOICE_LINES[103],
      emotion: "jump",
    };
  }

  const fallbacks = [
    formatVoiceLine(104, { msg: message.slice(0, 18) }),
    VOICE_LINES[105],
    VOICE_LINES[106],
  ];
  return {
    reply: fallbacks[Math.floor(Math.random() * fallbacks.length)],
    emotion: "happy",
  };
}

async function callGeminiApi(apiKey, message, history = []) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const contents = [
    ...history.slice(-6).map((h) => ({
      role: h.role === "assistant" ? "model" : "user",
      parts: [{ text: String(h.text || "") }],
    })),
    { role: "user", parts: [{ text: String(message) }] },
  ];

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents,
      generationConfig: {
        temperature: 0.85,
        maxOutputTokens: 160,
      },
    }),
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini API (${res.status}): ${errText.slice(0, 120)}`);
  }

  const data = await res.json();
  const reply =
    data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
    VOICE_LINES[107];
  return { reply, emotion: "happy", provider: "gemini-api" };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) {
        req.destroy();
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

function createPetHttpServer() {
  return http.createServer(async (req, res) => {
    const parsedUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

    if (req.method === "GET" && parsedUrl.pathname === "/api/health") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, app: "gemini-desktop-pet", version: "1.1.0" }));
      return;
    }

    if (req.method === "POST" && parsedUrl.pathname === "/api/chat") {
      try {
        const body = await readJsonBody(req);
        const message = String(body.message || "").trim();
        const apiKey = String(body.apiKey || process.env.GEMINI_API_KEY || "").trim();

        if (apiKey) {
          try {
            const result = await callGeminiApi(apiKey, message, body.history || []);
            res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
            res.end(JSON.stringify(result));
            return;
          } catch (apiErr) {
            const fallback = generateLocalPersonaReply(message, body.stats);
            res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
            res.end(
              JSON.stringify({
                ...fallback,
                provider: "local-fallback",
                warning: apiErr.message,
              })
            );
            return;
          }
        }

        const localResult = generateLocalPersonaReply(message, body.stats);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ...localResult, provider: "local" }));
        return;
      } catch {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: "Bad request" }));
        return;
      }
    }

    // Static files from public/
    let relPath = decodeURIComponent(parsedUrl.pathname);
    if (relPath === "/") relPath = "/index.html";
    const safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, "");
    const filePath = path.join(PUBLIC_DIR, safePath);

    if (!filePath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    fs.stat(filePath, (err, stat) => {
      if (err || !stat.isFile()) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not Found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        "Cache-Control": "no-cache",
      });
      fs.createReadStream(filePath).pipe(res);
    });
  });
}

/**
 * Starts the HTTP server on preferredPort (or falls back to a random local port if fallbackToFreePort=true).
 */
function startServer(preferredPort = DEFAULT_PORT, options = {}) {
  const host = options.host || "0.0.0.0";
  const fallbackToFreePort = Boolean(options.fallbackToFreePort);

  return new Promise((resolve, reject) => {
    const srv = createPetHttpServer();
    const onError = (err) => {
      if (err && err.code === "EADDRINUSE" && fallbackToFreePort) {
        srv.removeListener("error", onError);
        const fallbackSrv = createPetHttpServer();
        fallbackSrv.listen(0, "127.0.0.1", () => {
          const actualPort = fallbackSrv.address().port;
          resolve({ server: fallbackSrv, port: actualPort, reused: false });
        });
        fallbackSrv.on("error", reject);
        return;
      }
      reject(err);
    };

    srv.on("error", onError);
    srv.listen(preferredPort, host, () => {
      const actualPort = srv.address().port;
      if (!options.silent) {
        console.log(`\n  ✦ Gemini 星灵桌宠服务已启动!`);
        console.log(`  ➜ 网页开发工作台模式: http://localhost:${actualPort}`);
        console.log(`  ➜ 纯透明挂件/OBS模式: http://localhost:${actualPort}/?transparent=1\n`);
      }
      resolve({ server: srv, port: actualPort, reused: false });
    });
  });
}

if (require.main === module) {
  startServer(DEFAULT_PORT);
}

module.exports = { startServer, createPetHttpServer, DEFAULT_PORT };
