const pptxgen = require("pptxgenjs");
const fs = require("fs");
const { applyTheme } = require("/root/.claude/skills/synced/333ef5a4-e2b8-4665-9371-6f3ad5631c65_d3165cec-58c0-45a8-83aa-21fb52890a8f/pptx/scripts/apply_theme.js");

const RES = "/home/user/ActivityRecognitionApp/ml/results/";
const base = JSON.parse(fs.readFileSync(RES + "baseline_summary.json", "utf8"));
const seg = JSON.parse(fs.readFileSync(RES + "segmentation_summary.json", "utf8"));
const tl = JSON.parse(fs.readFileSync(RES + "segmentation_timeline.json", "utf8"));
const OUT = process.argv[2] || "deck.pptx";

// Paleta z prezentacji z zadania 1
const K = {
  dark: "0F1B2D", darkCard: "17283F", darkBorder: "2A3E5A", darkText: "F3F1EA", darkSub: "C5D0DE", mint: "5FD3C2",
  bg: "F6F5F0", card: "FDFCF9", border: "DAD8CF", ink: "1B2433", body: "3B4756", muted: "5B6573",
  teal: "0B7A6E", tealDark: "0B5E55", tealLight: "D5EAE5", sand: "ECEAE2",
  gray: "B8B5AA", slate: "9FB3C8", tealMid: "5FA89E", rest: "C9C6BC",
};
const FONT = "IBM Plex Sans";
const THEME = {
  name: "Monitorowanie aktywnosci", headFontFace: FONT, bodyFontFace: FONT,
  colors: { dk1: K.ink, lt1: "FFFFFF", dk2: K.dark, lt2: K.bg, accent1: K.teal, accent2: K.mint, accent3: K.tealDark,
    accent4: K.slate, accent5: K.muted, accent6: K.gray, hlink: K.teal, folHlink: K.tealDark },
};
const fmt = (v, d = 1) => v.toFixed(d).replace(".", ",");

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
pres.author = "Uladzislau Tsitavets";
pres.title = "Monitorowanie aktywności fizycznej na smartfonie – wyniki realizacji pracy";

const M = 0.89, W = 13.333 - 2 * M; // marginesy jak w zadaniu 1
const NUM = { x: 11.6, y: 6.82, w: 0.85, h: 0.26, fontFace: FONT, fontSize: 12, color: K.muted, align: "right" };

pres.defineSlideMaster({
  title: "TYTUL", background: { color: K.dark },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 2.1, w: W, h: 1.5, fontFace: FONT, fontSize: 44, bold: true, color: K.darkText, valign: "bottom", margin: 0, align: "left" }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 3.8, w: W, h: 0.5, fontFace: FONT, fontSize: 20, color: K.darkSub, margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "JASNY", background: { color: K.bg },
  objects: [{ placeholder: { options: { name: "title", type: "title", x: M, y: 0.7, w: W, h: 0.6, fontFace: FONT, fontSize: 30, bold: true, color: K.ink, valign: "middle", margin: 0, align: "left" }, text: "" } }],
  slideNumber: { ...NUM },
});
pres.defineSlideMaster({
  title: "CIEMNY", background: { color: K.dark },
  objects: [{ placeholder: { options: { name: "title", type: "title", x: M, y: 1.0, w: W, h: 0.6, fontFace: FONT, fontSize: 30, bold: true, color: K.darkText, valign: "middle", margin: 0, align: "left" }, text: "" } }],
  slideNumber: { ...NUM, color: K.darkSub },
});

// ---------- pomocnicze ----------
let section = null;
function slide(master, title, notes) {
  const s = pres.addSlide({ masterName: master, sectionTitle: section });
  if (title) s.addText(title, { placeholder: "title" });
  if (notes) s.addNotes(notes);
  return s;
}
function sec(t) { section = t; pres.addSection({ title: t }); }
function txt(s, text, o) { s.addText(text, { isTextBox: true, fontFace: FONT, margin: 0, valign: "top", color: K.body, fontSize: 16, ...o }); }
function card(s, x, y, w, h, o = {}) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08,
    fill: { color: o.dark ? K.darkCard : (o.fill || K.card) },
    line: { color: o.dark ? K.darkBorder : (o.line || K.border), width: 1, dashType: o.dash ? "dash" : "solid" }, objectName: o.name });
}
function source(s, t, dark) { txt(s, t, { x: M, y: 6.82, w: 10, h: 0.26, fontSize: 12, color: dark ? K.darkSub : K.muted }); }
function chip(s, x, y, label, kind) {
  const st = { done: [K.teal, "FFFFFF"], wip: [K.tealLight, K.tealDark], plan: [K.sand, K.muted] }[kind];
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 1.55, h: 0.32, rectRadius: 0.16, fill: { color: st[0] }, line: { color: st[0] } });
  txt(s, label, { x, y, w: 1.55, h: 0.32, fontSize: 12, bold: true, color: st[1], align: "center", valign: "middle" });
}
function arrow(s, x1, y1, x2, y2, color = K.muted, dash) {
  s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
    flipH: x2 < x1, flipV: y2 < y1, line: { color, width: 1.5, endArrowType: "triangle", dashType: dash ? "dash" : "solid" } });
}

// ================= 1. Tytuł =================
sec("Wstęp");
{
  const s = slide("TYTUL", null,
    "[0:30] Dzień dobry. Przedstawię wyniki realizacji mojej pracy inżynierskiej: aplikacji, która wykrywa typ aktywności fizycznej użytkownika oraz zakres czasowy jej wykonywania. Na poprzedniej prezentacji pokazałem stan wiedzy i decyzje projektowe. Dziś pokażę, co już działa: aplikację do zbierania danych, pierwszy model bazowy na publicznym zbiorze WISDM i podejście do segmentacji aktywności w czasie.");
  s.addText("Monitorowanie aktywności fizycznej na smartfonie", { placeholder: "title" });
  s.addText("Wyniki realizacji pracy: aplikacja, model bazowy i segmentacja aktywności", { placeholder: "body" });
  txt(s, "Autor: Uladzislau Tsitavets · Politechnika Warszawska · Wydział Elektroniki i Technik Informacyjnych", { x: M, y: 6.3, w: W, h: 0.3, fontSize: 14, color: K.darkSub });
  txt(s, "Promotor: dr inż. Marcin Kołakowski", { x: M, y: 6.7, w: W, h: 0.3, fontSize: 14, color: K.darkSub });
}

