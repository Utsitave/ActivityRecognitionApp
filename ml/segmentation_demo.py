"""Symulacja segmentacji czasowej na WISDM v1.1.

Dla każdej osoby testowej (walidacja GroupKFold po użytkownikach) jej nagrania są sklejane
w jeden ciągły strumień w kolejności z pliku (przerwy między nagraniami pomijamy).
Potok, który docelowo zostanie przeniesiony na telefon:

  1. bramka ruchu (tryb SLEEP / ACTIVE): odch. std modułu przyspieszenia w oknie,
     z histerezą; w SLEEP klasyfikator nie jest uruchamiany -> „Odpoczynek”;
  2. klasyfikacja okna 5 s z krokiem 1 s (Random Forest, cechy rozszerzone);
  3. wygładzanie – filtr modalny (głosowanie większościowe) z 9 kolejnych predykcji;
  4. scalanie w sesje i usuwanie sesji krótszych niż MIN_SEG s (doklejane do sąsiada).

Metryki: dokładność per sekunda, liczba sesji (fragmentacja), IoU sesji,
błąd granic sesji oraz błąd łącznego czasu dla każdej aktywności.

Uruchomienie:  python ml/segmentation_demo.py
"""
from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import GroupKFold

from wisdm_common import load_wisdm, make_windows, extended_features, APP_MAP, FS

OUT = Path(__file__).parent / "results"
WIN, STEP = 5 * FS, 1 * FS     # okno 5 s, krok 1 s
SMOOTH = 9                      # długość filtra modalnego [predykcje = s]
MIN_SEG = 15                    # minimalna długość sesji [s]
GATE_ON, GATE_OFF, GATE_HOLD = 1.0, 0.6, 10   # m/s^2, m/s^2, s
LABELS = ["Chód", "Bieg", "Odpoczynek"]
COLORS = {"Chód": "#4C72B0", "Bieg": "#DD8452", "Odpoczynek": "#BBBBBB"}


def runs(seq):
    """Zamienia sekwencję etykiet na listę sesji (etykieta, start, koniec) – koniec wyłączny."""
    out, s = [], 0
    for i in range(1, len(seq) + 1):
        if i == len(seq) or seq[i] != seq[s]:
            out.append((seq[s], s, i)); s = i
    return out


def modal_filter(seq, k):
    h = k // 2
    return np.array([Counter(seq[max(0, i - h):i + h + 1]).most_common(1)[0][0] for i in range(len(seq))])


def drop_short(seq, min_len):
    seq = seq.copy()
    changed = True
    while changed:
        changed = False
        r = runs(seq)
        for j, (lab, s, e) in enumerate(r):
            if e - s < min_len and len(r) > 1:
                nb = r[j - 1][0] if j > 0 else r[j + 1][0]
                seq[s:e] = nb; changed = True
                break
    return seq


def motion_gate(mag_std):
    """Automat SLEEP/ACTIVE z histerezą. Zwraca maskę: True = ACTIVE (uruchom klasyfikator)."""
    active, quiet, out = False, 0, []
    for v in mag_std:
        if not active and v > GATE_ON:
            active, quiet = True, 0
        elif active:
            quiet = quiet + 1 if v < GATE_OFF else 0
            if quiet >= GATE_HOLD:
                active = False
        out.append(active)
    return np.array(out)


def seg_metrics(true, pred):
    """IoU i błąd granic dla prawdziwych sesji (≥ MIN_SEG s) dopasowanych do sesji predykcji."""
    ious, bounds = [], []
    pr = runs(pred)
    for lab, s, e in runs(true):
        if e - s < MIN_SEG:
            continue
        best = max(((min(e, pe) - max(s, ps)) / (max(e, pe) - min(s, ps)), ps, pe)
                   for pl, ps, pe in pr if pl == lab and pe > s and ps < e) if any(
            pl == lab and pe > s and ps < e for pl, ps, pe in pr) else (0.0, None, None)
        ious.append(best[0])
        if best[1] is not None:
            bounds += [abs(best[1] - s), abs(best[2] - e)]
    return ious, bounds


