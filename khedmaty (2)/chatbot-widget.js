(function () {
  const script = document.currentScript;
  const API_URL = script && script.dataset.api;
  const TITLE = (script && script.dataset.title) || "مساعد الخدمة";

  const css = `
  #cb-btn{position:fixed;bottom:20px;left:20px;width:58px;height:58px;border-radius:50%;border:1px solid rgba(255,255,255,.25);cursor:pointer;
    background:linear-gradient(135deg,#ff6b9d,#8b5cf6);color:#fff;font-size:26px;line-height:1;box-shadow:0 8px 24px rgba(0,0,0,.4);z-index:70;font-family:inherit}
  #cb-panel{position:fixed;bottom:90px;left:20px;width:380px;max-width:calc(100vw - 30px);height:560px;max-height:calc(100vh - 110px);
    background:rgba(26,16,64,.96);backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.16);border-radius:20px;
    box-shadow:0 16px 40px rgba(0,0,0,.5);display:none;flex-direction:column;overflow:hidden;z-index:71;direction:rtl;font-family:'Cairo',Tahoma,sans-serif;color:#f6f1ff}
  #cb-panel.open{display:flex}
  #cb-head{background:linear-gradient(135deg,#ff6b9d,#8b5cf6);color:#fff;padding:14px 16px;font-weight:700;display:flex;justify-content:space-between;align-items:center}
  #cb-head div{display:flex;gap:6px}
  #cb-head button{background:rgba(255,255,255,.18);border:none;color:#fff;font-size:15px;cursor:pointer;border-radius:10px;padding:4px 9px;font-family:inherit}
  #cb-msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px}
  .cb-m{max-width:88%;padding:10px 13px;border-radius:16px;line-height:1.8;font-size:14.5px;word-wrap:break-word}
  .cb-m.bot{background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.14);align-self:flex-start}
  .cb-m.user{background:linear-gradient(135deg,#8b5cf6,#ff6b9d);color:#fff;align-self:flex-end}
  .cb-m ul{margin:6px 0;padding-right:20px}
  .cb-m h4{margin:8px 0 4px;color:#ffc857}
  #cb-quick{display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px;border-top:1px solid rgba(255,255,255,.12)}
  #cb-quick button{background:rgba(255,255,255,.08);border:1px solid rgba(255,200,87,.5);color:#ffc857;border-radius:16px;padding:5px 10px;font-size:12.5px;cursor:pointer;font-family:inherit}
  #cb-form{display:flex;gap:8px;padding:10px;border-top:1px solid rgba(255,255,255,.12)}
  #cb-input{flex:1;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#f6f1ff;border-radius:20px;padding:10px 14px;font-size:15px;outline:none;font-family:inherit;resize:none;height:42px}
  #cb-send{background:linear-gradient(135deg,#8b5cf6,#ff6b9d);color:#fff;border:none;border-radius:20px;padding:0 16px;cursor:pointer;font-size:14px;font-family:inherit}
  #cb-send:disabled{opacity:.5;cursor:not-allowed}
  .cb-typing{opacity:.7}
  .cb-card{display:flex;flex-direction:column;gap:8px;width:88%;flex-shrink:0}
  .cb-card textarea,.cb-card input,.cb-card select{background:#2a1d5c;color:#f6f1ff;border:1px solid rgba(255,255,255,.2);border-radius:10px;padding:8px;font-family:inherit;font-size:14px}
  .cb-card button,.cb-card a,.cb-mk{background:linear-gradient(135deg,#8b5cf6,#ff6b9d);color:#fff;border:none;border-radius:14px;padding:7px 12px;cursor:pointer;font-family:inherit;font-size:13px;text-align:center;text-decoration:none}
  .cb-card img{width:100%;border-radius:12px}
  .cb-mk{align-self:flex-start;flex-shrink:0;padding:4px 10px;font-size:12px}
  `;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  const root = document.createElement("div");
  root.innerHTML = `
    <button id="cb-btn" aria-label="افتح المحادثة">💬</button>
    <div id="cb-panel">
      <div id="cb-head"><span>✝ ${TITLE}</span><div><button id="cb-clear" title="محادثة جديدة">🗑</button><button id="cb-close" aria-label="إغلاق">✕</button></div></div>
      <div id="cb-msgs"></div>
      <div id="cb-quick">
        <button data-k="image">🎨 اعمل صورة</button>
        <button data-k="lesson">📖 درس مدارس أحد</button>
        <button data-k="visit">🏠 أفكار افتقاد</button>
        <button data-k="verse">🕊 آية وتأمل</button>
        <button data-k="pray">🙏 صلاة قصيرة</button>
      </div>
      <form id="cb-form">
        <textarea id="cb-input" placeholder="اكتب سؤالك هنا..." rows="1"></textarea>
        <button id="cb-send" type="submit">إرسال</button>
      </form>
    </div>`;
  document.body.appendChild(root);

  const $ = (id) => document.getElementById(id);
  const panel = $("cb-panel"), msgs = $("cb-msgs"), input = $("cb-input"), send = $("cb-send");
  let history = [];

  function userName() {
    try { const m = JSON.parse(localStorage.getItem("fdk_me") || "null"); return m && m.name ? m.name : ""; } catch (e) { return ""; }
  }
  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function render(text) {
    let h = escapeHtml(text);
    h = h.replace(/^#{1,4}\s*(.+)$/gm, "<h4>$1</h4>");
    h = h.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
    h = h.replace(/(^|\n)[*\-]\s+(.+)/g, "$1<li>$2</li>");
    h = h.replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, "<ul>$1</ul>");
    return h.replace(/\n/g, "<br>").replace(/<\/(ul|h4|li)><br>/g, "</$1>").replace(/<br><(ul|h4)/g, "<$1");
  }
  function addMsg(role, text) {
    const d = document.createElement("div");
    d.className = "cb-m " + (role === "user" ? "user" : "bot");
    d.innerHTML = role === "user" ? escapeHtml(text) : render(text);
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }
  function welcome() {
    const n = userName();
    addMsg("bot", "سلام ونعمة" + (n ? " يا " + n : "") + " 🌿\nأنا مساعد الخدمة. أقدر أساعدك في تحضير دروس مدارس الأحد، وأفكار الافتقاد، وآيات وتأملات، أو أجاوب على أي سؤال. تحب نبدأ بإيه؟");
  }

  /* صانع الصور: بيرسم البطاقة على الجهاز نفسه (مجاني ومن غير نت) */
  const THEMES = {
    night: ["#1a1040", "#7e52aa", "#ffffff", "#ffc857"],
    cream: ["#fff8e7", "#f3dfb6", "#3b2a1a", "#9a6412"],
    sky: ["#cdefff", "#fff1c9", "#173a5e", "#c2410c"],
  };
  function wrap(ctx, text, max) {
    const lines = [];
    text.split("\n").forEach((part) => {
      let line = "";
      part.split(/\s+/).forEach((w) => {
        const t = line ? line + " " + w : w;
        if (line && ctx.measureText(t).width > max) { lines.push(line); line = w; } else line = t;
      });
      lines.push(line);
    });
    return lines;
  }
  async function drawCard(text, ref, theme, family) {
    const font = (px) => "700 " + px + "px " + (family || "Cairo") + ", Tahoma, sans-serif";
    try { await document.fonts.load(font(60), text); } catch (e) {}
    const c = document.createElement("canvas"), W = 1080, H = 1350;
    c.width = W; c.height = H;
    const x = c.getContext("2d"), [a, b, ink, gold] = THEMES[theme];
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, a); g.addColorStop(1, b);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = gold; x.lineWidth = 6; x.strokeRect(45, 45, W - 90, H - 90);
    x.fillStyle = gold; x.fillRect(522, 110, 36, 170); x.fillRect(480, 152, 120, 36);
    x.textAlign = "center"; x.textBaseline = "middle"; x.direction = "rtl";
    let px = 76, lines;
    for (;;) {
      x.font = font(px);
      lines = wrap(x, text, 860);
      const fits = lines.length * px * 1.7 <= 750 && lines.every((l) => x.measureText(l).width <= 900);
      if (fits || px <= 24) break;
      px -= 2;
    }
    x.fillStyle = ink;
    const top = 730 - ((lines.length - 1) * px * 1.7) / 2;
    lines.forEach((l, i) => x.fillText(l, W / 2, top + i * px * 1.7, 900));
    x.fillStyle = gold;
    x.font = font(42); if (ref) x.fillText(ref, W / 2, 1180, 900);
    x.font = font(30); x.fillText("خدمتي", W / 2, 1260);
    return c;
  }
  function imageForm(start, refText) {
    const d = document.createElement("div");
    d.className = "cb-m bot cb-card";
    d.innerHTML = `<b>🎨 اعمل صورة</b>
      <textarea rows="4" maxlength="1500" placeholder="اكتب الآية أو الإعلان أو التهنئة"></textarea>
      <input placeholder="الشاهد أو الميعاد (اختياري)">
      <select><option value="night">شكل 1</option><option value="cream">شكل 2</option><option value="sky">شكل 3</option></select>
      <button type="button">اعمل الصورة</button><div class="cb-card" style="width:100%"></div>`;
    msgs.appendChild(d);
    const [text, ref] = [d.querySelector("textarea"), d.querySelector("input")];
    const sel = d.querySelector("select"), go = d.querySelector("button"), out = d.lastElementChild;
    text.value = (start || "").replace(/\*\*|^#+\s*/gm, "").slice(0, 1500);
    ref.value = refText || "";
    go.onclick = async () => {
      if (!text.value.trim()) { text.focus(); return; }
      const c = await drawCard(text.value.trim(), ref.value.trim(), sel.value);
      out.innerHTML = `<img alt="الصورة"><a download="khedmaty.png">⬇️ حفظ الصورة</a>`;
      out.querySelector("img").src = out.querySelector("a").href = c.toDataURL("image/png");
      c.toBlob((blob) => {
        const file = new File([blob], "khedmaty.png", { type: "image/png" });
        if (!navigator.canShare || !navigator.canShare({ files: [file] })) return;
        const s = document.createElement("button");
        s.type = "button"; s.textContent = "📤 مشاركة";
        s.onclick = () => navigator.share({ files: [file] }).catch(() => {});
        out.appendChild(s);
      });
      out.querySelector("img").onload = () => out.scrollIntoView({ block: "nearest" });
    };
    msgs.scrollTop = msgs.scrollHeight;
  }

  /* بيتنادى من قارئ الإنجيل: يحفظ الصورة على طول من غير ما يفتح الشات */
  window.cbSave = async (text, ref, theme, family) => {
    const c = await drawCard(text, ref, theme, family);
    const download = () => {
      const l = document.createElement("a");
      l.href = c.toDataURL("image/png"); l.download = "khedmaty.png";
      document.body.appendChild(l); l.click(); l.remove();
    };
    /* الآيفون بيحفظ الصور من قايمة المشاركة */
    if (!/iPhone|iPad|iPod/.test(navigator.userAgent) || !navigator.canShare) return download();
    c.toBlob((blob) => {
      const files = [new File([blob], "khedmaty.png", { type: "image/png" })];
      navigator.share({ files }).catch((e) => { if (e.name !== "AbortError") download(); });
    });
  };

  async function ask(text) {
    text = text.trim();
    if (!text) return;
    if (!API_URL || API_URL.indexOf("http") !== 0) { addMsg("bot", "⚠️ رابط الشات بوت لسه ما اتحطش في index.html."); return; }
    addMsg("user", text);
    history.push({ role: "user", content: text });
    input.value = "";
    send.disabled = true;
    const typing = addMsg("bot", "بكتب...");
    typing.classList.add("cb-typing");
    try {
      const r = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ messages: history }),
        redirect: "follow",
      });
      const data = JSON.parse(await r.text());
      typing.remove();
      if (data.error) throw new Error(data.error);
      addMsg("bot", data.reply);
      const mk = document.createElement("button");
      mk.type = "button"; mk.className = "cb-mk"; mk.textContent = "🖼 حوّلها لصورة";
      mk.onclick = () => imageForm(data.reply);
      msgs.appendChild(mk);
      history.push({ role: "assistant", content: data.reply });
    } catch (e) {
      typing.remove();
      addMsg("bot", "⚠️ " + (e.message && e.message.length < 120 ? e.message : "حصلت مشكلة في الاتصال، جرب تاني."));
      history.pop();
    }
    send.disabled = false;
    input.focus();
  }

  const quick = {
    visit: "اديني 5 أفكار لزيارة افتقاد لأسرة غايبة عن الكنيسة من فترة، وأسئلة أفتح بيها الحوار.",
    verse: "اديني آية مناسبة النهارده وتأمل قصير عنها أقدر أشاركه مع الأسرة اللي بافتقدها.",
    pray: "اكتبلي صلاة قصيرة أصليها مع أسرة في زيارة افتقاد.",
  };

  $("cb-btn").onclick = () => {
    panel.classList.toggle("open");
    if (panel.classList.contains("open") && msgs.children.length === 0) welcome();
  };
  $("cb-close").onclick = () => panel.classList.remove("open");
  $("cb-clear").onclick = () => { history = []; msgs.innerHTML = ""; welcome(); };
  $("cb-form").onsubmit = (e) => { e.preventDefault(); ask(input.value); };
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(input.value); }
  });
  document.querySelectorAll("#cb-quick button").forEach((b) => {
    b.onclick = () => {
      const k = b.dataset.k;
      if (k === "image") imageForm();
      else if (k === "lesson") {
        addMsg("bot", "تمام! قولي:\n- موضوع الدرس إيه؟\n- المرحلة السنية (حضانة / ابتدائي / إعدادي / ثانوي)؟\n- مدة الدرس كام دقيقة؟");
        input.focus();
      } else ask(quick[k]);
    };
  });
})();
