/* Speicher-Schnellcheck für Gewerbekunden, als epilot Custom Block.
 * Tag-Name: einklang-speicher-check
 *
 * Args im Block (alle optional):
 *   akzentfarbe   Farbe des Stadtwerks, z. B. #e2001a (Standard #1f4e79)
 *   flex          "nein" blendet die Flexerlöse aus
 *
 * Meldet per setValue: verbrauch_mwh, speicher_kwh, speicher_kw, speicher_empfohlen_kwh,
 * ersparnis_min_eur, ersparnis_max_eur, flex_eur (oder null).
 */
(() => {
const TAG = "einklang-speicher-check";
if (customElements.get(TAG)) return;

// Kennwerte, Stand 01.12.2026. Herleitung im einklang Work-OS, nicht hier.
const K = {
  // Empfohlene Speichergröße aus Potentialanalysen: kWh = a × MWh^b
  kurve: { a: 0.9556, b: 0.8453 },
  // Ersparnis je kWh Speicher und Jahr, mittlere Hälfte der Analysen mit Empfehlung
  ersparnisProKwh: [90, 160],
  // Kundenanteil an der Flexvermarktung je kW Leistung und Jahr
  flexProKw: 35,
  verbrauch: { min: 100, max: 40000, start: 2000 },
  // Speicher nur in ganzen Schränken à 250 kWh, Leistung ist die halbe Kapazität
  schrank: 250, maxKwh: 10000,
};

const fmt0 = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 });
const eur = x => fmt0.format(x) + " €";
const runde = (x, s) => Math.round(x / s) * s;
const rundeEur = x => x < 10000 ? runde(x, 500) : x < 100000 ? runde(x, 1000) : runde(x, 5000);
const speicherKwh = mwh => K.kurve.a * Math.pow(mwh, K.kurve.b);
// Immer auf den nächsten ganzen Schrank aufrunden, wie im EVU Business Case Rechner
const schraenke = kwh => Math.min(K.maxKwh, Math.max(K.schrank, Math.ceil(kwh / K.schrank - 1e-9) * K.schrank));
const fromSlider = s => { const v = K.verbrauch.min * Math.pow(K.verbrauch.max / K.verbrauch.min, s / 1000); return v < 1000 ? runde(v, 10) : runde(v, 100); };
const toSlider = v => Math.round(1000 * Math.log(v / K.verbrauch.min) / Math.log(K.verbrauch.max / K.verbrauch.min));

// Die Ersparnis im eigenen Betrieb wächst nur bis zur passenden Größe aus der Kurve,
// darüber bringt mehr Speicher vor allem Flexerlöse. Flex wächst mit der Leistung.
function rechne(mwh, kwhGewaehlt, mitFlex) {
  const kwhPassend = speicherKwh(mwh);
  const empfohlen = schraenke(kwhPassend);
  const kwh = kwhGewaehlt ?? empfohlen;
  const kw = kwh / 2;
  const wirksam = Math.min(kwh, kwhPassend);
  return {
    verbrauch_mwh: mwh,
    speicher_kwh: kwh,
    speicher_kw: kw,
    speicher_empfohlen_kwh: empfohlen,
    ersparnis_min_eur: rundeEur(wirksam * K.ersparnisProKwh[0]),
    ersparnis_max_eur: rundeEur(wirksam * K.ersparnisProKwh[1]),
    flex_eur: mitFlex ? rundeEur(kw * K.flexProKw) : null,
  };
}

