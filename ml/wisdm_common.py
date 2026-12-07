"""Wspólne funkcje: wczytanie WISDM v1.1, okienkowanie i cechy wg Kwapisz i in. (2011)."""
from __future__ import annotations

import re
from pathlib import Path

import numpy as np
import pandas as pd

DATA_PATH = Path(__file__).parent / "data" / "WISDM_ar_v1.1_raw.txt"
FS = 20  # Hz – częstotliwość próbkowania w WISDM v1.1
CLASSES = ["Walking", "Jogging", "Upstairs", "Downstairs", "Sitting", "Standing"]

# Mapowanie na klasy docelowe aplikacji (chód / bieg / odpoczynek)
APP_MAP = {
    "Walking": "Chód", "Upstairs": "Chód", "Downstairs": "Chód",
    "Jogging": "Bieg",
    "Sitting": "Odpoczynek", "Standing": "Odpoczynek",
}


def load_wisdm(path: Path = DATA_PATH) -> pd.DataFrame:
    """Wczytuje surowy plik. Plik ma znane błędy formatu (kilka rekordów
    w jednej linii, brakujące wartości), dlatego dzielimy po ';' i '\n'."""
    text = path.read_text()
    records = re.split(r"[;\n]+", text)
    rows = []
    for rec in records:
        parts = [p.strip() for p in rec.strip().strip(",").split(",")]
        if len(parts) != 6:
            continue
        try:
            rows.append((int(parts[0]), parts[1], int(parts[2]),
                         float(parts[3]), float(parts[4]), float(parts[5])))
        except ValueError:
            continue
    df = pd.DataFrame(rows, columns=["user", "activity", "ts", "x", "y", "z"])
    df = df[df.activity.isin(CLASSES)].reset_index(drop=True)
    # Segment ciągłego nagrania = kolejne wiersze tego samego (user, activity)
    change = (df.user != df.user.shift()) | (df.activity != df.activity.shift())
    df["segment"] = change.cumsum()
    return df


def make_windows(df: pd.DataFrame, win: int = 200, step: int | None = None):
    """Okna o długości `win` próbek wewnątrz ciągłych segmentów (bez mieszania klas).
    Zwraca X (n, win, 3), etykiety, użytkowników, id segmentu, indeks startu."""
    step = step or win
    X, y, users, segs, starts = [], [], [], [], []
    for seg_id, g in df.groupby("segment", sort=False):
        a = g[["x", "y", "z"]].to_numpy(np.float32)
        for s in range(0, len(a) - win + 1, step):
            X.append(a[s:s + win])
            y.append(g.activity.iat[0])
            users.append(g.user.iat[0])
            segs.append(seg_id)
            starts.append(g.index[s])
    return (np.stack(X), np.array(y), np.array(users), np.array(segs), np.array(starts))


def _time_between_peaks(sig: np.ndarray) -> float:
    """Średni odstęp [ms] między szczytami – heurystyka zbliżona do opisu w pracy:
    szczyty = lokalne maksima powyżej 90% zakresu ponad średnią."""
    thr = sig.mean() + 0.9 * (sig.max() - sig.mean())
    for frac in (0.9, 0.8, 0.7, 0.6, 0.5):
        thr = sig.mean() + frac * (sig.max() - sig.mean())
        idx = np.where((sig[1:-1] > sig[:-2]) & (sig[1:-1] >= sig[2:]) & (sig[1:-1] >= thr))[0]
        if len(idx) >= 3:
            return float(np.diff(idx).mean() * 1000 / FS)
    return 0.0


def kwapisz_features(X: np.ndarray) -> np.ndarray:
    """43 cechy z pracy Kwapisz i in.: średnia(3), odch. std(3), średnie odchylenie
    bezwzględne(3), średnia wypadkowa(1), czas między szczytami(3), rozkład binowany(30)."""
    mean = X.mean(1)
    std = X.std(1)
    aad = np.abs(X - mean[:, None, :]).mean(1)
    resultant = np.linalg.norm(X, axis=2).mean(1, keepdims=True)
    tbp = np.array([[_time_between_peaks(w[:, k]) for k in range(3)] for w in X])
    bins = []
    for k in range(3):
        sig = X[:, :, k]
        lo, hi = sig.min(1, keepdims=True), sig.max(1, keepdims=True)
        rel = (sig - lo) / np.maximum(hi - lo, 1e-9)
        b = np.minimum((rel * 10).astype(int), 9)
        bins.append(np.stack([(b == i).mean(1) for i in range(10)], 1))
    return np.hstack([mean, std, aad, resultant, tbp] + bins)


def extended_features(X: np.ndarray) -> np.ndarray:
    """Cechy Kwapisz + kanał modułu przyspieszenia (niezależny od orientacji telefonu)
    + cechy częstotliwościowe (dominująca częstotliwość, energia pasm)."""
    base = kwapisz_features(X)
    mag = np.linalg.norm(X, axis=2)
    sig = np.concatenate([X, mag[:, :, None]], axis=2)
    stats = [sig.min(1), sig.max(1), np.percentile(sig, 25, axis=1),
             np.percentile(sig, 75, axis=1), mag.std(1, keepdims=True)]
    spec = np.abs(np.fft.rfft(sig - sig.mean(1, keepdims=True), axis=1))
    freqs = np.fft.rfftfreq(X.shape[1], 1 / FS)
    dom = freqs[spec[:, 1:, :].argmax(1) + 1]
    bands = [spec[:, (freqs >= lo) & (freqs < hi), :].sum(1) for lo, hi in
             [(0.3, 1.5), (1.5, 3), (3, 5), (5, 10)]]
    total = spec.sum(1) + 1e-9
    bands = [b / total for b in bands]
    corr = np.stack([[np.corrcoef(w[:, i], w[:, j])[0, 1] if w[:, i].std() > 0 and w[:, j].std() > 0 else 0
                      for i, j in ((0, 1), (0, 2), (1, 2))] for w in X])
    return np.hstack([base] + stats + [dom] + bands + [corr])