// ================= 2. Cel i etapy =================
{
  const s = slide("JASNY", "Cel pracy i stan realizacji",
    "[0:45] Cel pracy się nie zmienił: aplikacja ma wykrywać typ aktywności i zakres czasowy jej wykonywania, żeby monitorować postępy w treningu i czas spędzany na sporcie. Praca ma trzy etapy. Pierwszy, czyli aplikacja i zbieranie danych, jest zrealizowany. Drugi jest w toku: mam model bazowy i symulację segmentacji, brakuje historii aktywności i modelu docelowego. Trzeci, czyli wdrożenie modelu na telefonie i testy z użytkownikami, jest zaplanowany.");
  txt(s, "Aplikacja wykrywa typ aktywności fizycznej i zakres czasowy jej wykonywania, aby monitorować postępy w treningu i czas spędzany na sporcie.",
    { x: M, y: 1.55, w: W, h: 0.75, fontSize: 18, color: K.body });
  const cols = [
    ["ETAP 1", "Aplikacja i dane", "done", "Zrealizowany", ["Aplikacja Android do nagrywania akcelerometru z etykietą", "Serwer FastAPI: konta, tokeny JWT, zapis nagrań"]],
    ["ETAP 2", "Model i historia", "wip", "W toku", ["Model bazowy na zbiorze WISDM", "Symulacja segmentacji w czasie", "Do zrobienia: historia, statystyki, model CNN"]],
    ["ETAP 3", "Wdrożenie i testy", "plan", "Planowany", ["Model TensorFlow Lite na telefonie", "Tryb uśpienia i aktywny w tle", "Testy z udziałem kilku użytkowników"]],
  ];
  const cw = (W - 2 * 0.3) / 3;
  cols.forEach(([tag, name, kind, label, items], i) => {
    const x = M + i * (cw + 0.3), y = 2.6, h = 3.7;
    card(s, x, y, cw, h);
    txt(s, tag, { x: x + 0.3, y: y + 0.3, w: 1.5, h: 0.3, fontSize: 12, bold: true, color: K.teal });
    chip(s, x + cw - 1.85, y + 0.28, label, kind);
    txt(s, name, { x: x + 0.3, y: y + 0.75, w: cw - 0.6, h: 0.45, fontSize: 20, bold: true, color: K.ink });
    txt(s, items.map((t, j) => ({ text: t, options: { bullet: { indent: 14 }, breakLine: j < items.length - 1 } })),
      { x: x + 0.3, y: y + 1.35, w: cw - 0.6, h: h - 1.6, fontSize: 15, paraSpaceAfter: 8 });
  });
}

// ================= 3. Wymagania i ograniczenia =================
{
  const s = slide("JASNY", "Wymagania i ograniczenia",
    "[0:40] Wymagania wynikają z tematu: rozpoznanie typu aktywności, wyznaczenie jej początku i końca, historia na serwerze, model z Pythona wdrożony w aplikacji i testy z kilkoma użytkownikami. Ograniczenia przyjąłem po poprzedniej prezentacji: telefon w kieszeni spodni, na razie tylko akcelerometr, model działa na telefonie, a monitoring ma być ciągły przy ograniczonej baterii. Do tego w testach będzie niewiele osób, co wpływa na sposób oceny modelu.");
  const blocks = [
    ["Wymagania z tematu pracy", [
      ["Typ aktywności", "schody, chód, spoczynek, bieg, rower"],
      ["Zakres czasowy", "początek, koniec i czas trwania sesji"],
      ["Historia na serwerze", "przechowywanie i analiza aktywności"],
      ["Model w Pythonie", "wdrożony w aplikacji, testy z kilkoma osobami"]]],
    ["Ograniczenia i założenia", [
      ["Telefon w kieszeni spodni", "jedno, ustalone położenie urządzenia"],
      ["Tylko akcelerometr", "żyroskop ewentualnie jako późniejszy eksperyment"],
      ["Model na telefonie", "działanie bez sieci, mały rozmiar, niskie opóźnienie"],
      ["Ciągły monitoring", "ograniczona bateria, niewielu użytkowników testowych"]]],
  ];
  const cw = (W - 0.3) / 2;
  blocks.forEach(([head, rows], i) => {
    const x = M + i * (cw + 0.3), y = 1.6, h = 4.9;
    card(s, x, y, cw, h, { fill: i ? K.tealLight : K.card, line: i ? K.tealLight : K.border });
    txt(s, head, { x: x + 0.35, y: y + 0.3, w: cw - 0.7, h: 0.4, fontSize: 20, bold: true, color: i ? K.tealDark : K.ink });
    rows.forEach(([t, d], j) => {
      const ry = y + 1.0 + j * 0.95;
      s.addShape(pres.shapes.OVAL, { x: x + 0.35, y: ry + 0.04, w: 0.42, h: 0.42, fill: { color: i ? K.tealDark : K.teal }, line: { color: i ? K.tealDark : K.teal } });
      txt(s, String(j + 1), { x: x + 0.35, y: ry + 0.04, w: 0.42, h: 0.42, fontSize: 14, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
      txt(s, t, { x: x + 0.95, y: ry, w: cw - 1.3, h: 0.32, fontSize: 16, bold: true, color: K.ink });
      txt(s, d, { x: x + 0.95, y: ry + 0.34, w: cw - 1.3, h: 0.32, fontSize: 15, color: K.body });
    });
  });
}

// ================= 4. Architektura =================
sec("Rozwiązanie");
{
  const s = slide("JASNY", "Architektura systemu i technologie",
    "[1:00] System ma trzy części. Aplikacja na Androida w Kotlinie, z interfejsem w Jetpack Compose, wstrzykiwaniem zależności Hilt i komunikacją Retrofit. Łączy się przez HTTPS z serwerem FastAPI, który uwierzytelnia użytkownika tokenami JWT i waliduje dane biblioteką Pydantic. Dane trafiają do bazy SQLite: konta, tokeny odświeżania, aktywności i nagrania z czujnika. Czwarta część to potok uczenia maszynowego w Pythonie: dziś scikit-learn, docelowo TensorFlow i eksport do TensorFlow Lite. Elementy z przerywaną ramką są zaplanowane: model na telefonie i usługa działająca w tle.");
  const y0 = 1.65, bh = 2.75;
  const boxes = [
    { x: M, w: 3.75, head: "Aplikacja Android", sub: "Kotlin · Jetpack Compose · Hilt · Retrofit",
      items: [["Logowanie i tokeny (DataStore)", 0], ["Nagrywanie akcelerometru z etykietą", 0], ["Model TFLite na telefonie", 1], ["Usługa w tle: uśpienie i aktywność", 1]] },
    { x: M + 4.4, w: 3.4, head: "Serwer FastAPI", sub: "Python · Pydantic · JWT",
      items: [["/register, /login, /token/refresh", 0], ["/data: aktywności użytkownika", 0], ["/data/sensor: nagrania z etykietą", 0], ["Statystyki i historia", 1]] },
    { x: M + 8.45, w: 3.1, head: "Baza SQLite", sub: "dane użytkowników",
      items: [["users, refresh_tokens", 0], ["activity: typ, start, stop", 0], ["sensor_windows: próbki x, y, z", 0]] },
  ];
  boxes.forEach((b) => {
    card(s, b.x, y0, b.w, bh);
    txt(s, b.head, { x: b.x + 0.25, y: y0 + 0.22, w: b.w - 0.5, h: 0.35, fontSize: 18, bold: true, color: K.ink });
    txt(s, b.sub, { x: b.x + 0.25, y: y0 + 0.6, w: b.w - 0.5, h: 0.3, fontSize: 12, color: K.teal, bold: true });
    b.items.forEach(([t, planned], j) => {
      const iy = y0 + 1.0 + j * 0.42;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: b.x + 0.2, y: iy, w: b.w - 0.4, h: 0.34, rectRadius: 0.05,
        fill: { color: planned ? K.card : K.tealLight }, line: { color: planned ? K.muted : K.tealLight, width: 1, dashType: planned ? "dash" : "solid" } });
      txt(s, t, { x: b.x + 0.32, y: iy, w: b.w - 0.64, h: 0.34, fontSize: 12, color: planned ? K.muted : K.tealDark, valign: "middle" });
    });
  });
  // strzałki między blokami
  arrow(s, M + 3.75, y0 + 1.2, M + 4.4, y0 + 1.2, K.teal);
  arrow(s, M + 4.4, y0 + 1.7, M + 3.75, y0 + 1.7, K.teal);
  txt(s, "HTTPS\nJWT", { x: M + 3.75, y: y0 + 1.95, w: 0.65, h: 0.5, fontSize: 11, color: K.muted, align: "center" });
  arrow(s, M + 7.8, y0 + 1.45, M + 8.45, y0 + 1.45, K.teal);
  // potok ML
  const my = 5.0, mh = 1.4;
  card(s, M, my, W, mh, { fill: K.tealLight, line: K.tealLight });
  txt(s, "Potok uczenia maszynowego (Python)", { x: M + 0.3, y: my + 0.2, w: 4.2, h: 0.35, fontSize: 16, bold: true, color: K.tealDark });
  txt(s, "pandas · NumPy · scikit-learn; docelowo TensorFlow → TensorFlow Lite", { x: M + 0.3, y: my + 0.6, w: 4.6, h: 0.6, fontSize: 13, color: K.tealDark });
  const steps = ["Dane: WISDM i własne nagrania", "Okna, cechy, trening", "Ocena po osobach", "Eksport modelu .tflite"];
  const sw = 1.45, sx0 = M + 4.95;
  steps.forEach((t, j) => {
    const sx = sx0 + j * (sw + 0.22);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: sx, y: my + 0.3, w: sw, h: 0.8, rectRadius: 0.06, fill: { color: K.card },
      line: { color: j === 3 ? K.muted : K.card, width: 1, dashType: j === 3 ? "dash" : "solid" } });
    txt(s, t, { x: sx + 0.08, y: my + 0.3, w: sw - 0.16, h: 0.8, fontSize: 12, color: j === 3 ? K.muted : K.ink, align: "center", valign: "middle" });
    if (j < 3) arrow(s, sx + sw, my + 0.7, sx + sw + 0.22, my + 0.7, K.tealDark);
  });
  arrow(s, M + 1.85, my, M + 1.85, y0 + bh, K.tealDark, true);
  txt(s, "model na telefon", { x: M + 1.95, y: y0 + bh + 0.12, w: 1.8, h: 0.3, fontSize: 11, color: K.tealDark });
  arrow(s, M + 9.9, y0 + bh, M + 9.9, my, K.tealDark, true);
  txt(s, "dane do treningu", { x: M + 10.0, y: y0 + bh + 0.12, w: 1.8, h: 0.3, fontSize: 11, color: K.tealDark });
  source(s, "Ramka przerywana: element zaplanowany. Kod: repozytorium ActivityRecognitionApp");
}

