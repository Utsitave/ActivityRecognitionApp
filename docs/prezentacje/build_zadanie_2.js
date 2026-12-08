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

// ================= 3. Wymagania i założenia =================
{
  const s = slide("JASNY", "Wymagania i założenia",
    "[0:35] Wymagania wynikają z tematu pracy: aplikacja rozpoznaje aktywność, wyznacza zakres czasowy jej wykonywania, przechowuje historię na serwerze i może działać bez dostępu do sieci. Założenia przyjąłem, żeby zawęzić problem. Telefon jest w kieszeni spodni, a dane pochodzą tylko z akcelerometru. Sygnał próbkuję ze stałą częstotliwością 20 herców, tak jak w zbiorze WISDM, więc model można trenować na publicznych danych. Zakładam też, że aktywność trwa co najmniej 15 sekund: krótsze fragmenty traktuję jako szum i doklejam do sąsiedniej sesji.");
  const blocks = [
    ["Wymagania", ["Rozpoznawanie aktywności", "Zakres czasowy wykonywania aktywności", "Historia na serwerze", "Możliwość działania offline"]],
    ["Założenia", ["Telefon w kieszeni spodni", "Tylko akcelerometr", "Próbkowanie 20 Hz", "Aktywność trwa min. 15 s"]],
  ];
  const cw = (W - 0.3) / 2;
  blocks.forEach(([head, rows], i) => {
    const x = M + i * (cw + 0.3), y = 1.6, h = 4.9;
    card(s, x, y, cw, h, { fill: i ? K.tealLight : K.card, line: i ? K.tealLight : K.border });
    txt(s, head, { x: x + 0.4, y: y + 0.35, w: cw - 0.8, h: 0.5, fontSize: 24, bold: true, color: i ? K.tealDark : K.ink });
    rows.forEach((t, j) => {
      const ry = y + 1.2 + j * 0.88;
      const c = i ? K.tealDark : K.teal;
      s.addShape(pres.shapes.OVAL, { x: x + 0.4, y: ry, w: 0.5, h: 0.5, fill: { color: c }, line: { color: c } });
      txt(s, String(j + 1), { x: x + 0.4, y: ry, w: 0.5, h: 0.5, fontSize: 16, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
      txt(s, t, { x: x + 1.1, y: ry - 0.1, w: cw - 1.4, h: 0.7, fontSize: 20, bold: true, color: K.ink, valign: "middle" });
    });
  });
}

// ================= 4. Architektura =================
sec("Rozwiązanie");
{
  const s = slide("JASNY", "Architektura systemu",
    "[1:00] System ma cztery części. Aplikacja na Androida w Kotlinie z interfejsem Jetpack Compose zbiera dane z akcelerometru, a docelowo będzie też uruchamiać model i działać w tle. Komunikuje się przez HTTPS z serwerem FastAPI, który uwierzytelnia użytkownika tokenami JWT i waliduje dane biblioteką Pydantic. Serwer zapisuje konta, aktywności i nagrania z czujnika w bazie SQLite. Czwarta część to model uczenia maszynowego w Pythonie: dziś scikit-learn, docelowo TensorFlow. Model trenuję na nagraniach z bazy i zbiorze WISDM, a potem eksportuję do TensorFlow Lite i przenoszę na telefon. Strzałki przerywane oznaczają elementy zaplanowane.");
  const bw = 3.35, bh = 2.15, y = 1.75, gap = (W - 3 * bw) / 2;
  const boxes = [
    ["Telefon", "Android", "zbieranie danych\ndocelowo: model w tle"],
    ["Serwer", "FastAPI · Python", "konta i tokeny JWT\nnagrania i historia"],
    ["Baza danych", "SQLite", "użytkownicy\naktywności, nagrania"],
  ];
  boxes.forEach(([t, tech, d], i) => {
    const x = M + i * (bw + gap);
    card(s, x, y, bw, bh);
    txt(s, t, { x: x + 0.3, y: y + 0.25, w: bw - 0.6, h: 0.5, fontSize: 26, bold: true, color: K.ink });
    txt(s, tech, { x: x + 0.3, y: y + 0.8, w: bw - 0.6, h: 0.4, fontSize: 18, bold: true, color: K.teal });
    txt(s, d, { x: x + 0.3, y: y + 1.25, w: bw - 0.6, h: 0.8, fontSize: 16, color: K.body });
    if (i < 2) {
      arrow(s, x + bw + 0.1, y + bh / 2, x + bw + gap - 0.1, y + bh / 2, K.teal);
      txt(s, i === 0 ? "HTTPS" : "SQL", { x: x + bw, y: y + bh / 2 - 0.45, w: gap, h: 0.35, fontSize: 14, bold: true, color: K.muted, align: "center" });
    }
  });
  const my = 5.0, mh = 1.4;
  card(s, M, my, W, mh, { fill: K.tealLight, line: K.tealLight });
  txt(s, "Model uczenia maszynowego", { x: M + 0.4, y: my + 0.22, w: 6.5, h: 0.5, fontSize: 24, bold: true, color: K.tealDark });
  txt(s, "Python: scikit-learn → TensorFlow Lite", { x: M + 0.4, y: my + 0.78, w: 6.5, h: 0.4, fontSize: 18, color: K.tealDark });
  const px = M + bw / 2, dx = M + 2 * (bw + gap) + bw / 2;
  arrow(s, px, my, px, y + bh, K.tealDark, true);
  txt(s, "model na telefon", { x: px + 0.15, y: y + bh + 0.3, w: 2.5, h: 0.35, fontSize: 14, bold: true, color: K.tealDark });
  arrow(s, dx, y + bh, dx, my, K.tealDark);
  txt(s, "dane do treningu", { x: dx - 2.45, y: y + bh + 0.3, w: 2.3, h: 0.35, fontSize: 14, bold: true, color: K.tealDark, align: "right" });
}

// ================= 5. Aplikacja – etap 1 =================
{
  const s = slide("JASNY", "Etap 1: aplikacja do zbierania danych",
    "[0:45] Pierwszy etap jest gotowy. Użytkownik loguje się, wybiera aktywność, na przykład bieg, i naciska start. Aplikacja nagrywa akcelerometr: trzy osie i znacznik czasu, obecnie około 50 razy na sekundę. Po zatrzymaniu całe nagranie z etykietą trafia na serwer FastAPI, który sprawdza token JWT, waliduje dane i zapisuje je w bazie. Tokeny dostępu są ważne 15 minut, a tokeny odświeżania 7 dni. Przed nagraniami innych osób poprawię dwie rzeczy: znacznik czasu będzie brany z czujnika zamiast z zegara systemowego, a próbkowanie ustawię na stałe 20 herców, jak w WISDM.");
  const steps = [["Wybór etykiety", "np. bieg, chód, rower"], ["Nagrywanie", "akcelerometr x, y, z"], ["Wysyłka", "nagranie z etykietą trafia do bazy"]];
  const cw = (W - 2 * 0.45) / 3, h = 3.7, y = 4.05 - h / 2;
  steps.forEach(([t, d], j) => {
    const x = M + j * (cw + 0.45), c = { align: "center" };
    card(s, x, y, cw, h);
    s.addShape(pres.shapes.OVAL, { x: x + cw / 2 - 0.5, y: y + 0.45, w: 1.0, h: 1.0, fill: { color: K.teal }, line: { color: K.teal } });
    txt(s, String(j + 1), { x: x + cw / 2 - 0.5, y: y + 0.45, w: 1.0, h: 1.0, fontSize: 32, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
    txt(s, t, { x: x + 0.2, y: y + 1.8, w: cw - 0.4, h: 0.55, fontSize: 28, bold: true, color: K.ink, ...c });
    txt(s, d, { x: x + 0.3, y: y + 2.5, w: cw - 0.6, h: 0.95, fontSize: 20, color: K.body, ...c });
    if (j < 2) arrow(s, x + cw + 0.05, y + h / 2, x + cw + 0.4, y + h / 2, K.teal);
  });
}

// ================= 6a. Tryby pracy =================
{
  const s = slide("JASNY", "Tryby pracy: SLEEP i ACTIVE",
    "[0:50] Aplikacja ma działać ciągle, ale nie może cały czas czytać akcelerometru, bo rozładuje baterię. Dlatego ma dwa tryby. W trybie SLEEP akcelerometr jest wyłączony, a czuwa tylko systemowy czujnik znaczącego ruchu Androida, TYPE_SIGNIFICANT_MOTION. Według dokumentacji zgłasza on ruch, który może zmienić położenie użytkownika, na przykład chód, rower albo jazdę samochodem, i po zgłoszeniu sam się wyłącza. Po takim zdarzeniu włączam akcelerometr i przez kilka sekund sprawdzam, czy ruch jest prawdziwy: odchylenie standardowe modułu przyspieszenia musi przekroczyć 1 metr na sekundę kwadrat. Jeśli tak, przechodzę w tryb ACTIVE, w którym co sekundę działa model. Gdy przez 10 sekund ruch ustaje, zamykam sesję, wyłączam akcelerometr i ponownie uzbrajam czujnik znaczącego ruchu przez requestTriggerSensor. Ograniczenia: dokumentacja nie podaje opóźnienia czujnika, więc pierwsze sekundy aktywności mogą przepaść, a ćwiczenia w miejscu mogą go nie wybudzić. Zmierzę to w etapie 3. W symulacji na WISDM wejście do trybu ACTIVE modelowałem samym progiem odchylenia standardowego, bo zbiór nie zawiera zdarzeń tego czujnika.");
  const bw = 4.0, bh = 2.3, y = 1.8, ax = M + W - bw;
  card(s, M, y, bw, bh, { fill: K.sand, line: K.sand });
  txt(s, "SLEEP", { x: M + 0.4, y: y + 0.3, w: bw - 0.8, h: 0.6, fontSize: 30, bold: true, color: K.ink });
  txt(s, "akcelerometr wyłączony\nczuwa tylko czujnik ruchu", { x: M + 0.4, y: y + 1.1, w: bw - 0.8, h: 0.9, fontSize: 18, color: K.body });
  card(s, ax, y, bw, bh, { fill: K.teal, line: K.teal });
  txt(s, "ACTIVE", { x: ax + 0.4, y: y + 0.3, w: bw - 0.8, h: 0.6, fontSize: 30, bold: true, color: "FFFFFF" });
  txt(s, "akcelerometr 20 Hz\nmodel co 1 s", { x: ax + 0.4, y: y + 1.1, w: bw - 0.8, h: 0.9, fontSize: 18, color: "FFFFFF" });
  const gx = M + bw, gw = ax - gx;
  arrow(s, gx + 0.15, y + 0.75, ax - 0.15, y + 0.75, K.teal);
  txt(s, "wykryto ruch", { x: gx, y: y + 0.2, w: gw, h: 0.45, fontSize: 20, bold: true, color: K.ink, align: "center" });
  arrow(s, ax - 0.15, y + 1.55, gx + 0.15, y + 1.55, K.muted);
  txt(s, "10 s bez ruchu", { x: gx, y: y + 1.68, w: gw, h: 0.45, fontSize: 20, bold: true, color: K.ink, align: "center" });
  const by = 4.75;
  card(s, M, by, W, 1.55, { fill: K.tealLight, line: K.tealLight });
  txt(s, "Wybudzenie: czujnik systemowy Androida", { x: M + 0.4, y: by + 0.22, w: W - 0.8, h: 0.45, fontSize: 20, bold: true, color: K.tealDark });
  txt(s, "TYPE_SIGNIFICANT_MOTION, potem potwierdzenie ruchu akcelerometrem", { x: M + 0.4, y: by + 0.8, w: W - 0.8, h: 0.45, fontSize: 18, color: K.tealDark });
  source(s, "Android Developers: Motion sensors, „Use the significant motion sensor”");
}

// ================= 6b. Segmentacja =================
{
  const s = slide("JASNY", "Segmentacja w trybie ACTIVE",
    "[0:50] W trybie ACTIVE segmentacja ma cztery kroki. Co sekundę biorę okno ostatnich pięciu sekund sygnału, czyli 100 próbek. Model przypisuje mu aktywność, więc dostaję etykietę na każdą sekundę. Takie etykiety czasem przeskakują, na przykład chód, bieg, chód, dlatego wygładzam je głosowaniem większościowym z 9 kolejnych sekund. Na końcu łączę kolejne sekundy z tą samą etykietą w sesje, a sesje krótsze niż 15 sekund doklejam do poprzedniej. Wynikiem jest sesja z typem aktywności, początkiem i końcem, którą zapisuję w historii użytkownika, w tabeli activity.");
  const steps = [["Okno 5 s", ""], ["Klasyfikacja", ""], ["Wygładzanie", ""], ["Sesje", "min. 15 s"]];
  const gap = 0.4, cw = (W - 3 * gap) / 4, h = 2.7, bh = 1.5, y = 4.05 - (h + 0.45 + bh) / 2;
  steps.forEach(([t, d], j) => {
    const x = M + j * (cw + gap);
    card(s, x, y, cw, h);
    s.addShape(pres.shapes.OVAL, { x: x + cw / 2 - 0.42, y: y + 0.35, w: 0.84, h: 0.84, fill: { color: K.teal }, line: { color: K.teal } });
    txt(s, String(j + 1), { x: x + cw / 2 - 0.42, y: y + 0.35, w: 0.84, h: 0.84, fontSize: 26, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
    txt(s, t, { x: x + 0.15, y: y + 1.45, w: cw - 0.3, h: 0.55, fontSize: 24, bold: true, color: K.ink, align: "center" });
    if (d) txt(s, d, { x: x + 0.15, y: y + 2.0, w: cw - 0.3, h: 0.45, fontSize: 20, color: K.body, align: "center" });
    if (j < 3) arrow(s, x + cw + 0.05, y + h / 2, x + cw + gap - 0.05, y + h / 2, K.teal);
  });
  const by = y + h + 0.45;
  card(s, M, by, W, bh, { fill: K.teal, line: K.teal });
  txt(s, "Wynik: sesja = typ + początek + koniec", { x: M + 0.4, y: by + 0.22, w: W - 0.8, h: 0.5, fontSize: 26, bold: true, color: "FFFFFF", align: "center" });
  txt(s, "zapis w historii aktywności użytkownika", { x: M + 0.4, y: by + 0.82, w: W - 0.8, h: 0.45, fontSize: 20, color: "FFFFFF", align: "center" });
}

// ================= 6c. Działanie aplikacji końcowej =================
{
  const s = slide("JASNY", "Jak działa aplikacja końcowa",
    "[0:50] Tak będzie działać aplikacja końcowa, w zamkniętym cyklu. Krok pierwszy: wybudzenie. Telefon śpi, a czuwa tylko systemowy czujnik znaczącego ruchu. Krok drugi: próbkowanie. Usługa w tle włącza akcelerometr z częstotliwością 20 herców. Krok trzeci: segmentacja ruchu. Co sekundę działa model, wyniki są wygładzane i łączone w sesje. Krok czwarty: zapis sesji, czyli typu, początku i końca, najpierw lokalnie na telefonie, dzięki czemu aplikacja działa też bez sieci. Krok piąty: próba wysłania sesji na serwer. Jeśli nie ma połączenia, sesja czeka w kolejce i zostanie wysłana później. Krok szósty: powrót do snu. Po 10 sekundach bez ruchu akcelerometr się wyłącza, a czujnik znaczącego ruchu jest ponownie uzbrajany, więc cykl zaczyna się od nowa.");
  const steps = [
    ["Wybudzenie", "czujnik znaczącego ruchu"],
    ["Próbkowanie", "akcelerometr 20 Hz w tle"],
    ["Segmentacja ruchu", "model co 1 s"],
    ["Zapis sesji", "lokalnie na telefonie"],
    ["Próba wysłania", "bez sieci: ponowienie"],
    ["Powrót do snu", "10 s bez ruchu"],
  ];
  const gap = 0.55, cw = (W - 2 * gap) / 3, h = 2.15, vgap = 0.6;
  const y1 = 1.55, y2 = y1 + h + vgap;
  const pos = (i) => i < 3 ? [M + i * (cw + gap), y1] : [M + (5 - i) * (cw + gap), y2]; // cykl zgodnie z ruchem wskazówek zegara
  steps.forEach(([t, d], i) => {
    const [x, y] = pos(i);
    const hl = i === 2;
    card(s, x, y, cw, h, hl ? { fill: K.tealLight, line: K.tealLight } : {});
    s.addShape(pres.shapes.OVAL, { x: x + 0.3, y: y + 0.28, w: 0.6, h: 0.6, fill: { color: K.teal }, line: { color: K.teal } });
    txt(s, String(i + 1), { x: x + 0.3, y: y + 0.28, w: 0.6, h: 0.6, fontSize: 20, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
    txt(s, t, { x: x + 0.3, y: y + 1.0, w: cw - 0.5, h: 0.5, fontSize: 22, bold: true, color: K.ink });
    txt(s, d, { x: x + 0.3, y: y + 1.52, w: cw - 0.5, h: 0.45, fontSize: 18, color: K.body });
  });
  // strzałki: górny rząd w prawo, dolny w lewo, w dół po prawej, w górę po lewej
  arrow(s, M + cw + 0.08, y1 + h / 2, M + cw + gap - 0.08, y1 + h / 2, K.teal);
  arrow(s, M + 2 * cw + gap + 0.08, y1 + h / 2, M + 2 * (cw + gap) - 0.08, y1 + h / 2, K.teal);
  arrow(s, M + 2 * (cw + gap) + cw / 2, y1 + h + 0.08, M + 2 * (cw + gap) + cw / 2, y2 - 0.08, K.teal);
  arrow(s, M + 2 * (cw + gap) - 0.08, y2 + h / 2, M + 2 * cw + gap + 0.08, y2 + h / 2, K.teal);
  arrow(s, M + cw + gap - 0.08, y2 + h / 2, M + cw + 0.08, y2 + h / 2, K.teal);
  arrow(s, M + cw / 2, y2 - 0.08, M + cw / 2, y1 + h + 0.08, K.muted, true);
  txt(s, "cykl od nowa", { x: M + cw / 2 + 0.15, y: y1 + h + 0.13, w: 2.0, h: 0.35, fontSize: 14, bold: true, color: K.muted });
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
  const g = (k) => base.results[k]["Gradient Boosting"].acc;
  const r43 = g("43 cechy (Kwapisz) | random"), r83 = g("Cechy rozszerzone | random");
  const u43 = g("43 cechy (Kwapisz) | user"), u83 = g("Cechy rozszerzone | user");
  const s = slide("JASNY", "Wyniki modelu bazowego",
    `[0:50] Porównuję się z artykułem Kwapisza na tym samym zbiorze i tym samym, losowym podziale danych. Najlepszy model w artykule, perceptron wielowarstwowy, osiągnął 91,7 procent dla sześciu klas. Gradient Boosting na tych samych 43 cechach daje ${fmt(r43)} procent, a z cechami rozszerzonymi do 83 ${fmt(r83)} procent. Ale ten podział jest zbyt optymistyczny, bo okna tej samej osoby są w treningu i w teście. Gdy testuję na osobach spoza treningu, wyniki spadają do ${fmt(u43)} i ${fmt(u83)} procent. Te liczby są miarodajne dla aplikacji, bo będzie ona działać u nowych osób. Wartość z artykułu warto sprawdzić w jego tabeli wyników.`);
  txt(s, "Dokładność, 6 klas, walidacja losowa", { x: M, y: 1.5, w: 7.6, h: 0.4, fontSize: 16, bold: true, color: K.muted });
  s.addChart(pres.charts.BAR, [{ name: "Dokładność", labels: ["Kwapisz 2011\n(MLP, 43 cechy)", "Nasze GB\n43 cechy", "Nasze GB\n83 cechy"], values: [91.7, +r43.toFixed(1), +r83.toFixed(1)] }], {
    x: M, y: 1.95, w: 7.1, h: 4.6, barDir: "col", barGapWidthPct: 45,
    chartColors: [K.gray, K.tealMid, K.teal],
    valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 20, valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" },
    catAxisLabelFontFace: FONT, catAxisLabelFontSize: 16, catAxisLabelColor: K.ink, catAxisLineShow: false,
    showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: '0.0"%"', dataLabelFontFace: FONT, dataLabelFontSize: 22, dataLabelFontBold: true, dataLabelColor: K.ink,
    showLegend: false,
  });
  const rx = M + 7.4, rw = W - 7.4;
  card(s, rx, 1.5, rw, 2.35, { fill: K.tealLight, line: K.tealLight });
  txt(s, "Na nowych osobach", { x: rx + 0.35, y: 1.72, w: rw - 0.7, h: 0.4, fontSize: 18, bold: true, color: K.tealDark });
  txt(s, `${fmt(u43)}% → ${fmt(u83)}%`, { x: rx + 0.35, y: 2.2, w: rw - 0.7, h: 0.7, fontSize: 30, bold: true, color: K.tealDark });
  txt(s, "GB: 43 → 83 cechy", { x: rx + 0.35, y: 3.0, w: rw - 0.7, h: 0.4, fontSize: 16, color: K.tealDark });
  card(s, rx, 4.1, rw, 2.35);
  txt(s, `−${fmt(r83 - u83, 0)}…${fmt(r43 - u43, 0)} p.p.`, { x: rx + 0.35, y: 4.35, w: rw - 0.7, h: 0.7, fontSize: 34, bold: true, color: K.teal });
  txt(s, "spadek względem walidacji losowej", { x: rx + 0.35, y: 5.15, w: rw - 0.7, h: 0.9, fontSize: 16, color: K.body });
  source(s, "GB: Gradient Boosting; okno 10 s; [8] Kwapisz i in. 2011");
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
  const uGB = base.results["Cechy rozszerzone | user"]["Gradient Boosting"];
  const s = slide("JASNY", "Testowanie i weryfikacja wyników",
    `[0:45] Weryfikację dzielę na dwie części. Aplikację i serwer sprawdzam testami jednostkowymi. Po stronie serwera to testy pytest z klientem testowym FastAPI: rejestracja, logowanie, odświeżanie tokenów i walidacja przesyłanych nagrań. Po stronie aplikacji to testy JUnit dla logiki, na przykład ViewModeli i repozytoriów. Model weryfikuję przez porównanie z modelem bazowym, czyli baseline, na tych samych oznaczonych danych z badań, czyli na zbiorze WISDM, a później na własnych nagraniach. Patrzę na dokładność i makro-F1, liczone na osobach spoza treningu. Punktem odniesienia jest Gradient Boosting: ${fmt(uGB.acc)} procent dokładności i ${fmt(uGB.f1)} procent F1. Nowy model, na przykład CNN, ma sens tylko wtedy, gdy ten wynik poprawi.`);
  const cw = (W - 0.4) / 2, y = 1.6, h = 3.75;
  const cols = [
    { head: "Aplikacja i serwer", big: "Testy jednostkowe", items: [["Serwer", "pytest: logowanie, tokeny, walidacja danych"], ["Aplikacja", "JUnit: logika aplikacji"]], hl: false },
    { head: "Model", big: "Porównanie z baseline", items: [["Dane", "oznaczone dane z badań (WISDM [8])"], ["Miary", "accuracy i F1, test na nowych osobach"]], hl: true },
  ];
  cols.forEach((c, i) => {
    const x = M + i * (cw + 0.4);
    card(s, x, y, cw, h, c.hl ? { fill: K.tealLight, line: K.tealLight } : {});
    const ink = c.hl ? K.tealDark : K.ink;
    txt(s, c.head.toUpperCase(), { x: x + 0.4, y: y + 0.3, w: cw - 0.8, h: 0.3, fontSize: 14, bold: true, color: K.teal });
    txt(s, c.big, { x: x + 0.4, y: y + 0.7, w: cw - 0.8, h: 0.55, fontSize: 24, bold: true, color: ink });
    c.items.forEach(([k, v], j) => {
      const iy = y + 1.55 + j * 1.0;
      txt(s, k, { x: x + 0.4, y: iy, w: cw - 0.8, h: 0.35, fontSize: 18, bold: true, color: ink });
      txt(s, v, { x: x + 0.4, y: iy + 0.38, w: cw - 0.8, h: 0.4, fontSize: 17, color: c.hl ? K.tealDark : K.body });
    });
  });
  const by = 5.6;
  card(s, M, by, W, 0.95, { fill: K.teal, line: K.teal });
  txt(s, [{ text: "Punkt odniesienia: ", options: { bold: true } }, { text: `Gradient Boosting, ${fmt(uGB.acc)}% accuracy, ${fmt(uGB.f1)}% F1 (6 klas, nowe osoby)` }],
    { x: M + 0.4, y: by, w: W - 0.8, h: 0.95, fontSize: 18, color: "FFFFFF", valign: "middle" });
  source(s, "[8] Kwapisz i in. 2011 (WISDM v1.1)");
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
