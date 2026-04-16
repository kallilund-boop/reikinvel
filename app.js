const STORAGE_KEY = "cnc_app_v25_state";

const defaultMaterials = [
  { name: "Stál (mjúkt)", lathe:{vc:180,f:0.25,ap:2.0}, mill:{vc:140,fz:0.08,ap:1.5}, drill:{vc:25,feedFactor:0.12} },
  { name: "Stál (hart)", lathe:{vc:110,f:0.18,ap:1.2}, mill:{vc:85,fz:0.05,ap:0.8}, drill:{vc:14,feedFactor:0.08} },
  { name: "Ryðfrítt", lathe:{vc:120,f:0.20,ap:1.5}, mill:{vc:95,fz:0.06,ap:1.0}, drill:{vc:16,feedFactor:0.09} },
  { name: "Ál", lathe:{vc:350,f:0.30,ap:2.5}, mill:{vc:280,fz:0.12,ap:2.0}, drill:{vc:80,feedFactor:0.18} },
  { name: "Kopar", lathe:{vc:220,f:0.22,ap:1.5}, mill:{vc:180,fz:0.08,ap:1.2}, drill:{vc:45,feedFactor:0.14} },
  { name: "Plastefni", lathe:{vc:300,f:0.28,ap:2.0}, mill:{vc:220,fz:0.14,ap:1.8}, drill:{vc:60,feedFactor:0.20} },
  { name: "Steypujárn", lathe:{vc:150,f:0.24,ap:2.0}, mill:{vc:120,fz:0.07,ap:1.5}, drill:{vc:22,feedFactor:0.11} }
];

const threadTpis = [4,5,6,7,8,9,10,11,12,13,14,16,18,20,24,28,32,36,40];

let state = loadState();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && Array.isArray(saved.materials) && Array.isArray(saved.experiences)) return saved;
  } catch (e) {}
  return { materials: structuredClone(defaultMaterials), experiences: [] };
}
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
function structuredClone(obj){ return JSON.parse(JSON.stringify(obj)); }

function qs(id){ return document.getElementById(id); }
function parseNum(value){
  if (typeof value !== "string") value = String(value ?? "");
  value = value.trim().replace(",", ".");
  if (!value) return NaN;
  return Number(value);
}
function fmt(n, d=3){
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("is-IS", { minimumFractionDigits: d, maximumFractionDigits: d });
}
function fmt0(n){
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("is-IS", { maximumFractionDigits: 0 });
}
function approxFraction(inches){
  const denominators = [2,4,8,16,32,64];
  let best = null;
  for (const d of denominators) {
    const n = Math.round(inches * d);
    const val = n / d;
    const err = Math.abs(val - inches);
    if (!best || err < best.err) best = {n, d, err};
  }
  const whole = Math.floor(best.n / best.d);
  const rem = best.n % best.d;
  if (rem === 0) return `${whole}`;
  if (whole === 0) return `${rem}/${best.d}`;
  return `${whole} ${rem}/${best.d}`;
}
function parseInchFraction(text){
  text = (text || "").trim().replace(/"/g, "");
  if (!text) return NaN;
  text = text.replace("-", " ");
  if (/^\d+(\.\d+)?$/.test(text)) return Number(text);
  const mixed = text.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const frac = text.match(/^(\d+)\/(\d+)$/);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  return NaN;
}

/* Navigation */
document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    btn.classList.add("active");
    qs(btn.dataset.tab).classList.add("active");
  });
});