// ================= 5. Aplikacja – etap 1 =================
{
  const s = slide("JASNY", "Etap 1: aplikacja do zbierania danych",
    "[1:00] Pierwszy etap jest gotowy. Użytkownik loguje się w aplikacji, wybiera etykietę aktywności, na przykład bieg, i uruchamia nagrywanie. Aplikacja czyta akcelerometr z częstotliwością około 50 herców, a po zatrzymaniu wysyła całe nagranie z etykietą do serwera. Serwer sprawdza token, waliduje dane i zapisuje je w tabeli sensor_windows. Tokeny dostępu są ważne 15 minut, a tokeny odświeżania 7 dni i są wymieniane przy każdym użyciu. Przed zbieraniem danych od innych osób muszę poprawić dwie rzeczy: znacznik czasu ma pochodzić z czujnika, a nie z zegara systemowego, i próbkowanie trzeba ujednolicić do 20 herców, jak w zbiorze WISDM.");
  const steps = [
    ["Logowanie", "konto i token JWT, automatyczne odświeżanie"],
    ["Wybór etykiety", "chód, bieg, rower, siedzenie, stanie, inne"],
    ["Nagrywanie", "akcelerometr x, y, z ze znacznikiem czasu"],
    ["Wysyłka", "POST /data/sensor: etykieta i lista próbek"],
    ["Zapis", "tabela sensor_windows, eksport do Pythona"],
  ];
  const lx = M, lw = 6.9, y0 = 1.6, rh = 0.9;
  steps.forEach(([t, d], j) => {
    const y = y0 + j * (rh + 0.12);
    card(s, lx, y, lw, rh);
    s.addShape(pres.shapes.OVAL, { x: lx + 0.25, y: y + 0.2, w: 0.5, h: 0.5, fill: { color: K.teal }, line: { color: K.teal } });
    txt(s, String(j + 1), { x: lx + 0.25, y: y + 0.2, w: 0.5, h: 0.5, fontSize: 16, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
    txt(s, t, { x: lx + 1.0, y: y + 0.12, w: 2.0, h: 0.66, fontSize: 17, bold: true, color: K.ink, valign: "middle" });
    txt(s, d, { x: lx + 3.0, y: y + 0.12, w: lw - 3.2, h: 0.66, fontSize: 15, color: K.body, valign: "middle" });
  });
  const rx = M + lw + 0.4, rw = W - lw - 0.4;
  const stats = [["~50 Hz", "próbkowanie akcelerometru (SENSOR_DELAY_GAME)"], ["15 min / 7 dni", "ważność tokenu dostępu / odświeżania"]];
  stats.forEach(([v, l], j) => {
    const y = y0 + j * 1.42;
    card(s, rx, y, rw, 1.3);
    txt(s, v, { x: rx + 0.3, y: y + 0.15, w: rw - 0.6, h: 0.6, fontSize: 30, bold: true, color: K.teal });
    txt(s, l, { x: rx + 0.3, y: y + 0.78, w: rw - 0.6, h: 0.4, fontSize: 13, color: K.body });
  });
  const ty = y0 + 2.84, th = 5 * (rh + 0.12) - 0.12 - 2.84;
  card(s, rx, ty, rw, th, { fill: K.tealLight, line: K.tealLight });
  txt(s, "Do poprawy przed nagraniami", { x: rx + 0.3, y: ty + 0.2, w: rw - 0.6, h: 0.35, fontSize: 15, bold: true, color: K.tealDark });
  txt(s, [
    { text: "Znacznik czasu z czujnika (event.timestamp)", options: { bullet: { indent: 14 }, breakLine: true } },
    { text: "Stałe 20 Hz, jak w WISDM", options: { bullet: { indent: 14 }, breakLine: true } },
    { text: "Etykiety zgodne z klasami docelowymi", options: { bullet: { indent: 14 } } },
  ], { x: rx + 0.3, y: ty + 0.62, w: rw - 0.6, h: th - 0.75, fontSize: 14, color: K.tealDark, paraSpaceAfter: 4 });
}

// ================= 6. Podejście do segmentacji =================
{
  const s = slide("JASNY", "Podejście do segmentacji aktywności w czasie",
    "[1:15] Temat wymaga nie tylko rozpoznania typu aktywności, ale też jej zakresu czasowego, czyli segmentacji. Zaproponowałem dwa poziomy. Pierwszy to automat stanów oszczędzający energię: w trybie uśpienia działa tylko czujnik znaczącego ruchu, a po wykryciu ruchu włącza się akcelerometr i model. Gdy przez 10 sekund odchylenie standardowe modułu przyspieszenia jest niskie, aplikacja wraca do uśpienia. Drugi poziom to potok w trybie aktywnym: co sekundę klasyfikuję okno pięciosekundowe, wygładzam wyniki filtrem modalnym z dziewięciu kolejnych predykcji, a następnie scalam je w sesje i usuwam sesje krótsze niż 15 sekund. Wynikiem są sesje z typem, początkiem i końcem, które trafiają do tabeli activity.");
  // automat stanów
  const y = 1.6, bw = 3.3, bh = 1.35;
  const sx = M, ax = M + W - bw;
  card(s, sx, y, bw, bh, { fill: K.sand, line: K.sand });
  txt(s, "SLEEP", { x: sx + 0.3, y: y + 0.2, w: bw - 0.6, h: 0.35, fontSize: 18, bold: true, color: K.ink });
  txt(s, "tylko czujnik znaczącego ruchu; brak modelu", { x: sx + 0.3, y: y + 0.6, w: bw - 0.6, h: 0.6, fontSize: 13, color: K.body });
  card(s, ax, y, bw, bh, { fill: K.teal, line: K.teal });
  txt(s, "ACTIVE", { x: ax + 0.3, y: y + 0.2, w: bw - 0.6, h: 0.35, fontSize: 18, bold: true, color: "FFFFFF" });
  txt(s, "akcelerometr 20 Hz i klasyfikacja co 1 s", { x: ax + 0.3, y: y + 0.6, w: bw - 0.6, h: 0.6, fontSize: 13, color: "FFFFFF" });
  arrow(s, sx + bw, y + 0.42, ax, y + 0.42, K.teal);
  txt(s, "wykryto ruch (odch. std |a| > 1,0 m/s²)", { x: sx + bw, y: y + 0.05, w: ax - sx - bw, h: 0.3, fontSize: 13, color: K.ink, align: "center" });
  arrow(s, ax, y + 0.95, sx + bw, y + 0.95, K.muted);
  txt(s, "10 s bezruchu (odch. std |a| < 0,6 m/s²)", { x: sx + bw, y: y + 1.02, w: ax - sx - bw, h: 0.3, fontSize: 13, color: K.ink, align: "center" });
  // potok
  const py = 3.45;
  txt(s, "Potok w trybie ACTIVE", { x: M, y: py, w: 5, h: 0.35, fontSize: 16, bold: true, color: K.ink });
  const steps = [["Okno 5 s", "krok 1 s, x, y, z"], ["Klasyfikacja", "Random Forest, docelowo CNN"], ["Filtr modalny", "głosowanie z 9 predykcji"], ["Scalanie w sesje", "usuwanie sesji < 15 s"], ["Zapis sesji", "typ, start, stop → activity"]];
  const sw = (W - 4 * 0.3) / 5;
  steps.forEach(([t, d], j) => {
    const x = M + j * (sw + 0.3);
    card(s, x, py + 0.5, sw, 1.35);
    txt(s, String(j + 1), { x: x + 0.2, y: py + 0.62, w: 0.4, h: 0.3, fontSize: 13, bold: true, color: K.teal });
    txt(s, t, { x: x + 0.2, y: py + 0.9, w: sw - 0.4, h: 0.35, fontSize: 15, bold: true, color: K.ink });
    txt(s, d, { x: x + 0.2, y: py + 1.27, w: sw - 0.4, h: 0.5, fontSize: 12, color: K.body });
    if (j < 4) arrow(s, x + sw, py + 1.17, x + sw + 0.3, py + 1.17, K.teal);
  });
  // decyzja
  const dy = 5.65;
  card(s, M, dy, W, 0.85, { fill: K.tealLight, line: K.tealLight });
  txt(s, [{ text: "Wynik: ", options: { bold: true } }, { text: "sesje aktywności z typem, początkiem i końcem. Parametry dobrane na danych WISDM; do weryfikacji na własnych nagraniach." }],
    { x: M + 0.3, y: dy, w: W - 0.6, h: 0.85, fontSize: 15, color: K.tealDark, valign: "middle" });
  source(s, "Android Developers: Motion sensors (TYPE_SIGNIFICANT_MOTION); parametry: ml/segmentation_demo.py");
}

// ================= 7. Metoda eksperymentu =================
sec("Wyniki");
{
  const s = slide("JASNY", "Model bazowy: zbiór WISDM i metoda oceny",
    "[0:45] Zanim zbiorę własne dane, sprawdziłem podejście na zbiorze WISDM wersji 1.1. To 36 osób, telefon w przedniej kieszeni spodni i sam akcelerometr z częstotliwością 20 herców, czyli dokładnie nasze założenia. Sygnał podzieliłem na okna 10-sekundowe, jak w artykule Kwapisza. Porównałem dwa zestawy cech: 43 cechy z artykułu oraz zestaw rozszerzony o moduł przyspieszenia, cechy częstotliwościowe i korelacje między osiami. Najważniejsza decyzja dotyczy walidacji. Artykuł używa losowego podziału na 10 części, przez co okna tej samej osoby są w treningu i w teście. Aplikacja będzie działać u nowych osób, dlatego główną miarą jest walidacja po osobach.");
  const stats = [["36", "osób"], ["1,1 mln", "próbek, 20 Hz"], ["6", "klas aktywności"], [String(base.n_windows).replace(/\B(?=(\d{3})+(?!\d))/g, " "), "okien 10 s"]];
  const sw = (W - 3 * 0.3) / 4;
  stats.forEach(([v, l], j) => {
    const x = M + j * (sw + 0.3);
    card(s, x, 1.6, sw, 1.3);
    txt(s, v, { x: x + 0.3, y: 1.75, w: sw - 0.6, h: 0.65, fontSize: 36, bold: true, color: K.teal });
    txt(s, l, { x: x + 0.3, y: 2.42, w: sw - 0.6, h: 0.35, fontSize: 15, color: K.body });
  });
  const cw = (W - 0.3) / 2, y = 3.2, h = 3.3;
  card(s, M, y, cw, h);
  txt(s, "Cechy i klasyfikatory", { x: M + 0.3, y: y + 0.25, w: cw - 0.6, h: 0.35, fontSize: 18, bold: true, color: K.ink });
  txt(s, [
    { text: "43 cechy jak w [8]: ", options: { bold: true } }, { text: "średnia, odch. std, średnie odch. bezwzględne, wypadkowa, czas między szczytami, histogram", options: { breakLine: true } },
    { text: "+40 cech: ", options: { bold: true } }, { text: "moduł |a| (niezależny od orientacji), percentyle, pasma FFT, korelacje osi", options: { breakLine: true } },
    { text: "Klasyfikatory: ", options: { bold: true } }, { text: "drzewo, regresja logistyczna, MLP, Random Forest, Gradient Boosting" },
  ], { x: M + 0.3, y: y + 0.75, w: cw - 0.6, h: h - 0.9, fontSize: 14, paraSpaceAfter: 8 });
  const x2 = M + cw + 0.3;
  card(s, x2, y, cw, h, { fill: K.tealLight, line: K.tealLight });
  txt(s, "Dwa protokoły walidacji", { x: x2 + 0.3, y: y + 0.25, w: cw - 0.6, h: 0.35, fontSize: 18, bold: true, color: K.tealDark });
  txt(s, [
    { text: "10-krotna losowa: ", options: { bold: true } }, { text: "jak w [8], pozwala porównać się z artykułem; ta sama osoba w treningu i teście", options: { breakLine: true } },
    { text: "Po osobach (GroupKFold, 10 części): ", options: { bold: true } }, { text: "test tylko na osobach spoza treningu, czyli scenariusz aplikacji", options: { breakLine: true } },
    { text: "Miary: ", options: { bold: true } }, { text: "dokładność i makro-F1" },
  ], { x: x2 + 0.3, y: y + 0.75, w: cw - 0.6, h: h - 0.9, fontSize: 14, color: K.tealDark, paraSpaceAfter: 8 });
  source(s, "Źródło: [8] Kwapisz i in., 2011 (WISDM v1.1); implementacja: scikit-learn");
}

// ================= 8. Wyniki baseline – wykres =================
{
  const s = slide("JASNY", "Wyniki modelu bazowego",
    `[1:15] Wykres pokazuje dokładność dla sześciu klas. Szare słupki to wyniki z artykułu Kwapisza. Przy tym samym, losowym protokole odtworzyłem je, a nawet przekroczyłem: perceptron wielowarstwowy ma ${fmt(base.results["43 cechy (Kwapisz) | random"]["MLP"].acc)} procent wobec 91,7 w artykule. Gdy jednak testuję na osobach spoza treningu, dokładność spada o 7 do 15 punktów procentowych. To pokazuje, że wyniki z losowym podziałem są zawyżone. Rozszerzone cechy dają kolejne 4 do 6 punktów. Najlepszy wynik po osobach to ${fmt(base.results["Cechy rozszerzone | user"]["Gradient Boosting"].acc)} procent dla Gradient Boosting, a Random Forest jest niewiele gorszy. Wartości z artykułu warto zweryfikować z tabelą w oryginale.`);
  const names = ["Większościowy", "Drzewo (≈J48)", "Regr. logistyczna", "MLP", "Random Forest", "Gradient Boosting"];
  const keys = ["Większościowy (straw man)", "Drzewo decyzyjne (~J48)", "Regresja logistyczna", "MLP", "Random Forest", "Gradient Boosting"];
  const paper = [37.2, 85.1, 78.1, 91.7, 0, 0];
  const r = (k) => keys.map((m) => +base.results[k][m].acc.toFixed(1));
  s.addChart(pres.charts.BAR, [
    { name: "Kwapisz i in. 2011 (losowa)", labels: names, values: paper },
    { name: "Nasze: 43 cechy, losowa", labels: names, values: r("43 cechy (Kwapisz) | random") },
    { name: "Nasze: 43 cechy, po osobach", labels: names, values: r("43 cechy (Kwapisz) | user") },
    { name: "Nasze: 83 cechy, po osobach", labels: names, values: r("Cechy rozszerzone | user") },
  ], {
    x: M, y: 1.5, w: 8.2, h: 5.15, barDir: "col", barGrouping: "clustered", barGapWidthPct: 60,
    chartColors: [K.gray, K.slate, K.tealMid, K.teal],
    valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 20, valAxisTitle: "Dokładność [%]", showValAxisTitle: true,
    valAxisTitleFontFace: FONT, valAxisTitleFontSize: 12, valAxisTitleColor: K.muted,
    catAxisLabelFontFace: FONT, valAxisLabelFontFace: FONT, catAxisLabelFontSize: 11, valAxisLabelFontSize: 11,
    catAxisLabelColor: K.body, valAxisLabelColor: K.muted, valGridLine: { color: K.border, size: 0.75 }, catGridLine: { style: "none" },
    showLegend: true, legendPos: "b", legendFontFace: FONT, legendFontSize: 11, legendColor: K.body,
    showValue: false, catAxisLineShow: false, valAxisLineShow: false,
  });
  const rx = M + 8.5, rw = W - 8.5;
  const callouts = [
    [`${fmt(base.results["Cechy rozszerzone | user"]["Gradient Boosting"].acc)}%`, "najlepszy wynik po osobach (Gradient Boosting, 6 klas)"],
    ["−7…15 p.p.", "spadek przy teście na nowych osobach; podział losowy zawyża wynik"],
    ["+4…6 p.p.", "zysk z cech rozszerzonych (moduł |a|, FFT, korelacje)"],
  ];
  callouts.forEach(([v, l], j) => {
    const y = 1.5 + j * 1.77;
    card(s, rx, y, rw, 1.6, j === 0 ? { fill: K.tealLight, line: K.tealLight } : {});
    txt(s, v, { x: rx + 0.25, y: y + 0.15, w: rw - 0.5, h: 0.6, fontSize: 30, bold: true, color: j === 0 ? K.tealDark : K.teal });
    txt(s, l, { x: rx + 0.25, y: y + 0.8, w: rw - 0.5, h: 0.7, fontSize: 13, color: K.body });
  });
  source(s, "Okno 10 s; [8] Kwapisz i in. 2011 (Tabela wyników, Weka, 10-krotna CV); RF i GB nie były badane w [8]");
}

// ================= 9. Macierz pomyłek =================
{
  const s = slide("JASNY", "Gdzie model się myli",
    `[1:00] Macierz pomyłek dla Random Forest, z walidacją po osobach. Bieg, chód, siedzenie i stanie są rozpoznawane w ponad 90 procentach. Problemem są schody: wchodzenie rozpoznane poprawnie w 66 procentach, schodzenie tylko w 53, a jedna trzecia schodzenia jest brana za chód. Gdy połączę schody z chodem, a siedzenie ze staniem w spoczynek, dokładność rośnie do ${fmt(base.app_classes_rf_user.acc)} procent. Druga obserwacja: wyniki mocno zależą od osoby. Mediana to 90,5 procent, ale dla najgorszej osoby tylko 18,9. To argument za własnymi danymi od kilku osób i za oceną zawsze po osobach.`);
  const lab = ["Chód", "Bieg", "Schody ↑", "Schody ↓", "Siedzenie", "Stanie"];
  const cm = [[92, 3, 2, 3, 0, 0], [1, 98, 1, 0, 0, 0], [13, 11, 66, 10, 0, 0], [34, 1, 12, 53, 0, 0], [0, 0, 1, 0, 92, 7], [0, 0, 0, 0, 7, 93]];
  const mix = (v) => { // interpolacja card -> teal
    const a = [0xFD, 0xFC, 0xF9], b = [0x0B, 0x7A, 0x6E], t = Math.min(1, v / 100);
    return a.map((c, i) => Math.round(c + (b[i] - c) * t).toString(16).padStart(2, "0")).join("").toUpperCase();
  };
  const hdr = { bold: true, color: K.ink, fill: { color: K.bg }, fontSize: 12, align: "center", valign: "middle" };
  const rows = [[{ text: "rzecz. \\ pred.", options: { ...hdr, fontSize: 11, color: K.muted } }, ...lab.map((l) => ({ text: l, options: hdr }))]];
  cm.forEach((row, i) => rows.push([{ text: lab[i], options: { ...hdr, align: "right" } },
    ...row.map((v, j) => ({ text: String(v), options: { align: "center", valign: "middle", fontSize: 14, bold: i === j,
      color: v > 50 ? "FFFFFF" : (v === 0 ? K.gray : K.ink), fill: { color: mix(v) } } }))]));
  s.addTable(rows, { x: M, y: 1.65, w: 7.4, colW: [1.36, 1.0, 1.0, 1.0, 1.0, 1.04, 1.0], rowH: 0.62, fontFace: FONT,
    border: { type: "solid", pt: 1, color: K.bg } });
  txt(s, "Odsetek okien danej klasy [%]; Random Forest, 83 cechy, walidacja po osobach", { x: M, y: 6.1, w: 7.4, h: 0.3, fontSize: 12, color: K.muted });
  const rx = M + 7.8, rw = W - 7.8;
  const items = [
    [`${fmt(base.app_classes_rf_user.acc)}%`, "dla klas aplikacji: chód (ze schodami), bieg, spoczynek", true],
    ["53–66%", "skuteczność dla schodów; schodzenie mylone z chodem w 34%", false],
    ["18,9–100%", "rozrzut dokładności między osobami (mediana 90,5%)", false],
  ];
  items.forEach(([v, l, hl], j) => {
    const y = 1.65 + j * 1.55;
    card(s, rx, y, rw, 1.4, hl ? { fill: K.tealLight, line: K.tealLight } : {});
    txt(s, v, { x: rx + 0.25, y: y + 0.12, w: rw - 0.5, h: 0.55, fontSize: 28, bold: true, color: hl ? K.tealDark : K.teal });
    txt(s, l, { x: rx + 0.25, y: y + 0.7, w: rw - 0.5, h: 0.65, fontSize: 13, color: K.body });
  });
}

// ================= 10. Segmentacja – wyniki =================
{
  const s = slide("JASNY", "Wyniki segmentacji w czasie",
    `[1:15] Segmentację sprawdziłem w symulacji: nagrania każdej osoby testowej skleiłem w jeden ciągły strumień i przepuściłem przez cały potok, z bramką uśpienia, klasyfikatorem co sekundę i wygładzaniem. Oś czasu pokazuje osobę spoza treningu. Bez wygładzania predykcja rozpada się na wiele krótkich sesji: w całym zbiorze ${seg.segments_pred_raw} zamiast ${seg.segments_true} prawdziwych. Po wygładzeniu jest ich ${seg.segments_pred_smoothed}, średnie IoU sesji rośnie z ${fmt(seg.mean_iou_raw, 2)} do ${fmt(seg.mean_iou_smoothed, 2)}, a łączny czas aktywności różni się od prawdziwego o najwyżej 5 procent. Bramka uśpienia wyłączyła model w ${Math.round(seg.gate_sleep_on_rest_pct)} procentach czasu spoczynku i ani razu w czasie ruchu. Widać też uczciwie porażkę: pod koniec model przez około minutę bierze chód tej osoby za bieg i wygładzanie tego nie naprawia. Ograniczenie: strumień jest sklejony z osobnych nagrań, więc przejścia są sztuczne.`);
  const COL = { "Chód": K.teal, "Bieg": "E07A3F", "Odpoczynek": K.rest };
  const tx = M + 2.55, tw = W - 2.55, ty = 1.55, rh = 0.36, gap = 0.14;
  const scale = tw / tl.seconds;
  const rowsDef = [["Prawda", tl.true], ["Predykcja co 1 s", tl.raw], ["Po wygładzeniu", tl.smooth]];
  rowsDef.forEach(([name, runs], i) => {
    const y = ty + i * (rh + gap);
    txt(s, name, { x: M, y, w: 2.4, h: rh, fontSize: 13, color: K.ink, valign: "middle", bold: i !== 1 });
    runs.forEach(([lab, a, b]) => s.addShape(pres.shapes.RECTANGLE, { x: tx + a * scale, y, w: Math.max((b - a) * scale, 0.01), h: rh, fill: { color: COL[lab] }, line: { color: COL[lab], width: 0 } }));
  });
  const sy = ty + 3 * (rh + gap);
  txt(s, "Tryb SLEEP", { x: M, y: sy, w: 2.4, h: 0.24, fontSize: 13, color: K.ink, valign: "middle" });
  s.addShape(pres.shapes.RECTANGLE, { x: tx, y: sy + 0.1, w: tw, h: 0.04, fill: { color: K.border }, line: { color: K.border, width: 0 } });
  tl.sleep.forEach(([a, b]) => s.addShape(pres.shapes.RECTANGLE, { x: tx + a * scale, y: sy, w: Math.max((b - a) * scale, 0.03), h: 0.24, fill: { color: K.ink }, line: { color: K.ink, width: 0 } }));
  // oś czasu
  const ay = sy + 0.32;
  for (let m = 0; m * 60 <= tl.seconds; m += 5) {
    txt(s, `${m} min`, { x: tx + m * 60 * scale - 0.4, y: ay, w: 0.8, h: 0.25, fontSize: 11, color: K.muted, align: "center" });
  }
  // legenda
  let lx = M;
  [["Chód", COL["Chód"]], ["Bieg", COL["Bieg"]], ["Spoczynek", COL["Odpoczynek"]], ["SLEEP", K.ink]].forEach(([l, c]) => {
    s.addShape(pres.shapes.RECTANGLE, { x: lx, y: ay + 0.45, w: 0.2, h: 0.18, fill: { color: c }, line: { color: c, width: 0 } });
    txt(s, l, { x: lx + 0.27, y: ay + 0.4, w: 1.1, h: 0.28, fontSize: 11, color: K.body, valign: "middle" });
    lx += 1.15;
  });
  // statystyki
  const cards = [
    [`${seg.segments_pred_raw} → ${seg.segments_pred_smoothed}`, `liczba sesji (prawdziwych: ${seg.segments_true})`],
    [`${fmt(seg.mean_iou_raw, 2)} → ${fmt(seg.mean_iou_smoothed, 2)}`, "średnie IoU sesji"],
    [`${fmt(seg.median_boundary_err_s_smoothed, 0)} s`, "mediana błędu granicy sesji"],
    ["≤ 5%", "błąd łącznego czasu: chód −2,5%, bieg +5,0%, spoczynek −0,6%"],
    [`${Math.round(seg.gate_sleep_on_rest_pct)}% / 0%`, "czas w SLEEP: podczas spoczynku / podczas ruchu"],
  ];
  const cw = (W - 4 * 0.25) / 5, cy = 4.6, ch = 1.85;
  cards.forEach(([v, l], j) => {
    const x = M + j * (cw + 0.25);
    card(s, x, cy, cw, ch);
    txt(s, v, { x: x + 0.2, y: cy + 0.2, w: cw - 0.4, h: 0.5, fontSize: 22, bold: true, color: K.teal });
    txt(s, l, { x: x + 0.2, y: cy + 0.78, w: cw - 0.4, h: 0.95, fontSize: 13, color: K.body });
  });
  source(s, `Symulacja na WISDM: ${Math.round(seg.seconds_total / 60)} min nagrań 36 osób, walidacja po osobach (5 części); oś czasu: osoba ${tl.user}`);
}

// ================= 11. Weryfikacja =================
sec("Weryfikacja i wnioski");
{
  const s = slide("JASNY", "Sposób weryfikacji",
    "[0:45] Weryfikację prowadzę na trzech poziomach. Klasyfikację oceniam dokładnością, makro-F1 i macierzą pomyłek, zawsze z walidacją po osobach, i porównuję z artykułem Kwapisza na tym samym zbiorze, a model CNN z pracami Zhao i Mekruksavanicha. Segmentację oceniam IoU sesji, błędem granic i błędem łącznego czasu: dziś w symulacji, a docelowo na nagraniach, w których uczestnik zapisuje początek i koniec aktywności stoperem. Na telefonie zmierzę czas predykcji, rozmiar modelu i zużycie baterii w trybie ciągłym i wyzwalanym. Na końcu test z kilkoma osobami według stałego scenariusza i ankieta użyteczności SUS.");
  const H = (t) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: K.ink }, fontSize: 14, valign: "middle" } });
  const st = (t, kind) => ({ text: t, options: { bold: true, align: "center", valign: "middle", fontSize: 13,
    color: kind === "done" ? "FFFFFF" : (kind === "wip" ? K.tealDark : K.muted), fill: { color: kind === "done" ? K.teal : (kind === "wip" ? K.tealLight : K.sand) } } });
  const c = (t, b) => ({ text: t, options: { fontSize: 13, color: b ? K.ink : K.body, bold: !!b, valign: "middle", fill: { color: K.card } } });
  const rows = [
    [H("Co sprawdzam"), H("Metoda i miary"), H("Porównanie"), { text: "Stan", options: { ...H("").options, align: "center" } }],
    [c("Klasyfikacja", 1), c("dokładność, makro-F1, macierz pomyłek; walidacja po osobach"), c("Kwapisz i in. [8] na tym samym zbiorze"), st("wykonane", "done")],
    [c("Model docelowy", 1), c("1D-CNN i równoległy CNN wobec modelu bazowego"), c("Zhao [1], Mekruksavanich i in. [2]"), st("planowane", "plan")],
    [c("Segmentacja", 1), c("IoU sesji, błąd granic, błąd łącznego czasu"), c("symulacja na WISDM; nagrania ze stoperem"), st("symulacja", "wip")],
    [c("Działanie na telefonie", 1), c("czas predykcji, rozmiar modelu, zużycie baterii"), c("tryb ciągły wobec wyzwalanego"), st("planowane", "plan")],
    [c("Testy z użytkownikami", 1), c("3–6 osób, scenariusz: chód, bieg, przerwa, rower; ankieta SUS"), c("wyniki z WISDM i z literatury"), st("planowane", "plan")],
  ];
  s.addTable(rows, { x: M, y: 1.6, w: W, colW: [2.6, 4.35, 3.25, 1.35], rowH: [0.5, 0.78, 0.78, 0.78, 0.78, 0.78], fontFace: FONT,
    border: { type: "solid", pt: 1, color: K.border }, margin: [0.06, 0.12, 0.06, 0.12] });
  source(s, "[1] Zhao 2024; [2] Mekruksavanich i in. 2024; [8] Kwapisz i in. 2011");
}