const CSS = `
:host { display: block; container: check / inline-size; font-family: inherit; color: #1f2328;
  --akzent: #1f4e79; --linie: #dfe3e8; --leise: #5f6670; --flaeche: #f5f7f9; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
.feld { display: grid; gap: 8px; }
label { font-weight: 600; font-size: 15px; }
.eingabe { display: flex; align-items: baseline; gap: 8px; }
.eingabe input[type=text] { width: 8.5em; font: inherit; font-size: 22px; font-weight: 600; padding: 6px 10px;
  border: 1px solid var(--linie); border-radius: 8px; font-variant-numeric: tabular-nums; }
.eingabe input[type=text]:focus { outline: 2px solid var(--akzent); outline-offset: 1px; }
.einheit { color: var(--leise); }
input[type=range] { width: 100%; accent-color: var(--akzent); margin: 4px 0 0; }
.enden { display: flex; justify-content: space-between; font-size: 12px; color: var(--leise); }
.hilfe { font-size: 13px; color: var(--leise); margin: 0; }
.speicher { margin-top: 18px; }
.eingabe input[type=number] { width: 6.5em; font: inherit; font-size: 22px; font-weight: 600; padding: 6px 10px; text-align: center;
  border: 1px solid var(--linie); border-radius: 8px; font-variant-numeric: tabular-nums; -moz-appearance: textfield; }
.eingabe input[type=number]::-webkit-inner-spin-button, .eingabe input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
.eingabe input[type=number]:focus { outline: 2px solid var(--akzent); outline-offset: 1px; }
.schritt { width: 40px; height: 40px; border-radius: 8px; border: 1px solid var(--linie); background: #fff; font: inherit; font-size: 20px;
  line-height: 1; cursor: pointer; color: var(--akzent); }
.schritt:disabled { color: var(--linie); cursor: default; }
.schritt:focus-visible { outline: 2px solid var(--akzent); outline-offset: 1px; }
.link { border: 0; background: none; padding: 0; font: inherit; font-size: 13px; color: var(--akzent); text-decoration: underline; cursor: pointer; justify-self: start; }
.ergebnis { margin-top: 20px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.kachel { background: var(--flaeche); border-radius: 10px; padding: 14px; }
.kachel .titel { font-size: 13px; color: var(--leise); margin: 0 0 6px; }
.kachel .wert { font-size: 20px; font-weight: 700; line-height: 1.25; margin: 0; font-variant-numeric: tabular-nums; }
.kachel .wert.haupt { color: var(--akzent); }
.kachel .unter { font-size: 12px; color: var(--leise); margin: 6px 0 0; }
.hinweis { margin: 16px 0 0; padding: 12px 14px; border: 1px solid var(--linie); border-radius: 10px; font-size: 14px; }
.hinweis strong { display: block; margin-bottom: 2px; }
.fuss { margin: 12px 0 0; font-size: 11px; color: var(--leise); }
.fehler { margin: 10px 0 0; color: #b3261e; font-size: 13px; }
@container check (max-width: 520px) {
  .ergebnis { grid-template-columns: 1fr; }
  .ergebnis { gap: 8px; }
  .kachel .titel { margin-bottom: 2px; }
}
`;

const MARKUP = `
<div class="feld">
  <label for="mwh">Ihr Stromverbrauch pro Jahr</label>
  <div class="eingabe"><input id="mwh" type="text" inputmode="decimal" autocomplete="off"><span class="einheit">MWh</span></div>
  <input id="regler" type="range" min="0" max="1000" step="1" aria-label="Stromverbrauch pro Jahr">
  <div class="enden"><span>100 MWh</span><span>40.000 MWh</span></div>
  <p class="hilfe">Steht auf Ihrer Jahresabrechnung. 1 MWh sind 1.000 kWh.</p>
</div>
<div class="feld speicher">
  <label for="kwh">Speichergröße</label>
  <div class="eingabe">
    <button type="button" class="schritt" id="minus" aria-label="250 kWh weniger">−</button>
    <input id="kwh" type="number" inputmode="numeric" min="250" max="10000" step="250">
    <button type="button" class="schritt" id="plus" aria-label="250 kWh mehr">+</button>
    <span class="einheit">kWh</span>
  </div>
  <p class="hilfe" id="kwh-hilfe"></p>
  <button type="button" class="link" id="kwh-reset" hidden></button>
</div>
<div class="ergebnis" aria-live="polite">
  <div class="kachel"><p class="titel">Mögliche Ersparnis pro Jahr</p><p class="wert haupt" id="ersparnis">–</p><p class="unter" id="ersparnis-u">vor allem durch weniger Lastspitzen und günstigere Einkaufszeiten</p></div>
  <div class="kachel" id="flex-kachel"><p class="titel">Dazu Erlöse aus Flexibilität</p><p class="wert" id="flex">–</p><p class="unter">pro Jahr, wenn der Speicher am Strommarkt mitarbeitet</p></div>
</div>
<p class="hinweis"><strong>Ob sich ein Speicher für Sie lohnt, zeigt Ihr Lastgang.</strong>
Die Werte sind typische Spannen aus vergleichbaren Betrieben. Wo sich ein Speicher lohnt, hat er sich meist nach 3 bis 5 Jahren bezahlt gemacht. Mit Ihrem Lastgang rechnen wir es für Ihren Standort genau durch, kostenlos.</p>
<p class="fehler" role="alert" hidden></p>
<p class="fuss">Schätzung, ohne Gewähr. Technologie: einklang</p>
`;

