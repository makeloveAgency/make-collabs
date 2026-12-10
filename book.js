/* Бронь места: попап с формой. Нужен data.js (COLLABS, OPEN, FORM_EMAIL, esc, qt, monthsLabel).
   Открывается кнопками [data-apply]; data-pick="<id>" — какую коллабу отметить заранее.
   bookPicks(box, ids) рисует галочки коллаб — их же использует форма на главной. */
const BOOK_NOTE = "*механики коллаборации могут дополняться и изменяться по согласованию с участниками";
const FREE_PICK = { id:"free", label:"своя идея на свободный месяц" };

function bookPicks(box, ids = []){
  const items = OPEN.map(c => ({ id:c.id, label:`${monthsLabel(c)} — ${qt(c)}` })).concat(FREE_PICK);
  box.innerHTML = items.map(i => `<label class="pick"><input type="checkbox" name="pick" value="${i.id}"${ids.includes(i.id) ? " checked" : ""}><span>${esc(i.label)}</span></label>`).join("");
}
function pickedLabels(form){
  return [...form.querySelectorAll('input[name="pick"]:checked')].map(x => {
    if (x.value === "free") return FREE_PICK.label;
    const c = COLLABS.find(k => k.id === x.value); return c ? `${monthsLabel(c)} — ${qt(c)}` : x.value;
  });
}
/* отправка: true — письмо ушло */
async function sendBooking(v, picks, kind){
  try {
    const r = await fetch(`https://formsubmit.co/ajax/${FORM_EMAIL}`, { method:"POST",
      headers:{ "Content-Type":"application/json", "Accept":"application/json" },
      body: JSON.stringify({ _subject:`${kind} makelove × вы: ${picks.join(", ") || "коллаборация не выбрана"}`, _template:"table", _captcha:"false", _honey:v["bot-field"]||"",
        "имя":v.name, "компания":v.company, "должность":v.role||"", "контакт":v.contact, "коллаборации":picks.join("; ") || "не выбраны", "комментарий":v.note||"" }) });
    const j = await r.json().catch(() => ({}));
    return r.ok && String(j.success) === "true";
  } catch(_){ return false; }
}
function bookResult(ok, v, picks){
  const text = `бронь makelove × вы\nимя: ${v.name}\nкомпания: ${v.company}\nконтакт: ${v.contact}\nколлаборации: ${picks.join("; ") || "не выбраны"}${v.note ? `\nкомментарий: ${v.note}` : ""}`;
  return ok
    ? `<div class="form-msg"><b>место за вами</b><span>${esc("спасибо! свяжемся с вами в течение двух рабочих дней и подтвердим участие.")}</span></div>`
    : `<div class="form-msg"><b>почти готово</b><span>${esc(`заявка не отправилась автоматически. пришлите её на ${FORM_EMAIL}:`)}</span><pre>${esc(text)}</pre></div>`;
}


/* экран после отправки: форма прячется, вместо неё — анимация и текст в тоне makelove × вы.
   variant: "ticket" | "confetti" | "stamp" (выбор — BOOK_OK) */
const BOOK_OK = "stamp";
function bookSuccess(form, picks, variant = BOOK_OK){
  const accs = picks.map(l => { const c = OPEN.find(k => l.endsWith(qt(k))); return c ? c.acc : "var(--green)"; });
  const chips = picks.map((l, i) => `<li style="--d:${i * 90}ms"><i style="background:${accs[i]}"></i>${esc(l)}</li>`).join("");
  const T = {
    ticket:   ["место за вами", "напишем в течение двух рабочих дней, пришлём презентацию и обсудим детали."],
    confetti: ["заявка у нас", "скоро вернёмся с презентацией — проверьте почту или телеграм."],
    stamp:    ["вы в деле", "бронь принята. в течение двух рабочих дней свяжемся и всё расскажем."]
  }[variant];
  let art = "";
  if (variant === "ticket") art = `<div class="ok-ticket"><span class="mono">бронь · makelove × вы</span><ul>${chips}</ul><b class="ok-stamp">забронировано</b></div>`;
  if (variant === "confetti") art = `<div class="ok-burst">${Array.from({length: 26}, (_, i) => { const a = i / 26 * Math.PI * 2, r = 70 + (i % 3) * 26; return `<i style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r)}px;background:${accs[i % accs.length] || "var(--green)"};--d:${(i % 5) * 30}ms"></i>`; }).join("")}<svg viewBox="0 0 52 52"><path d="M14 27l8 8 16-18"/></svg></div>`;
  if (variant === "stamp") art = `<div class="ok-hammer"><span class="ring"></span><span class="ring r2"></span><span class="mk"></span></div>`;
  const box = document.createElement("div");
  box.className = `ok ok--${variant}`;
  box.innerHTML = `${art}<h3>${esc(T[0])}</h3><p>${esc(T[1])}</p>${variant !== "ticket" && chips ? `<ul class="ok-list">${chips}</ul>` : ""}<button class="btn btn-ghost ok-more" type="button">ещё одна заявка</button>`;
  form.classList.add("sent"); form.after(box);
  box.querySelector(".ok-more").addEventListener("click", () => { box.remove(); form.classList.remove("sent"); });
  return box;
}