/* Materials */
function refreshMaterialSelects(){
  const selects = [qs("condMaterial"), qs("drillMaterial")];
  selects.forEach(sel => {
    const current = sel.value;
    sel.innerHTML = state.materials.map((m,i) => `<option value="${i}">${m.name}</option>`).join("");
    if (state.materials[current]) sel.value = current;
  });
}
function renderConditions(){
  const idx = Number(qs("condMaterial").value || 0);
  const proc = qs("condProcess").value;
  const m = state.materials[idx];
  if (!m) return;
  let fLabel = proc === "mill" ? "fz" : "f";
  let fVal = proc === "mill" ? m.mill.fz : proc === "lathe" ? m.lathe.f : m.drill.feedFactor;
  let vc = proc === "mill" ? m.mill.vc : proc === "lathe" ? m.lathe.vc : m.drill.vc;
  let ap = proc === "mill" ? m.mill.ap : proc === "lathe" ? m.lathe.ap : "—";
  qs("conditionsTable").innerHTML = `
    <tr>
      <td>${m.name}</td>
      <td>${fmt(vc, 0)}</td>
      <td>${fLabel} = ${fmt(fVal, 3)}</td>
      <td>${Number.isFinite(ap) ? fmt(ap, 2) : "—"}</td>
    </tr>
  `;
}
function renderMaterialsTable(){
  qs("materialsTable").innerHTML = state.materials.map((m, i) => `
    <tr>
      <td>${m.name}</td>
      <td>${fmt(m.lathe.vc,0)}</td>
      <td>${fmt(m.mill.vc,0)}</td>
      <td>${fmt(m.drill.vc,0)}</td>
      <td>
        <button class="small-btn" onclick="editMaterial(${i})">Breyta</button>
        <button class="small-btn" onclick="deleteMaterial(${i})">Eyða</button>
      </td>
    </tr>
  `).join("");
}
window.editMaterial = function(i){
  const m = state.materials[i];
  qs("matName").value = m.name;
  qs("matLatheVc").value = m.lathe.vc;
  qs("matLatheF").value = m.lathe.f;
  qs("matLatheAp").value = m.lathe.ap;
  qs("matMillVc").value = m.mill.vc;
  qs("matMillFz").value = m.mill.fz;
  qs("matMillAp").value = m.mill.ap;
  qs("matDrillVc").value = m.drill.vc;
  qs("matDrillFeedFactor").value = m.drill.feedFactor;
};
window.deleteMaterial = function(i){
  state.materials.splice(i, 1);
  saveState();
  refreshAllMaterialViews();
};
qs("addMaterialBtn").addEventListener("click", () => {
  const item = {
    name: qs("matName").value.trim() || "Nýtt efni",
    lathe: { vc: parseNum(qs("matLatheVc").value), f: parseNum(qs("matLatheF").value), ap: parseNum(qs("matLatheAp").value) },
    mill:  { vc: parseNum(qs("matMillVc").value), fz: parseNum(qs("matMillFz").value), ap: parseNum(qs("matMillAp").value) },
    drill: { vc: parseNum(qs("matDrillVc").value), feedFactor: parseNum(qs("matDrillFeedFactor").value) }
  };
  const existing = state.materials.findIndex(m => m.name.toLowerCase() === item.name.toLowerCase());
  if (existing >= 0) state.materials[existing] = item;
  else state.materials.push(item);
  saveState();
  refreshAllMaterialViews();
});
qs("resetMaterialsBtn").addEventListener("click", () => {
  state.materials = structuredClone(defaultMaterials);
  saveState();
  refreshAllMaterialViews();
});
function refreshAllMaterialViews(){
  refreshMaterialSelects();
  renderConditions();
  renderDrillTable();
  renderMaterialsTable();
}

/* Drill */
function calcRpm(vc, d){ return (vc * 1000) / (Math.PI * d); }
function renderDrillTable(){
  const idx = Number(qs("drillMaterial").value || 0);
  const m = state.materials[idx];
  if (!m) return;
  let rows = "";
  for (let d = 1; d <= 25; d++) {
    const rpm = calcRpm(m.drill.vc, d);
    const feed = rpm * m.drill.feedFactor;
    rows += `<tr><td>${d}</td><td>${fmt0(rpm)}</td><td>${fmt(feed,1)}</td></tr>`;
  }
  qs("drillTable").innerHTML = rows;
}
qs("calcDrillBtn").addEventListener("click", () => {
  const idx = Number(qs("drillMaterial").value || 0);
  const m = state.materials[idx];
  const d = parseNum(qs("drillDiameter").value);
  const ffInput = parseNum(qs("drillFeedFactor").value);
  const ff = Number.isFinite(ffInput) ? ffInput : m.drill.feedFactor;
  if (!m || !Number.isFinite(d) || d <= 0) {
    qs("drillRpmResult").textContent = "Sláðu inn gildi";
    qs("drillFeedResult").textContent = "Sláðu inn gildi";
    return;
  }
  const rpm = calcRpm(m.drill.vc, d);
  qs("drillRpmResult").textContent = fmt0(rpm);
  qs("drillFeedResult").textContent = fmt(rpm * ff, 1);
});

