"""Baseline klasyfikacji aktywności na WISDM v1.1 (Kwapisz i in., 2011).

Dwa protokoły walidacji:
  * 10-fold CV losowy (stratyfikowany) – jak w pracy Kwapisz i in., umożliwia porównanie,
    ale okna tej samej osoby trafiają do treningu i testu (zawyżony wynik);
  * GroupKFold po użytkownikach (10 foldów) – test na osobach niewidzianych w treningu,
    czyli scenariusz docelowej aplikacji.

Uruchomienie:  python ml/wisdm_baseline.py
"""
from __future__ import annotations

import json
import time
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix, ConfusionMatrixDisplay
from sklearn.model_selection import StratifiedKFold, GroupKFold, cross_val_predict
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

from wisdm_common import load_wisdm, make_windows, kwapisz_features, extended_features, CLASSES, APP_MAP

OUT = Path(__file__).parent / "results"
OUT.mkdir(exist_ok=True)
SEED = 42

MODELS = {
    "Większościowy (straw man)": lambda: DummyClassifier(strategy="most_frequent"),
    "Drzewo decyzyjne (~J48)": lambda: DecisionTreeClassifier(random_state=SEED, min_samples_leaf=2),
    "Regresja logistyczna": lambda: make_pipeline(StandardScaler(), LogisticRegression(max_iter=3000)),
    "MLP": lambda: make_pipeline(StandardScaler(), MLPClassifier((64,), max_iter=1000, random_state=SEED)),
    "Random Forest": lambda: RandomForestClassifier(300, n_jobs=-1, random_state=SEED),
    "Gradient Boosting": lambda: HistGradientBoostingClassifier(random_state=SEED),
}

# Wyniki z pracy Kwapisz i in. (2011), Tabela 2 – dokładność, 10-fold CV, Weka
PAPER = {"Drzewo decyzyjne (~J48)": 85.1, "Regresja logistyczna": 78.1, "MLP": 91.7,
         "Większościowy (straw man)": 37.2}


def evaluate(F, y, users, protocol):
    cv = (StratifiedKFold(10, shuffle=True, random_state=SEED) if protocol == "random"
          else GroupKFold(10))
    res, preds = {}, {}
    for name, mk in MODELS.items():
        t = time.time()
        p = cross_val_predict(mk(), F, y, cv=cv, groups=users if protocol == "user" else None, n_jobs=1)
        preds[name] = p
        res[name] = dict(acc=accuracy_score(y, p) * 100, f1=f1_score(y, p, average="macro") * 100,
                         t=time.time() - t)
        print(f"  [{protocol}] {name:28s} acc={res[name]['acc']:.1f}%  F1={res[name]['f1']:.1f}%  ({res[name]['t']:.0f}s)")
    return res, preds


def plot_cm(y, p, labels, title, fname):
    cm = confusion_matrix(y, p, labels=labels, normalize="true") * 100
    fig, ax = plt.subplots(figsize=(6.4, 5.4))
    ConfusionMatrixDisplay(cm, display_labels=labels).plot(ax=ax, cmap="Blues", values_format=".0f", colorbar=False)
    ax.set_title(title, fontsize=11)
    ax.set_xlabel("Predykcja"); ax.set_ylabel("Etykieta rzeczywista")
    plt.setp(ax.get_xticklabels(), rotation=30, ha="right")
    fig.tight_layout(); fig.savefig(OUT / fname, dpi=200); plt.close(fig)


def plot_comparison(summary):
    """Literatura vs losowy CV vs walidacja po użytkownikach."""
    names = [n for n in MODELS]
    rnd = [summary["results"]["43 cechy (Kwapisz) | random"][n]["acc"] for n in names]
    usr = [summary["results"]["43 cechy (Kwapisz) | user"][n]["acc"] for n in names]
    usr_ext = [summary["results"]["Cechy rozszerzone | user"][n]["acc"] for n in names]
    pap = [PAPER.get(n, np.nan) for n in names]
    xs = np.arange(len(names)); w = 0.2
    fig, ax = plt.subplots(figsize=(10, 5))
    ax.bar(xs - 1.5 * w, pap, w, label="Kwapisz i in. 2011 (10-fold)", color="#999999")
    ax.bar(xs - 0.5 * w, rnd, w, label="Nasze – 43 cechy, 10-fold losowy", color="#8FB3DE")
    ax.bar(xs + 0.5 * w, usr, w, label="Nasze – 43 cechy, po użytkownikach", color="#4C72B0")
    ax.bar(xs + 1.5 * w, usr_ext, w, label="Nasze – cechy rozszerz., po użytkownikach", color="#DD8452")
    ax.set_xticks(xs); ax.set_xticklabels(names, rotation=15, ha="right", fontsize=9)
    ax.set_ylabel("Dokładność [%]"); ax.set_ylim(0, 100); ax.legend(fontsize=8, loc="upper center", bbox_to_anchor=(0.5, -0.28), ncol=2, frameon=False)
    ax.set_title("Baseline na WISDM v1.1 – 6 klas, okno 10 s", fontsize=11)
    fig.tight_layout(); fig.savefig(OUT / "baseline_comparison.png", dpi=200); plt.close(fig)



