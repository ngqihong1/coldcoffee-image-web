import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.COLDCoffee_API_KEY;
const API_URL = process.env.IMAGE_API_URL || "https://coldcoffee.top/v1/v1/images/generations";
const MODEL = process.env.IMAGE_MODEL || "gpt-image-2.6-flare";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, configured: Boolean(API_KEY), model: MODEL });
});

app.post("/api/generate", async (req, res) => {
  if (!API_KEY) return res.status(503).json({ error: "服务器尚未设置 ColdCoffee API Key。" });

  const { prompt, size = "1024x1024", n = 1 } = req.body || {};
  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ error: "请先输入图片描述。" });
  }
  if (prompt.length > 1500) return res.status(400).json({ error: "描述太长，请控制在 1500 字以内。" });
  if (!["1024x1024", "1024x1536", "1536x1024"].includes(size)) {
    return res.status(400).json({ error: "暂不支持这个图片尺寸。" });
  }
  if (![1, 2].includes(Number(n))) return res.status(400).json({ error: "每次最多生成 2 张。" });

  try {
    const upstream = await fetch(API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        prompt: prompt.trim(),
        size,
        n: Number(n)
      })
    });

    const raw = await upstream.text();
    let data;
    try { data = JSON.parse(raw); } catch { data = { raw }; }

    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data?.error?.message || data?.message || `图片服务返回 HTTP ${upstream.status}`
      });
    }

    const images = Array.isArray(data?.data)
      ? data.data.map(item => item?.url).filter(Boolean)
      : [];

    if (!images.length) {
      return res.status(502).json({
        error: "接口已响应，但没有找到 data[0].url。请检查中转站返回格式。",
        detail: data
      });
    }
    res.json({ images });
  } catch (err) {
    res.status(502).json({ error: "连接图片服务失败：" + err.message });
  }
});

app.listen(PORT, () => console.log(`Image app listening on ${PORT}`));