/* RPM */
qs("calcRpmBtn").addEventListener("click", () => {
  const vc = parseNum(qs("rpmVc").value);
  const d = parseNum(qs("rpmDiameter").value);
  if (!Number.isFinite(vc) || !Number.isFinite(d) || d <= 0) {
    qs("rpmResult").textContent = "Sláðu inn gildi.";
    return;
  }
  qs("rpmResult").textContent = `${fmt0(calcRpm(vc, d))} RPM`;
});

/* Feed */
qs("calcFeedBtn").addEventListener("click", () => {
  const fz = parseNum(qs("feedFz").value);
  const z = parseNum(qs("feedZ").value);
  const rpm = parseNum(qs("feedRpm").value);
  if (![fz,z,rpm].every(Number.isFinite)) {
    qs("feedResult").textContent = "Sláðu inn gildi.";
    return;
  }
  qs("feedResult").textContent = `${fmt(fz * z * rpm, 1)} mm/min`;
});

/* Ra */
function renderRaTable(){
  const samples = [
    {f:0.08,r:0.4},{f:0.10,r:0.4},{f:0.15,r:0.4},{f:0.20,r:0.8},{f:0.25,r:0.8},{f:0.30,r:1.2}
  ];
  qs("raTable").innerHTML = samples.map(s => {
    const ra = (s.f*s.f/(8*s.r))*1000;
    const cls = ra <= 3.2 ? "good" : ra <= 6.3 ? "mid" : "bad";
    const label = ra <= 3.2 ? "Fínt" : ra <= 6.3 ? "Miðlungs" : "Gróft";
    return `<tr><td>${fmt(s.f,2)}</td><td>${fmt(s.r,2)}</td><td>${fmt(ra,2)}</td><td class="${cls}">${label}</td></tr>`;
  }).join("");
}
qs("calcRaBtn").addEventListener("click", () => {
  const f = parseNum(qs("raFeed").value);
  const r = parseNum(qs("raRadius").value);
  if (![f,r].every(Number.isFinite) || r <= 0) {
    qs("raResult").textContent = "Sláðu inn gildi.";
    return;
  }
  const ra = (f*f/(8*r))*1000;
  qs("raResult").textContent = `${fmt(ra,2)} µm`;
});

/* Converter */
qs("calcInToMm").addEventListener("click", () => {
  const inch = parseInchFraction(qs("inchInput").value);
  if (!Number.isFinite(inch)) {
    qs("converterResult").textContent = "Ógilt gildi";
    qs("fractionResult").textContent = "—";
    return;
  }
  qs("converterResult").textContent = `${fmt(inch * 25.4, 3)} mm`;
  qs("fractionResult").textContent = approxFraction(inch);
});
qs("calcMmToIn").addEventListener("click", () => {
  const mm = parseNum(qs("mmInput").value);
  if (!Number.isFinite(mm)) {
    qs("converterResult").textContent = "Ógilt gildi";
    qs("fractionResult").textContent = "—";
    return;
  }
  const inch = mm / 25.4;
  qs("converterResult").textContent = `${fmt(inch, 4)} in`;
  qs("fractionResult").textContent = approxFraction(inch);
});