// ================= 12. Wnioski i plan =================
{
  const s = slide("JASNY", "Wnioski wstępne i plan dalszych prac",
    "[1:00] Wnioski. Po pierwsze, losowy podział danych zawyża wyniki, więc wszystkie dalsze modele oceniam po osobach. Po drugie, już klasyczne cechy dają około 90 procent dla sześciu klas i 97 dla klas aplikacji, co jest punktem odniesienia dla CNN. Po trzecie, schody są najtrudniejsze i najbardziej zależne od osoby, więc potrzebuję własnych danych. Po czwarte, wygładzanie i scalanie wystarcza, żeby z predykcji okien uzyskać sesje z błędem czasu do 5 procent. Plan: poprawić zbieranie danych i nagrać kilka osób, także na rowerze, wytrenować modele CNN, przenieść model do TensorFlow Lite razem z usługą w tle, dodać historię i statystyki, a na końcu przeprowadzić testy z użytkownikami.");
  const cw = (W - 0.4) / 2;
  card(s, M, 1.6, cw, 4.9);
  txt(s, "Wnioski wstępne", { x: M + 0.3, y: 1.85, w: cw - 0.6, h: 0.4, fontSize: 20, bold: true, color: K.ink });
  const ws = [
    "Podział losowy zawyża wynik o 7–15 p.p.; oceniam tylko po osobach",
    "Klasyczne cechy: ~90% (6 klas), 97% (klasy aplikacji); to punkt odniesienia dla CNN",
    "Schody są najtrudniejsze, a wynik zależy od osoby; potrzebne własne dane",
    "Wygładzanie i scalanie dają sesje z błędem łącznego czasu do 5%",
  ];
  txt(s, ws.map((t, i) => ({ text: t, options: { bullet: { indent: 16 }, breakLine: i < ws.length - 1 } })),
    { x: M + 0.3, y: 2.5, w: cw - 0.6, h: 3.9, fontSize: 16, paraSpaceAfter: 18 });
  const x2 = M + cw + 0.4;
  txt(s, "Plan dalszych prac", { x: x2, y: 1.6, w: cw, h: 0.4, fontSize: 20, bold: true, color: K.ink });
  const plan = [
    ["Etap 2", "Poprawki zbierania danych; nagrania kilku osób, w tym rower"],
    ["Etap 2", "Modele 1D-CNN i równoległy CNN [1] wobec modelu bazowego"],
    ["Etap 2", "Historia i statystyki aktywności: serwer i aplikacja"],
    ["Etap 3", "TensorFlow Lite i usługa w tle (SLEEP / ACTIVE)"],
    ["Etap 3", "Testy z użytkownikami i pomiar zużycia energii"],
  ];
  plan.forEach(([e, t], j) => {
    const y = 2.15 + j * 0.88;
    s.addShape(pres.shapes.OVAL, { x: x2, y: y + 0.12, w: 0.5, h: 0.5, fill: { color: j < 3 ? K.teal : K.tealDark }, line: { color: j < 3 ? K.teal : K.tealDark } });
    txt(s, String(j + 1), { x: x2, y: y + 0.12, w: 0.5, h: 0.5, fontSize: 15, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
    if (j < plan.length - 1) s.addShape(pres.shapes.LINE, { x: x2 + 0.25, y: y + 0.62, w: 0, h: 0.38, line: { color: K.border, width: 1.5 } });
    txt(s, e, { x: x2 + 0.7, y: y + 0.02, w: 1.2, h: 0.28, fontSize: 12, bold: true, color: K.teal });
    txt(s, t, { x: x2 + 0.7, y: y + 0.3, w: cw - 0.7, h: 0.5, fontSize: 15, color: K.body });
  });
}

// ================= 13. Podsumowanie =================
{
  const s = slide("CIEMNY", "Co udało się osiągnąć",
    "[0:30] Podsumowując: etap pierwszy jest gotowy, czyli aplikacja i serwer zbierają oznaczone dane. Model bazowy na WISDM osiąga 90 procent dla sześciu klas i 97 procent dla klas aplikacji na osobach spoza treningu, a proponowany potok segmentacji wyznacza sesje z błędem czasu do 5 procent. Następny krok to własne dane, model CNN i wdrożenie go na telefonie. Dziękuję, chętnie odpowiem na pytania.");
  txt(s, "PODSUMOWANIE", { x: M, y: 0.7, w: W, h: 0.26, fontSize: 12, bold: true, color: K.mint });
  const cards = [
    ["ZROBIONE", "Aplikacja i serwer", "Nagrywanie akcelerometru z etykietą, konta JWT, zapis w bazie. Etap 1 zrealizowany."],
    ["WYNIKI", "90% / 97%", "Model bazowy na WISDM po osobach: 6 klas / klasy aplikacji; sesje z błędem czasu do 5%."],
    ["NASTĘPNY KROK", "Dane, CNN, telefon", "Własne nagrania (z rowerem), model CNN, TensorFlow Lite i tryb SLEEP / ACTIVE."],
  ];
  const cw = (W - 2 * 0.3) / 3;
  cards.forEach(([tag, head, d], j) => {
    const x = M + j * (cw + 0.3), y = 2.0, h = 2.9;
    card(s, x, y, cw, h, { dark: true });
    txt(s, tag, { x: x + 0.3, y: y + 0.3, w: cw - 0.6, h: 0.28, fontSize: 12, bold: true, color: K.mint });
    txt(s, head, { x: x + 0.3, y: y + 0.7, w: cw - 0.6, h: 0.5, fontSize: 22, bold: true, color: K.darkText });
    txt(s, d, { x: x + 0.3, y: y + 1.35, w: cw - 0.6, h: 1.4, fontSize: 15, color: K.darkSub });
  });
  txt(s, "Dziękuję za uwagę", { x: M, y: 5.5, w: W, h: 0.5, fontSize: 24, bold: true, color: K.darkText });
}

// ================= 14. GenAI =================
sec("Dodatkowe");
{
  const s = slide("JASNY", "Wykorzystanie narzędzi GenAI",
    "Dodatkowy slajd formalny, poza czasem wystąpienia. Do tej części pracy użyłem modelu Claude Opus 5.5 w Claude Code. Pomagał w analizie tematu, przygotowaniu skryptów eksperymentów w Pythonie, wykresów oraz szkicu slajdów i notatek. Decyzje projektowe, interpretację wyników i weryfikację kodu wykonuję sam.");
  const cols = [
    ["Narzędzie", "Claude Opus 5.5 (Anthropic) w Claude Code, sesja w chmurze z dostępem do repozytorium projektu."],
    ["Do czego użyte", "Analiza tematu i zakresu prac, skrypty eksperymentów (Python, scikit-learn), wykresy, szkic slajdów i notatek."],
    ["Kluczowe ustawienia", "Tryb automatyczny z kontrolą uprawnień, średni poziom rozumowania; wyniki i kod sprawdzone przez autora."],
  ];
  const cw = (W - 2 * 0.3) / 3;
  cols.forEach(([h, d], j) => {
    const x = M + j * (cw + 0.3), y = 1.7, hh = 3.0;
    card(s, x, y, cw, hh);
    s.addShape(pres.shapes.OVAL, { x: x + 0.3, y: y + 0.3, w: 0.45, h: 0.45, fill: { color: K.teal }, line: { color: K.teal } });
    txt(s, String(j + 1), { x: x + 0.3, y: y + 0.3, w: 0.45, h: 0.45, fontSize: 14, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
    txt(s, h, { x: x + 0.3, y: y + 0.95, w: cw - 0.6, h: 0.35, fontSize: 18, bold: true, color: K.ink });
    txt(s, d, { x: x + 0.3, y: y + 1.4, w: cw - 0.6, h: 1.5, fontSize: 15, color: K.body });
  });
  card(s, M, 5.0, W, 0.85, { fill: K.tealLight, line: K.tealLight });
  txt(s, [{ text: "Odpowiedzialność autora: ", options: { bold: true } }, { text: "temat i cel pracy, decyzje projektowe, interpretacja wyników oraz weryfikacja kodu i liczb." }],
    { x: M + 0.3, y: 5.0, w: W - 0.6, h: 0.85, fontSize: 15, color: K.tealDark, valign: "middle" });
}

// ================= 15. Literatura =================
{
  const s = slide("JASNY", "Literatura",
    "Slajd do pokazania w razie pytań. Numeracja zgodna z prezentacją z zadania 1.");
  const refs = [
    "[1] Zhao H. A parallel CNN architecture for sport activity recognition based on minimal movement data. Sci. Rep. 14, 2024. DOI 10.1038/s41598-024-81733-z",
    "[2] Mekruksavanich S. i in. Recognition of sports and daily activities (CNN-BiGRU-CBAM). PeerJ Comput. Sci. 10, 2024. DOI 10.7717/peerj-cs.2100",
    "[8] Kwapisz J.R., Weiss G.M., Moore S.A. Activity Recognition using Cell Phone Accelerometers. SIGKDD Explor. 12(2), 2011 (WISDM v1.1).",
    "[13] Pedregosa F. i in. Scikit-learn: Machine Learning in Python. JMLR 12, 2011.",
    "[14] Android Developers: Motion sensors (TYPE_SIGNIFICANT_MOTION); TensorFlow Lite: dokumentacja.",
  ];
  txt(s, refs.map((t, i) => ({ text: t, options: { breakLine: i < refs.length - 1 } })), { x: M, y: 1.7, w: W, h: 4.6, fontSize: 15, paraSpaceAfter: 14 });
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("OK", OUT);
})();
