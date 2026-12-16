const promptEl = document.querySelector("#prompt");
const sizeEl = document.querySelector("#size");
const countEl = document.querySelector("#count");
const button = document.querySelector("#generate");
const message = document.querySelector("#message");
const gallery = document.querySelector("#gallery");
const status = document.querySelector("#status");

async function checkHealth() {
  try {
    const r = await fetch("/api/health");
    const d = await r.json();
    status.textContent = d.configured ? `已连接 · ${d.model}` : "等待服务器配置密钥";
    status.style.color = d.configured ? "#4ed5b1" : "#f2bd68";
  } catch {
    status.textContent = "服务未连接";
  }
}
checkHealth();

button.addEventListener("click", async () => {
  const prompt = promptEl.value.trim();
  if (!prompt) { message.textContent = "请先输入图片描述。"; return; }
  button.disabled = true;
  button.textContent = "正在生成…";
  message.textContent = "正在请求图片服务，请稍候。";
  gallery.innerHTML = "";
  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, size: sizeEl.value, n: Number(countEl.value) })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "生成失败");
    for (const url of data.images) {
      const card = document.createElement("div");
      card.className = "image-card";
      const img = document.createElement("img");
      img.src = url;
      img.alt = "生成的图片";
      img.loading = "lazy";
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = "打开原图";
      card.append(img, link);
      gallery.append(card);
    }
    message.textContent = `完成：收到 ${data.images.length} 张图片。`;
  } catch (err) {
    message.textContent = err.message;
  } finally {
    button.disabled = false;
    button.textContent = "生成图片";
  }
});
