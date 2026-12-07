# ML – baseline i segmentacja (WISDM v1.1)

Zbiór: Kwapisz J.R., Weiss G.M., Moore S.A., *Activity Recognition using Cell Phone Accelerometers*,
SIGKDD Explorations 12(2), 2011. 36 osób, telefon w przedniej kieszeni spodni, akcelerometr 20 Hz,
6 klas: Walking, Jogging, Upstairs, Downstairs, Sitting, Standing. 1 098 208 próbek.

Plik `WISDM_ar_v1.1_raw.txt` umieść w `ml/data/` (katalog jest w `.gitignore`).

```bash
pip install numpy pandas scikit-learn matplotlib
python ml/wisdm_baseline.py      # ~6 min, wyniki w ml/results/
python ml/segmentation_demo.py   # ~2 min
```

## Baseline – 6 klas, okno 10 s, dokładność [%]

| Model | Kwapisz 2011 (10-fold) | 43 cechy, 10-fold losowy | 43 cechy, po użytkownikach | cechy rozszerz. (83), po użytkownikach |
|---|---|---|---|---|
| Większościowy | 37.2 | 39.5 | 39.5 | 39.5 |
| Drzewo decyzyjne (~J48) | 85.1 | 88.1 | 72.8 | 76.9 |
| Regresja logistyczna | 78.1 | 87.5 | 82.0 | 86.4 |
| MLP | 91.7 | 92.7 | 81.8 | 87.5 |
| Random Forest | – | 94.1 | 83.5 | 88.1 |
| Gradient Boosting | – | 96.1 | 83.6 | **90.0** |

* Walidacja losowa (jak w pracy) zawyża wynik o ~7–15 p.p. – okna tej samej osoby są w treningu i teście.
  Dla aplikacji miarodajna jest walidacja po użytkownikach (GroupKFold, 10 foldów).
* Random Forest, cechy rozszerzone, po użytkownikach – F1 per klasa: Walking 90.5, Jogging 95.5,
  Upstairs 71.0, Downstairs 58.6, Sitting 93.3, Standing 92.5. Błędy to głównie schody ↔ chód.
* Po zmapowaniu na klasy aplikacji (Chód = walking+schody, Bieg, Odpoczynek = sitting+standing):
  **dokładność 97.0%, makro-F1 97.5%**.
* Rozrzut między osobami: mediana 90.5%, min 18.9% (2 osoby < 70%).

## Segmentacja czasowa (symulacja strumienia, klasy aplikacji)

Okno 5 s co 1 s → bramka ruchu SLEEP/ACTIVE (std modułu przysp., progi 1.0/0.6 m/s², 10 s ciszy)
→ Random Forest → filtr modalny 9 s → usuwanie sesji < 15 s. GroupKFold(5) po użytkownikach.

| Metryka | Surowa predykcja | Po wygładzeniu |
|---|---|---|
| Dokładność per sekunda | 96.6% | 97.0% |
| Liczba sesji (prawdziwych: 165) | 510 | 208 |
| Średnie IoU sesji | 0.91 | 0.95 |
| Mediana błędu granicy sesji | 1 s | 1 s |

* Błąd łącznego czasu aktywności: Chód −2.5%, Bieg +5.0%, Odpoczynek −0.6% (912 min nagrań).
* Bramka: tryb SLEEP w 92% sekund odpoczynku, 0% sekund ruchu (bez utraty aktywności).
* Ograniczenie: nagrania WISDM są sklejone (brak naturalnych przejść), odpoczynek to tylko ~10% danych.