(function(){
  const wrap = document.createElement("div");
  wrap.className = "bk"; wrap.hidden = true;
  wrap.innerHTML = `
  <div class="bk-bg" data-close></div>
  <div class="bk-box" role="dialog" aria-modal="true" aria-labelledby="bk-h">
    <button class="bk-x" type="button" data-close aria-label="закрыть">×</button>
    <span class="mono">бронь места</span>
    <h3 id="bk-h">${esc("забронируйте место в коллаборации")}</h3>
    <p class="bk-lead">${esc("отметьте проекты, в которых хотите участвовать. пришлём презентацию и подтвердим участие.")}</p>
    <form novalidate>
      <p hidden><label>не заполняйте: <input name="bot-field"></label></p>
      <div class="f2">
        <div class="field"><label for="bk-name">имя</label><input id="bk-name" name="name" autocomplete="name" placeholder="как к вам обращаться"></div>
        <div class="field"><label for="bk-company">компания</label><input id="bk-company" name="company" autocomplete="organization" placeholder="название бренда"></div>
      </div>
      <div class="f2">
        <div class="field"><label for="bk-role">должность</label><input id="bk-role" name="role" placeholder="hr-директор, бренд-менеджер…"></div>
        <div class="field"><label for="bk-contact">почта или телеграм</label><input id="bk-contact" name="contact" placeholder="name@company.ru / @name"></div>
      </div>
      <div class="field"><label>коллаборации</label><div class="picks" id="bk-picks"></div></div>
      <div class="field"><label for="bk-note">комментарий</label><textarea id="bk-note" name="note" placeholder="задачи бренда, вопросы"></textarea></div>
      <p class="err" hidden></p>
      <div class="form-foot">
        <small>${esc(BOOK_NOTE)}</small>
        <button class="btn" type="submit">забронировать →</button>
      </div>
      <div class="bk-res"></div>
    </form>
  </div>`;
  document.body.appendChild(wrap);
  const form = wrap.querySelector("form"), err = wrap.querySelector(".err"), res = wrap.querySelector(".bk-res");
  let last = null;
  const open = ids => { bookPicks(wrap.querySelector("#bk-picks"), ids); err.hidden = true; res.innerHTML = ""; last = document.activeElement;
    wrap.hidden = false; document.documentElement.classList.add("bk-on"); setTimeout(() => wrap.querySelector("#bk-name").focus(), 30); };
  const close = () => { const ok = wrap.querySelector(".ok"); if (ok) { ok.remove(); form.classList.remove("sent"); } wrap.hidden = true; document.documentElement.classList.remove("bk-on"); if (last) last.focus(); };
  document.addEventListener("click", e => {
    const a = e.target.closest("[data-apply]"); if (!a) return;
    e.preventDefault(); open(a.dataset.pick ? a.dataset.pick.split(" ") : []);
  });
  wrap.addEventListener("click", e => { if (e.target.closest("[data-close]")) close(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && !wrap.hidden) close(); });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(form).entries()), picks = pickedLabels(form); err.hidden = true;
    if (!v.name?.trim() || !v.company?.trim() || !v.contact?.trim()){ err.textContent = "заполните имя, компанию и контакт, чтобы мы могли ответить"; err.hidden = false; return; }
    if (!picks.length){ err.textContent = "отметьте хотя бы одну коллаборацию"; err.hidden = false; return; }
    const btn = form.querySelector('button[type="submit"]'); btn.disabled = true; btn.textContent = "отправляем…";
    const ok = await sendBooking(v, picks, "бронь");
    btn.disabled = false; btn.textContent = "забронировать →";
    if (ok) { form.reset(); bookSuccess(form, picks); } else res.innerHTML = bookResult(ok, v, picks);
  });
})();
