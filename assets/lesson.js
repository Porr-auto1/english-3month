(function () {
  const data = window.LESSON_DATA;
  if (!data) return;

  const layers = { pron: true, trans: true };
  let showFull = true;
  const doneKey = "por_english_done_days";

  function getDoneDays() {
    try { return JSON.parse(localStorage.getItem(doneKey) || "[]"); }
    catch { return []; }
  }
  function setDoneDays(arr) {
    try { localStorage.setItem(doneKey, JSON.stringify(arr)); } catch {}
  }

  function escapeAttr(str) {
    return String(str).replace(/'/g, "\\'").replace(/"/g, "&quot;");
  }

  function formatEn(str) {
    const parts = str.split(/(\[\[[^\]]+\]\])/g);
    return parts.map(part => {
      const m = part.match(/^\[\[([^|]+)\|([^\]]+)\]\]$/);
      if (m) {
        const key = m[1].toLowerCase();
        const label = m[2];
        return `<span class="newword" data-wkey="${escapeAttr(key)}" tabindex="0" role="button" onclick="window.lookupWord('${escapeAttr(key)}', this)">${label}</span>`;
      }
      return part.replace(/([A-Za-z]+(?:'[A-Za-z]+)?)/g, word => {
        const key = word.toLowerCase();
        if (!data.dict[key]) return word;
        return `<span class="anyword" data-wkey="${escapeAttr(key)}" tabindex="0" role="button" onclick="window.lookupWord('${escapeAttr(key)}', this)">${word}</span>`;
      });
    }).join("");
  }

  function clearPlaying() {
    document.querySelectorAll(".playing-card").forEach(c => c.classList.remove("playing-card"));
  }

  window.playAudio = function (relPath, label, cardId, rate = 1.0) {
    const player = document.getElementById("player");
    const nowPlaying = document.getElementById("now-playing");
    const status = document.getElementById("audio-status");
    clearPlaying();
    if (cardId) {
      const c = document.getElementById(cardId);
      if (c) c.classList.add("playing-card");
    }
    player.src = `${data.audioBase}/${relPath}`;
    player.playbackRate = rate;
    player.currentTime = 0;
    if (nowPlaying) nowPlaying.textContent = "กำลังเล่น: " + (label || relPath);
    if (status) status.classList.add("hidden");
    const p = player.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        if (status) {
          status.textContent = "กดปุ่ม ▶ บนแถบเครื่องเล่นด้านบนเพื่อฟังครับ";
          status.classList.remove("hidden");
        }
      });
    }
  };

  window.lookupWord = function (rawKey, el, rate = 1.0) {
    const key = rawKey.toLowerCase();
    const entry = data.dict[key];
    if (!entry) return;
    document.querySelectorAll(".active-word").forEach(x => x.classList.remove("active-word"));
    if (el) el.classList.add("active-word");

    document.getElementById("lookup-empty").classList.add("hidden");
    document.getElementById("lookup-content").classList.remove("hidden");
    document.getElementById("lu-word").textContent = entry.display || key;
    document.getElementById("lu-pron").textContent = `อ่านว่า: ${entry.pron}`;
    document.getElementById("lu-meaning").textContent = entry.mean;

    const badge = document.getElementById("lu-badge");
    if (entry.isNew) {
      badge.textContent = "คำใหม่";
      badge.className = "badge badge-new";
    } else {
      badge.textContent = "คำในประโยค";
      badge.className = "badge";
    }

    document.getElementById("lu-play-btn").onclick = () =>
      window.playAudio(entry.audio, `คำ: ${entry.display || key}`, null, 1.0);
    document.getElementById("lu-slow-btn").onclick = () =>
      window.playAudio(entry.audio, `คำ: ${entry.display || key} (ช้า)`, null, 0.72);

    window.playAudio(entry.audio, `คำ: ${entry.display || key} = ${entry.mean}`, null, rate);
  };

  window.toggleLayer = function (type) {
    layers[type] = !layers[type];
    const btn = document.getElementById("toggle-" + type);
    const label = type === "pron" ? "คำอ่านไทย" : "คำแปลไทย";
    btn.textContent = `${layers[type] ? "✓ แสดง" : "ซ่อน"}${label}`;
    btn.className = layers[type] ? "btn btn-active" : "btn btn-ghost";
    document.querySelectorAll(".layer-" + type).forEach(el => {
      el.classList.toggle("hidden", !layers[type]);
    });
  };

  window.toggleFullBox = function () {
    showFull = !showFull;
    document.getElementById("full-article-box").classList.toggle("hidden", !showFull);
    document.getElementById("toggle-full").textContent = showFull
      ? "ซ่อนบทความรวมด้านบน"
      : "แสดงบทความรวมด้านบน";
  };

  function updateDoneBtn() {
    const btn = document.getElementById("mark-done-btn");
    if (!btn) return;
    const done = getDoneDays().includes(data.day);
    btn.textContent = done ? "✅ เรียนจบ Day " + data.day + " แล้ว" : "☐ กดบันทึกว่าเรียนจบ Day " + data.day;
    btn.className = done ? "btn btn-success" : "btn btn-primary";
  }

  window.toggleDone = function () {
    const arr = getDoneDays();
    const idx = arr.indexOf(data.day);
    if (idx === -1) arr.push(data.day);
    else arr.splice(idx, 1);
    setDoneDays(arr);
    updateDoneBtn();
  };

  // Render full article
  document.getElementById("full-article-text").innerHTML =
    data.sentences.map(s => formatEn(s.en)).join(" ");

  // Render sentence cards
  document.getElementById("sentence-list").innerHTML = data.sentences.map((s, idx) => {
    const chips = (s.words || []).map(wk => {
      const entry = data.dict[wk];
      if (!entry) return "";
      return `<button type="button" class="chip" onclick="window.lookupWord('${escapeAttr(wk)}', null)">🔊 <strong>${entry.display || wk}</strong> = ${entry.mean}</button>`;
    }).join("");
    return `
      <article id="sc-${idx}" class="card stack-sm">
        <div class="topbar">
          <span class="muted"><strong>ประโยคที่ ${idx + 1}</strong></span>
          <div class="btn-row">
            <button type="button" class="btn" onclick="window.playAudio('s${idx}.mp3', 'ประโยคที่ ${idx + 1} (ปกติ)', 'sc-${idx}', 1.0)">🔊 ปกติ</button>
            <button type="button" class="btn btn-ghost" onclick="window.playAudio('s${idx}.mp3', 'ประโยคที่ ${idx + 1} (ช้า)', 'sc-${idx}', 0.72)">🐢 ช้า</button>
          </div>
        </div>
        <p class="sentence-en">${formatEn(s.en)}</p>
        <p class="sentence-pron layer-pron">🗣️ <strong>คำอ่าน:</strong> ${s.pron}</p>
        <p class="sentence-th layer-trans">💬 <strong>แปล:</strong> ${s.th}</p>
        ${chips ? `<div class="chips">${chips}</div>` : ""}
      </article>
    `;
  }).join("");

  // Render vocab grid
  document.getElementById("vocab-grid").innerHTML = data.vocab.map((wk, i) => {
    const entry = data.dict[wk];
    if (!entry) return "";
    return `
      <div class="vocab-item">
        <div>
          <div style="font-weight:700;font-size:15px;">${i + 1}. <span class="newword" onclick="window.lookupWord('${escapeAttr(wk)}', null)">${entry.display || wk}</span></div>
          <div class="muted">${entry.pron} • <span style="color:var(--text)">${entry.mean}</span></div>
        </div>
        <button type="button" class="btn" onclick="window.lookupWord('${escapeAttr(wk)}', null)">🔊</button>
      </div>
    `;
  }).join("");

  updateDoneBtn();
})();