def main():
    t0 = time.time()
    df = load_wisdm()
    print(f"Wczytano {len(df):,} próbek, {df.user.nunique()} użytkowników, {df.segment.nunique()} segmentów")
    dist = df.activity.value_counts(normalize=True).mul(100).round(1).to_dict()
    print("Rozkład klas [%]:", dist)

    X, y, users, _, _ = make_windows(df, win=200)  # 10 s jak w pracy
    print(f"Okna 10 s: {len(X)}")
    feats = {"43 cechy (Kwapisz)": kwapisz_features(X), "Cechy rozszerzone": extended_features(X)}
    print(f"Cechy policzone ({time.time() - t0:.0f}s)")

    summary = {"n_samples": int(len(df)), "n_users": int(df.user.nunique()), "n_windows": int(len(X)),
               "class_dist": dist, "window_class_counts": {c: int((y == c).sum()) for c in CLASSES},
               "results": {}}
    best_preds = None
    for fname, F in feats.items():
        print(f"== {fname} ({F.shape[1]} cech)")
        for protocol in ("random", "user"):
            r, p = evaluate(F, y, users, protocol)
            summary["results"][f"{fname} | {protocol}"] = r
            if fname == "Cechy rozszerzone" and protocol == "user":
                best_preds = p

    # Macierze pomyłek – Random Forest, cechy rozszerzone, walidacja po użytkownikach
    p = best_preds["Random Forest"]
    plot_cm(y, p, CLASSES, "Random Forest – 6 klas WISDM\n(walidacja po użytkownikach)", "cm_rf_6classes.png")
    y_app, p_app = np.vectorize(APP_MAP.get)(y), np.vectorize(APP_MAP.get)(p)
    app_labels = ["Chód", "Bieg", "Odpoczynek"]
    plot_cm(y_app, p_app, app_labels, "Random Forest – klasy aplikacji\n(walidacja po użytkownikach)", "cm_rf_app.png")
    summary["app_classes_rf_user"] = dict(acc=accuracy_score(y_app, p_app) * 100,
                                          f1=f1_score(y_app, p_app, average="macro") * 100)
    summary["per_class_f1_rf_user"] = dict(zip(CLASSES, (f1_score(y, p, labels=CLASSES, average=None) * 100).round(1)))

    # Rozrzut dokładności między użytkownikami
    per_user = {int(u): accuracy_score(y[users == u], p[users == u]) * 100 for u in np.unique(users)}
    summary["per_user_acc_rf"] = per_user
    fig, ax = plt.subplots(figsize=(8, 3.2))
    vals = sorted(per_user.values())
    ax.bar(range(len(vals)), vals, color="#4C72B0")
    ax.axhline(np.mean(vals), color="k", ls="--", lw=1, label=f"średnia {np.mean(vals):.1f}%")
    ax.set_ylabel("Dokładność [%]"); ax.set_xlabel("Użytkownik (posortowane)")
    ax.set_title("Random Forest – dokładność dla poszczególnych osób (niewidzianych w treningu)", fontsize=10)
    ax.set_ylim(0, 100); ax.legend(loc="lower right"); fig.tight_layout()
    fig.savefig(OUT / "per_user_acc.png", dpi=200); plt.close(fig)

    plot_comparison(summary)

    (OUT / "baseline_summary.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False, default=float))
    print(f"Gotowe w {time.time() - t0:.0f}s. Wyniki w {OUT}")


if __name__ == "__main__":
    main()