/* Threads */
function renderThreadTable(){
  qs("threadTable").innerHTML = threadTpis.map(tpi => {
    const pitchIn = 1 / tpi;
    const pitchMm = 25.4 / tpi;
    const depth = 0.649519 * pitchMm;
    return `<tr><td>${tpi}</td><td>${fmt(pitchIn,5)}</td><td>${fmt(pitchMm,3)}</td><td>${fmt(depth,3)}</td></tr>`;
  }).join("");
}
qs("calcTpiBtn").addEventListener("click", () => {
  const tpi = parseNum(qs("tpiInput").value);
  if (!Number.isFinite(tpi) || tpi <= 0) {
    qs("pitchInResult").textContent = "Ógilt";
    qs("pitchMmResult").textContent = "Ógilt";
    qs("threadHResult").textContent = "Ógilt";
    qs("threadDepthResult").textContent = "Ógilt";
    return;
  }
  const pitchIn = 1 / tpi;
  const pitchMm = 25.4 / tpi;
  const H = 0.866025 * pitchMm;
  const depth = 0.649519 * pitchMm;
  qs("pitchInResult").textContent = fmt(pitchIn,5);
  qs("pitchMmResult").textContent = fmt(pitchMm,3);
  qs("threadHResult").textContent = fmt(H,3);
  qs("threadDepthResult").textContent = fmt(depth,3);
});

/* Experience */
function renderExperiences(){
  const root = qs("experienceList");
  if (!state.experiences.length) {
    root.innerHTML = '<div class="exp-item"><div class="exp-title">Engar færslur</div><div class="exp-text">Bættu við fyrstu færslunni.</div></div>';
    return;
  }
  root.innerHTML = state.experiences.map((item, i) => `
    <div class="exp-item">
      <div class="exp-head">
        <div class="exp-title">${item.title}</div>
        <button class="small-btn" onclick="deleteExperience(${i})">Eyða</button>
      </div>
      <div class="exp-text">${escapeHtml(item.text)}</div>
    </div>
  `).join("");
}
function escapeHtml(text){
  return String(text)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#39;")
    .replaceAll("\n","<br>");
}
window.deleteExperience = function(i){
  state.experiences.splice(i, 1);
  saveState();
  renderExperiences();
};
qs("addExperienceBtn").addEventListener("click", () => {
  const title = qs("expTitle").value.trim() || "Ónefnd færsla";
  const text = qs("expText").value.trim();
  if (!text) return;
  state.experiences.unshift({ title, text, createdAt: Date.now() });
  saveState();
  renderExperiences();
  qs("expTitle").value = "";
  qs("expText").value = "";
});
qs("clearExperienceInputsBtn").addEventListener("click", () => {
  qs("expTitle").value = "";
  qs("expText").value = "";
});

/* Calculator */
let calcDisplay = "0";
function setCalcDisplay(v){
  calcDisplay = v || "0";
  qs("calcDisplay").textContent = calcDisplay;
}
function calcAppend(value){
  if (value === "%") {
    const n = Number(calcDisplay);
    if (Number.isFinite(n)) setCalcDisplay(String(n / 100));
    return;
  }
  if (calcDisplay === "0" && /[0-9.]/.test(value)) setCalcDisplay(value);
  else setCalcDisplay(calcDisplay + value);
}
function calcBack(){
  setCalcDisplay(calcDisplay.length <= 1 ? "0" : calcDisplay.slice(0, -1));
}
function calcEval(){
  try {
    const result = Function(`"use strict"; return (${calcDisplay})`)();
    setCalcDisplay(String(result));
  } catch {
    setCalcDisplay("Error");
  }
}
document.querySelectorAll("[data-calc]").forEach(btn => {
  btn.addEventListener("click", () => {
    const v = btn.dataset.calc;
    if (v === "clear") return setCalcDisplay("0");
    if (v === "back") return calcBack();
    if (v === "=") return calcEval();
    calcAppend(v);
  });
});

/* init */
qs("condProcess").addEventListener("change", renderConditions);
qs("condMaterial").addEventListener("change", renderConditions);
qs("drillMaterial").addEventListener("change", renderDrillTable);

refreshAllMaterialViews();
renderRaTable();
renderThreadTable();
renderExperiences();