function parse(v) {
  if (v == null || v === "") return undefined;
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch { return v; }
}

// Args kommen je nach Weg als Objekt, als Liste von {key, value} oder als JSON-Text.
function argsAlsObjekt(a) {
  a = parse(a);
  if (!a || typeof a !== "object") return {};
  if (Array.isArray(a)) return Object.fromEntries(a.filter(x => x && x.key != null).map(x => [String(x.key).trim().toLowerCase(), x.value]));
  return Object.fromEntries(Object.entries(a).map(([k, v]) => [k.trim().toLowerCase(), v]));
}

const PROPS = ["setValue", "value", "args", "required", "errors"];

class SpeicherCheck extends HTMLElement {
  static get observedAttributes() { return ["value", "args", "required", "errors"]; }
  constructor() { super(); this._p = {}; this._last = null; this._timer = null; }

  // epilot reicht die Props herein, als Property oder als Attribut.
  set setValue(fn) { this._p.setValue = fn; if (typeof fn === "function" && this._last) this._flush(); }
  get setValue() { return this._p.setValue; }
  set value(v) { this._p.value = parse(v); }
  get value() { return this._p.value; }
  set args(v) { this._p.args = argsAlsObjekt(v); if (this.shadowRoot) this._render(); }
  get args() { return this._p.args; }
  set required(v) { this._p.required = v === true || v === "" || v === "true"; }
  get required() { return this._p.required; }
  set errors(v) { this._p.errors = v; this._fehler(); }
  get errors() { return this._p.errors; }
  attributeChangedCallback(name, _a, neu) { this[name] = neu; }

