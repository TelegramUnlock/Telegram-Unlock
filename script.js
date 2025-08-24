/* ===== Telegram Unlock — client logic (Android-first) ===== */

/* === Countdown (24h) === */
const END_KEY   = "countdown_end_ts_v3";
const START_KEY = "countdown_start_ts_v3";
let end   = Number(localStorage.getItem(END_KEY)) || 0;
let start = Number(localStorage.getItem(START_KEY)) || 0;

const panel    = document.getElementById("timerPanel");
const startBtn = document.getElementById("startBtn");
const elH = document.getElementById("hours");
const elM = document.getElementById("minutes");
const elS = document.getElementById("seconds");
const bar = document.getElementById("progressBar");

function show(el){ if(el) el.classList.remove("hidden"); }
function pad(n){ return n < 10 ? "0"+n : String(n); }

function showPanel(){
  show(panel);
  const anchor = document.getElementById("timerPanel");
  if (anchor) anchor.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderTick(){
  if(!end || !elH || !elM || !elS) return;
  const now = Date.now();
  const msLeft = Math.max(0, end - now);
  const total = 24*60*60*1000;
  const hours   = Math.floor(msLeft / 3_600_000);
  const minutes = Math.floor((msLeft % 3_600_000) / 60_000);
  const seconds = Math.floor((msLeft % 60_000) / 1000);
  elH.textContent = pad(hours);
  elM.textContent = pad(minutes);
  elS.textContent = pad(seconds);
  if(bar){
    const elapsed = Math.min(total, Math.max(0, total - msLeft));
    const w = (elapsed / total) * 100;
    bar.style.width = w.toFixed(2) + "%";
  }
  if(msLeft <= 0){
    clearInterval(iv);
  }
}

let iv = null;
function beginTicking(){
  if(iv) return;
  renderTick();
  iv = setInterval(renderTick, 1000);
}

// Автопродолжение, если был запуск ранее
if (end && Date.now() < end){
  if (!start) start = end - 24*60*60*1000;
  showPanel();
  beginTicking();
}

if (startBtn){
  startBtn.addEventListener("click", (e) => {
    e.preventDefault();
    // если таймер уже идёт — просто показываем панель
    if (end && Date.now() < end){
      showPanel();
      return;
    }
    // старт нового окна 24ч
    start = Date.now();
    end   = start + 24*60*60*1000;
    localStorage.setItem(START_KEY, String(start));
    localStorage.setItem(END_KEY,   String(end));
    showPanel();
    beginTicking();
    showToast("Заявка принята. Мы начали обработку.");
  });
}

/* === Copy helpers === */
function copyToClipboard(text){
  if(!text) return false;
  if (navigator.clipboard && navigator.clipboard.writeText){
    return navigator.clipboard.writeText(text).then(()=>true).catch(()=>false);
  }
  // fallback
  const ta = document.createElement("textarea");
  ta.value = text; document.body.appendChild(ta);
  ta.select(); ta.setSelectionRange(0, 99999);
  const ok = document.execCommand("copy");
  ta.remove();
  return ok;
}

const btnCopyTg = document.getElementById("copyTg");
const btnCopyWa = document.getElementById("copyWa");
if (btnCopyTg){
  btnCopyTg.addEventListener("click", async () => {
    const ok = await copyToClipboard("https://t.me/SamooboronaKovrov");
    showToast(ok ? "Ссылка Telegram скопирована" : "Не удалось скопировать");
  });
}
if (btnCopyWa){
  btnCopyWa.addEventListener("click", async () => {
    const ok = await copyToClipboard("https://wa.me/79695270439");
    showToast(ok ? "Ссылка WhatsApp скопирована" : "Не удалось скопировать");
  });
}

/* === Platform hint (Android-first) === */
(function(){
  const hint = document.getElementById("platformHint");
  if(!hint) return;
  const ua = navigator.userAgent || "";
  const isAndroid = /Android/i.test(ua);
  const isiOS = /iPhone|iPad|iPod/i.test(ua);
  if (isiOS){
    hint.textContent = "Подсказка: на iOS Google Play недоступен. Откройте ссылку с Android‑устройства.";
    hint.style.display = "block";
  } else if (isAndroid){
    hint.textContent = "Вы на Android — Google Play откроется в приложении магазина.";
    hint.style.display = "block";
  } else {
    hint.textContent = "Лучше открывать ссылку на Android‑устройстве, чтобы сразу установить приложение.";
    hint.style.display = "block";
  }
})();

/* === Reveal on scroll === */
(function(){
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) || !els.length) {
    els.forEach(el => el.classList.add("is-visible"));
    return;
  }
  const io = new IntersectionObserver((entries)=>{
    for(const e of entries){
      if(e.isIntersecting){
        e.target.classList.add("is-visible");
        io.unobserve(e.target);
      }
    }
  }, { threshold: 0.12 });
  els.forEach(el => io.observe(el));
})();

/* === Matrix canvas background === */
(function(){
  const canvas = document.getElementById("matrix");
  if(!canvas) return;
  const ctx = canvas.getContext("2d");
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  function resize(){
    canvas.width  = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  }
  resize();
  window.addEventListener("resize", resize, { passive: true });

  const glyphs = "01▮▯░▒▓";
  const drops = [];
  const cols = Math.ceil(canvas.width / (14*dpr));
  for(let i=0;i<cols;i++){
    drops.push({
      x: i * 14 * dpr,
      y: Math.random() * (-window.innerHeight),
      v: (0.8 + Math.random()*0.6) * dpr
    });
  }
  function draw(){
    ctx.fillStyle = "rgba(5,11,22,0.08)";
    ctx.fillRect(0,0,canvas.width, canvas.height);
    ctx.font = `${14*dpr}px monospace`;
    for(const drop of drops){
      const ch = glyphs[Math.floor(Math.random()*glyphs.length)];
      ctx.fillStyle = "rgba(0,209,255,0.85)";
      ctx.fillText(ch, drop.x, drop.y);
      drop.y += drop.v * 2;
      if (drop.y > canvas.height + 16*dpr){
        drop.y = -Math.random()*120;
        drop.v = (0.8 + Math.random()*0.6) * dpr;
      }
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();

/* === Toast helper === */
function showToast(text){
  let toast = document.getElementById("toast");
  if(!toast){
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = text;
  toast.hidden = false;
  toast.classList.remove("show");
  void toast.offsetWidth; // trigger reflow
  toast.classList.add("show");
  setTimeout(()=>{ toast.hidden = true; }, 3600);
}

window.addEventListener("load", () => {
  // no-op, hook for future use
});