def main():
    df = load_wisdm()
    users = df.user.unique()
    results = {"raw": [], "smooth": []}
    per_user_store = {}
    all_true, all_raw, all_smooth, all_gate, all_restlike = [], [], [], [], []
    ious_raw, ious_s, b_raw, b_s = [], [], [], []
    dur_true, dur_pred = Counter(), Counter()
    n_true_seg = n_raw_seg = n_s_seg = 0

    for fold, (tr_u, te_u) in enumerate(GroupKFold(5).split(users, groups=users)):
        tr = df[df.user.isin(users[tr_u])]
        Xw, yw, _, _, _ = make_windows(tr, win=WIN)
        clf = RandomForestClassifier(300, n_jobs=-1, random_state=42).fit(extended_features(Xw), yw)
        for u in users[te_u]:
            g = df[df.user == u]
            a = g[["x", "y", "z"]].to_numpy(np.float32)
            acts = g.activity.to_numpy()
            starts = np.arange(0, len(a) - WIN + 1, STEP)
            if len(starts) < 30:
                continue
            Xs = np.stack([a[s:s + WIN] for s in starts])
            true = np.array([APP_MAP[acts[s + WIN // 2]] for s in starts])
            mag_std = np.linalg.norm(Xs, axis=2).std(1)
            gate = motion_gate(mag_std)
            raw = np.full(len(starts), "Odpoczynek", dtype=object)
            if gate.any():
                raw[gate] = np.vectorize(APP_MAP.get)(clf.predict(extended_features(Xs[gate])))
            raw = raw.astype(str)
            smooth = drop_short(modal_filter(raw, SMOOTH), MIN_SEG)
            all_true += list(true); all_raw += list(raw); all_smooth += list(smooth); all_gate += list(gate)
            all_restlike += list(true == "Odpoczynek")
            i1, bb1 = seg_metrics(true, raw); i2, bb2 = seg_metrics(true, smooth)
            ious_raw += i1; ious_s += i2; b_raw += bb1; b_s += bb2
            n_true_seg += len(runs(true)); n_raw_seg += len(runs(raw)); n_s_seg += len(runs(smooth))
            for lab in LABELS:
                dur_true[lab] += int((true == lab).sum()); dur_pred[lab] += int((smooth == lab).sum())
            per_user_store[int(u)] = (true, raw, smooth, gate)
        print(f"fold {fold + 1}/5 gotowy")

    T, R, S, G, RL = map(np.array, (all_true, all_raw, all_smooth, all_gate, all_restlike))
    summary = {
        "seconds_total": int(len(T)),
        "acc_per_second_raw": float((T == R).mean() * 100),
        "acc_per_second_smoothed": float((T == S).mean() * 100),
        "segments_true": n_true_seg, "segments_pred_raw": n_raw_seg, "segments_pred_smoothed": n_s_seg,
        "mean_iou_raw": float(np.mean(ious_raw)), "mean_iou_smoothed": float(np.mean(ious_s)),
        "median_boundary_err_s_raw": float(np.median(b_raw)), "median_boundary_err_s_smoothed": float(np.median(b_s)),
        "duration_true_min": {k: round(v / 60, 1) for k, v in dur_true.items()},
        "duration_pred_min": {k: round(v / 60, 1) for k, v in dur_pred.items()},
        "duration_err_pct": {k: round((dur_pred[k] - dur_true[k]) / dur_true[k] * 100, 1) for k in LABELS},
        "gate_sleep_fraction_pct": float((~G).mean() * 100),
        "gate_sleep_on_rest_pct": float((~G[RL]).mean() * 100),
        "gate_sleep_on_motion_pct": float((~G[~RL]).mean() * 100),
        "params": dict(win_s=WIN / FS, step_s=STEP / FS, smooth=SMOOTH, min_seg_s=MIN_SEG,
                       gate_on=GATE_ON, gate_off=GATE_OFF, gate_hold_s=GATE_HOLD),
    }
    (OUT / "segmentation_summary.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False))
    print(json.dumps(summary, indent=2, ensure_ascii=False))

    # Oś czasu dla osoby z największą liczbą przejść między aktywnościami
    u = max(per_user_store, key=lambda k: len(runs(per_user_store[k][0])))
    true, raw, smooth, gate = per_user_store[u]
    n = min(len(true), 1500)
    (OUT / "segmentation_timeline.json").write_text(json.dumps({
        "user": int(u), "seconds": int(n),
        "true": [list(map(lambda v: v if isinstance(v, str) else int(v), r)) for r in runs(true[:n])],
        "raw": [list(map(lambda v: v if isinstance(v, str) else int(v), r)) for r in runs(raw[:n])],
        "smooth": [list(map(lambda v: v if isinstance(v, str) else int(v), r)) for r in runs(smooth[:n])],
        "sleep": [[int(s), int(e)] for lab, s, e in runs(np.where(gate[:n], "A", "S")) if lab == "S"],
    }, ensure_ascii=False))
    fig, ax = plt.subplots(figsize=(11, 2.9))
    rows = [("Etykiety rzeczywiste", true), ("Predykcja surowa (co 1 s)", raw),
            ("Po wygładzeniu i scaleniu", smooth)]
    for i, (name, seq) in enumerate(rows):
        for lab, s, e in runs(seq[:n]):
            ax.broken_barh([(s / 60, (e - s) / 60)], (len(rows) - i, 0.8), color=COLORS[lab])
    for lab, s, e in runs(np.where(gate[:n], "A", "S")):
        if lab == "S":
            ax.broken_barh([(s / 60, (e - s) / 60)], (0.2, 0.5), color="#333333")
    ax.set_yticks([0.45] + [len(rows) - i + 0.4 for i in range(len(rows))])
    ax.set_yticklabels(["Tryb SLEEP (bramka)"] + [r[0] for r in rows])
    ax.set_xlabel("Czas [min]")
    ax.set_title(f"Segmentacja – użytkownik {u} (niewidziany w treningu)", fontsize=10)
    from matplotlib.patches import Patch
    ax.legend(handles=[Patch(color=c, label=l) for l, c in COLORS.items()], ncol=3, fontsize=8,
              loc="upper center", bbox_to_anchor=(0.5, -0.32), frameon=False)
    fig.tight_layout(); fig.savefig(OUT / "segmentation_timeline.png", dpi=200); plt.close(fig)


if __name__ == "__main__":
    main()