  connectedCallback() {
    if (this.shadowRoot) return;
    for (const k of PROPS) if (Object.prototype.hasOwnProperty.call(this, k)) { const v = this[k]; delete this[k]; this[k] = v; }
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${CSS}</style>${MARKUP}`;
    this._el = id => root.getElementById(id);

    const v0 = this._p.value && typeof this._p.value === "object" ? this._p.value : null;
    this._mwh = v0 && v0.verbrauch_mwh >= K.verbrauch.min ? Math.min(K.verbrauch.max, v0.verbrauch_mwh) : K.verbrauch.start;
    // Eigene Wahl nur merken, wenn sie von der Empfehlung abweicht
    this._kwh = v0 && v0.speicher_kwh && v0.speicher_kwh !== schraenke(speicherKwh(this._mwh)) ? schraenke(v0.speicher_kwh) : null;

    const feld = this._el("mwh"), regler = this._el("regler");
    feld.value = fmt0.format(this._mwh);
    regler.value = toSlider(this._mwh);
    feld.addEventListener("input", () => {
      const v = parseFloat(feld.value.replace(/\./g, "").replace(",", "."));
      if (v >= K.verbrauch.min) { this._mwh = Math.min(K.verbrauch.max, v); regler.value = toSlider(this._mwh); this._render(); }
    });
    feld.addEventListener("change", () => { feld.value = fmt0.format(this._mwh); });
    regler.addEventListener("input", () => { this._mwh = fromSlider(+regler.value); feld.value = fmt0.format(this._mwh); this._render(); });

    const kwhFeld = this._el("kwh");
    const setzeKwh = v => { const e = schraenke(speicherKwh(this._mwh)); v = schraenke(v); this._kwh = v === e ? null : v; this._render(); };
    kwhFeld.addEventListener("change", () => { const v = +kwhFeld.value; if (v > 0) setzeKwh(v); else this._render(); });
    kwhFeld.addEventListener("input", () => { const v = +kwhFeld.value; if (v >= K.schrank && v <= K.maxKwh && v % K.schrank === 0) setzeKwh(v); });
    this._el("minus").addEventListener("click", () => setzeKwh(this._aktKwh - K.schrank));
    this._el("plus").addEventListener("click", () => setzeKwh(this._aktKwh + K.schrank));
    this._el("kwh-reset").addEventListener("click", () => { this._kwh = null; this._render(); });

    this._render();
    this._fehler();
  }

  _render() {
    if (!this.shadowRoot || this._mwh == null) return;
    const a = this._p.args || {};
    const farbe = typeof a.akzentfarbe === "string" && /^#[0-9a-f]{3,8}$|^[a-z]+$/i.test(a.akzentfarbe.trim()) ? a.akzentfarbe.trim() : "";
    this.style.setProperty("--akzent", farbe || "#1f4e79");
    const mitFlex = String(a.flex ?? "ja").trim().toLowerCase() !== "nein";

    const r = rechne(this._mwh, this._kwh, mitFlex);
    this._aktKwh = r.speicher_kwh;
    const kwhFeld = this._el("kwh");
    if (this.shadowRoot.activeElement !== kwhFeld) kwhFeld.value = r.speicher_kwh;
    this._el("minus").disabled = r.speicher_kwh <= K.schrank;
    this._el("plus").disabled = r.speicher_kwh >= K.maxKwh;
    const eigen = this._kwh != null;
    this._el("kwh-hilfe").textContent = fmt0.format(r.speicher_kw) + " kW Leistung · " +
      (eigen ? "Empfehlung für Ihren Verbrauch: " + fmt0.format(r.speicher_empfohlen_kwh) + " kWh" : "empfohlen für Ihren Verbrauch");
    const reset = this._el("kwh-reset");
    reset.hidden = !eigen;
    reset.textContent = "Empfehlung übernehmen";
    this._el("ersparnis-u").textContent = r.speicher_kwh > r.speicher_empfohlen_kwh
      ? "mehr Speicher als empfohlen erhöht vor allem die Flexerlöse"
      : "vor allem durch weniger Lastspitzen und günstigere Einkaufszeiten";
    this._el("ersparnis").textContent = fmt0.format(r.ersparnis_min_eur) + "–" + eur(r.ersparnis_max_eur);
    this._el("flex-kachel").hidden = !mitFlex;
    if (mitFlex) this._el("flex").textContent = "ca. " + eur(r.flex_eur);
    this._report(r);
  }

  _report(v) {
    this._last = v;
    this.dispatchEvent(new CustomEvent("einklang-change", { detail: v, bubbles: true, composed: true }));
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this._flush(), 250);
  }

  _flush() {
    clearTimeout(this._timer);
    if (typeof this._p.setValue === "function" && this._last) this._p.setValue(this._last);
  }

  _fehler() {
    const p = this.shadowRoot && this.shadowRoot.querySelector(".fehler");
    if (!p) return;
    const e = this._p.errors;
    p.hidden = !e; p.textContent = e ? String(e) : "";
  }
}

customElements.define(TAG, SpeicherCheck);
})();
