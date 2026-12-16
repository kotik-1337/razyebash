# -*- coding: utf-8 -*-
"""Спектральный анализ реальных образцов отрыжки и пердежа.

Запуск (из корня репозитория):
    pip install numpy scipy matplotlib soundfile
    FFMPEG=/path/to/ffmpeg python docs/audio-research/analyze_samples.py

Скрипт декодирует файлы из samples/ в моно WAV 44.1 кГц через ffmpeg,
считает акустические метрики, сохраняет metrics.json и строит графики в figures/.
"""
import json
import math
import os
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timezone

import numpy as np
import soundfile as sf
from scipy import signal
from scipy.ndimage import median_filter

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

BASE = os.path.dirname(os.path.abspath(__file__))
SAMPLES_DIR = os.path.join(BASE, "samples")
FIG_DIR = os.path.join(BASE, "figures")
CACHE_DIR = os.path.join(tempfile.gettempdir(), "razyebash-audio-cache")
os.makedirs(FIG_DIR, exist_ok=True)
os.makedirs(CACHE_DIR, exist_ok=True)

FFMPEG = os.environ.get("FFMPEG") or shutil.which("ffmpeg")
if not FFMPEG:
    for cand in (r"C:\ffmpeg\bin\ffmpeg.exe", "/usr/bin/ffmpeg", "/usr/local/bin/ffmpeg"):
        if os.path.exists(cand):
            FFMPEG = cand
            break
if not FFMPEG:
    sys.exit("ffmpeg не найден: задайте переменную окружения FFMPEG")

SR = 44100
plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "font.size": 9.5,
    "axes.titlesize": 10.5,
    "axes.labelsize": 9.5,
    "figure.facecolor": "white",
    "axes.facecolor": "#fbfaf7",
    "axes.edgecolor": "#4a4a4a",
    "axes.grid": True,
    "grid.alpha": 0.25,
    "grid.linewidth": 0.6,
})
COL_BURP = "#d9480f"
COL_FART = "#2b8a3e"

SAMPLES = [
    # ---------------- burps ----------------
    {
        "id": "burp_ezwa", "kind": "burp", "main": True,
        "file": "burp_burp_ezwa.ogg", "title": "Burp", "author": "ezwa",
        "license": "Public domain", "license_url": "",
        "source_url": "https://commons.wikimedia.org/wiki/File:Burp.ogg",
        "date": "2008-11-12", "id_label": "B1",
        "segment": (0.15, 0.72),
        "note": "Короткая одиночная отрыжка; Wikimedia Commons / PDSounds.",
    },
    {
        "id": "burp_jeuwre", "kind": "burp", "main": True,
        "file": "burp_burping10_jeuwre.ogg", "title": "Burping10", "author": "Jeuwre",
        "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
        "source_url": "https://commons.wikimedia.org/wiki/File:Burping10.ogg",
        "date": "2017-07-13", "id_label": "B2",
        "segment": (0.34, 0.86),
        "note": "Одиночная отрыжка, чистая запись.",
    },
    {
        "id": "burp_hotxstrike", "kind": "burp", "main": True,
        "file": "burp_burp_hotxstrike.opus", "title": "Burp", "author": "HoTxStrike",
        "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
        "source_url": "https://commons.wikimedia.org/wiki/File:Burp.opus",
        "date": "2019-03-28", "id_label": "B3",
        "segment": (0.66, 2.02),
        "note": "«Just a normal human burp»; взята первая длинная отрыжка, в файле есть ещё вторая.",
    },
    {
        "id": "burp_roaring", "kind": "burp", "main": False,
        "file": "burp_roaring_yukterez.ogg", "title": "Roaring Burps", "author": "Yukterez",
        "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
        "source_url": "https://commons.wikimedia.org/wiki/File:Roaring_Burps.ogg",
        "date": "2017-09-07", "id_label": "B4",
        "segment": (11.95, 14.05),
        "note": "Серия из 12 отрыжек возрастающей силы; для анализа вырезана 5-я (12.06–13.96 с).",
    },
    # ---------------- farts ----------------
    {
        "id": "fart_aimee", "kind": "fart", "main": True,
        "file": "fart_aimee_platypus.ogg", "title": "Flatulence d'Aimée", "author": "PlatypussyPatrick",
        "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
        "source_url": "https://commons.wikimedia.org/wiki/File:Flatulence_d%27Aim%C3%A9e.ogg",
        "date": "2020-10-30", "id_label": "F1",
        "segment": (0.12, 1.16),
        "note": "Одиночный выраженный пердёж, 1.3 с.",
    },
    {
        "id": "fart_jjzh", "kind": "fart", "main": True,
        "file": "fart_jjzh_prononcateur.ogg", "title": "Flatulences 03°2° JJZh", "author": "Prononcateur",
        "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
        "source_url": "https://commons.wikimedia.org/wiki/File:Flatulences_03%C2%B02%C2%B0_JJZh.ogg",
        "date": "2021-09-12", "id_label": "F2",
        "segment": (0.25, 1.45),
        "note": "Пердёж с заметным плавным уходом тона вниз.",
    },
    {
        "id": "fart_human", "kind": "fart", "main": True,
        "file": "fart_human_panigrahi.wav", "title": "Human fart", "author": "Subhashish Panigrahi",
        "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
        "source_url": "https://commons.wikimedia.org/wiki/File:Human_fart.wav",
        "date": "2019-08-06", "id_label": "F3",
        "segment": (0.0, 0.43),
        "note": "Короткий одиночный пердёж, 0.43 с.",
    },
    {
        "id": "fart_elcharpi", "kind": "fart", "main": False,
        "file": "fart_fart_elcharpi.ogg", "title": "Fart", "author": "El Charpi",
        "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
        "source_url": "https://commons.wikimedia.org/wiki/File:Fart.ogg",
        "date": "2017-05-21", "id_label": "F4",
        "segment": (0.0, 0.40),
        "note": "Очень короткий сухой пердёж (активная часть ~0.28 с), яркий по верхам.",
    },
    {
        "id": "fart_flatus", "kind": "fart", "main": False,
        "file": "fart_flatus_johnsumisu.wav", "title": "Flatus", "author": "JohnSumisu",
        "license": "CC BY-SA 3.0", "license_url": "https://creativecommons.org/licenses/by-sa/3.0/",
        "source_url": "https://commons.wikimedia.org/wiki/File:Flatus.wav",
        "date": "2013-09-27", "id_label": "F5",
        "segment": (0.15, 0.50),
        "note": "Несколько событий в файле; для анализа вырезано первое (0.18–0.45 с). Низкочастотный «булькающий» тембр.",
    },
    {
        "id": "fart_flatulence", "kind": "fart", "main": False,
        "file": "fart_flatulence_johnsumisu.wav", "title": "Flatulence", "author": "JohnSumisu",
        "license": "CC BY-SA 3.0", "license_url": "https://creativecommons.org/licenses/by-sa/3.0/",
        "source_url": "https://commons.wikimedia.org/wiki/File:Flatulence.wav",
        "date": "2014-02-18", "id_label": "F6",
        "segment": (0.0, 3.41),
        "note": "Длинный протяжный пердёж (3.4 с) с быстрой пульсацией ~60 Гц.",
    },
]


# ---------------------------------------------------------------------------
# Декодирование
# ---------------------------------------------------------------------------
def decode(sample):
    src = os.path.join(SAMPLES_DIR, sample["file"])
    base = os.path.splitext(sample["file"])[0]
    out = os.path.join(CACHE_DIR, base + ".wav")
    if not (os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src)):
        cmd = [FFMPEG, "-y", "-v", "error", "-i", src, "-ac", "1", "-ar", str(SR),
               "-c:a", "pcm_s16le", out]
        subprocess.run(cmd, check=True)
    x, sr = sf.read(out)
    return x.astype(np.float64), sr


# ---------------------------------------------------------------------------
# Анализ
# ---------------------------------------------------------------------------
def levinson(r, order):
    a = np.zeros(order + 1)
    a[0] = 1.0
    e = float(r[0])
    if e <= 0:
        return a
    for i in range(1, order + 1):
        acc = r[i] + np.dot(a[1:i], r[i - 1:0:-1])
        k = -acc / e
        anew = a.copy()
        for j in range(1, i):
            anew[j] = a[j] + k * a[i - j]
        anew[i] = k
        a = anew
        e *= (1.0 - k * k)
        if e <= 1e-12:
            break
    return a


def lpc_formant_frames(seg, sr):
    """LPC-оценка первых трёх формант по кадрам 25 мс с шагом 10 мс."""
    y = signal.resample_poly(seg, 1, 4)
    fs = sr / 4.0
    frame_len = int(0.025 * fs)
    hop = int(0.010 * fs)
    order = 14
    frames = []
    for start in range(0, len(y) - frame_len, hop):
        frame = y[start:start + frame_len].copy()
        if np.sqrt(np.mean(frame ** 2) + 1e-12) < 0.02:
            continue
        frame = np.append(frame[0], frame[1:] - 0.97 * frame[:-1])
        frame *= np.hamming(len(frame))
        r = np.correlate(frame, frame, mode="full")[len(frame) - 1:len(frame) + order]
        if r[0] <= 0:
            continue
        r = r / r[0]
        a = levinson(r, order)
        roots = np.roots(a)
        roots = roots[np.imag(roots) > 0.01]
        freqs = np.angle(roots) * fs / (2.0 * np.pi)
        bws = -np.log(np.abs(roots) + 1e-12) * fs / np.pi
        keep = (freqs > 200) & (freqs < 4200) & (bws < 500)
        freqs = np.sort(freqs[keep])
        if len(freqs) >= 3:
            frames.append((start / fs, float(freqs[0]), float(freqs[1]), float(freqs[2])))
    return frames


def analyze_sample(sample):
    x_full, sr = decode(sample)
    x_full = x_full - x_full.mean()
    peak = float(np.max(np.abs(x_full))) or 1.0
    x_full = x_full / peak
    a, b = sample["segment"]
    i0, i1 = int(a * sr), int(b * sr)
    seg = x_full[i0:i1].copy()
    dur_total = len(x_full) / sr
    dur = len(seg) / sr

    # STFT
    nperseg, noverlap, nfft = 2048, 1536, 4096
    f, t, Z = signal.stft(seg, fs=sr, nperseg=nperseg, noverlap=noverlap, nfft=nfft, window="hann")
    P = (np.abs(Z) ** 2)
    frame_power = P.sum(axis=0) + 1e-20
    centroid_frames = (f[:, None] * P).sum(axis=0) / frame_power
    centroid_median = float(np.median(centroid_frames))
    centroid_mean = float(np.mean(centroid_frames))

    # rolloff 85/95 %
    cum = np.cumsum(P, axis=0)
    roll85, roll95 = [], []
    for k in range(P.shape[1]):
        tot = cum[-1, k]
        if tot <= 0:
            continue
        roll85.append(float(f[min(np.searchsorted(cum[:, k], 0.85 * tot), len(f) - 1)]))
        roll95.append(float(f[min(np.searchsorted(cum[:, k], 0.95 * tot), len(f) - 1)]))

    # spectral flatness
    flat = []
    for k in range(P.shape[1]):
        pk = P[1:, k] + 1e-20
        flat.append(float(np.exp(np.mean(np.log(pk))) / np.mean(pk)))

    # autocorrelation f0
    y = signal.resample_poly(seg, 1, 4)
    fs2 = sr / 4.0
    fl = int(0.040 * fs2)
    hop = int(0.015 * fs2)
    f0s = []
    for st in range(0, len(y) - fl, hop):
        fr = y[st:st + fl]
        if np.sqrt(np.mean(fr ** 2) + 1e-12) < 0.04:
            continue
        fr = fr - fr.mean()
        fr *= np.hanning(len(fr))
        ac = np.correlate(fr, fr, mode="full")[len(fr) - 1:]
        ac /= (ac[0] + 1e-12)
        lo = int(fs2 / 450.0)
        hi = int(fs2 / 55.0)
        if hi >= len(ac) or hi <= lo:
            continue
        k = lo + int(np.argmax(ac[lo:hi]))
        if ac[k] > 0.25:
            f0s.append(float(fs2 / k))

    # envelope modulation 2..120 Hz (RMS 6 ms, hop 2 ms)
    win_env = max(1, int(0.006 * sr))
    env = np.sqrt(np.convolve(seg * seg, np.ones(win_env) / win_env, mode="same")[::int(0.002 * sr)])
    env_plot = env.copy()
    env0 = env - env.mean()
    env0 *= np.hanning(len(env0))
    ef = np.fft.rfftfreq(len(env0), d=0.002)
    eP = np.abs(np.fft.rfft(env0)) ** 2
    m = (ef >= 2) & (ef <= 120)
    em, ePm = ef[m], eP[m]
    pk_idx = signal.find_peaks(ePm, distance=2)[0]
    ePmax = float(ePm.max()) if len(ePm) else 1.0
    mod_peaks = sorted([(float(ePm[i]), float(em[i])) for i in pk_idx], reverse=True)[:3]
    mod_peaks_out = [{"freq_hz": round(fr, 1), "rel": round(p / max(ePmax, 1e-20), 3)} for p, fr in mod_peaks]

    # low-band dominant frequency track (50..700 Hz)
    band = (f >= 50) & (f <= 700)
    fb = f[band]
    low_track, low_times = [], []
    for k in range(P.shape[1]):
        if frame_power[k] <= 1e-10:
            continue
        low_track.append(float(fb[int(np.argmax(P[band, k]))]))
        low_times.append(float(t[k]))
    low_track = np.array(low_track)
    low_times = np.array(low_times)
    n3 = max(1, len(low_track) // 3)
    low_early = float(np.median(low_track[:n3])) if len(low_track) else 0.0
    low_late = float(np.median(low_track[-n3:])) if len(low_track) else 0.0
    low_delta_pct = ((low_late - low_early) / low_early * 100.0) if low_early > 0 else 0.0

    # band energies from mean power spectrum
    total = float(P.mean(axis=1).sum()) + 1e-20
    bands_def = [(0, 150), (150, 300), (300, 600), (600, 1200),
                 (1200, 2400), (2400, 5000), (5000, 10000)]
    bands = []
    for lo, hi in bands_def:
        val = float(P[(f >= lo) & (f < hi)].mean(axis=1).sum() / total * 100.0)
        bands.append({"lo": lo, "hi": hi, "pct": round(val, 1)})

    # HF ratios
    meanP = P.mean(axis=1) + 1e-20
    hf25 = float(meanP[f > 2500].sum() / total)
    hf5 = float(meanP[f > 5000].sum() / total)

    # dominant frequency in average spectrum (60..6000 Hz)
    mdom = (f >= 60) & (f <= 6000)
    dom = float(f[mdom][int(np.argmax(meanP[mdom]))])

    out = {
        "duration_total_s": round(dur_total, 2),
        "segment_s": [a, b],
        "duration_analyzed_s": round(dur, 2),
        "rms_db": round(float(20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-12)), 1),
        "spectral_centroid_median_hz": round(centroid_median),
        "spectral_centroid_mean_hz": round(centroid_mean),
        "rolloff85_median_hz": round(float(np.median(roll85))) if roll85 else 0,
        "rolloff95_median_hz": round(float(np.median(roll95))) if roll95 else 0,
        "spectral_flatness_median": round(float(np.median(flat)), 4) if flat else 0,
        "dominant_freq_hz": round(dom),
        "hf_ratio_gt2500": round(hf25, 3),
        "hf_ratio_gt5000": round(hf5, 3),
        "f0_median_hz": round(float(np.median(f0s)), 1) if f0s else None,
        "f0_iqr_hz": [round(float(np.percentile(f0s, 25)), 1), round(float(np.percentile(f0s, 75)), 1)] if f0s else None,
        "envelope_modulation_peaks": mod_peaks_out,
        "envelope_modulation_dominant_hz": mod_peaks_out[0]["freq_hz"] if mod_peaks_out else None,
        "low_band_early_hz": round(low_early),
        "low_band_late_hz": round(low_late),
        "low_band_delta_pct": round(low_delta_pct, 1),
        "band_energy_pct": bands,
    }

    curves = {
        "f": f, "t": t, "P": P, "meanP": meanP, "seg": seg, "dur": dur,
        "centroid_median": centroid_median, "roll95": out["rolloff95_median_hz"],
        "env_mod_f": em, "env_mod_p": ePm / max(ePmax, 1e-20),
        "low_track": low_track, "low_times": low_times,
        "low_early": low_early, "low_late": low_late, "low_delta_pct": low_delta_pct,
    }

    if sample["kind"] == "burp":
        frames = lpc_formant_frames(seg, sr)
        out["lpc_formants"] = {}
        if frames:
            arr = np.array(frames)
            ft = arr[:, 0]
            def med_between(t0, t1, col):
                sel = arr[(ft >= t0) & (ft <= t1), col]
                return round(float(np.median(sel))) if len(sel) else None
            out["lpc_formants"] = {
                "early": [med_between(0, dur * 0.33, i) for i in (1, 2, 3)],
                "mid": [med_between(dur * 0.25, dur * 0.75, i) for i in (1, 2, 3)],
                "late": [med_between(dur * 0.66, dur, i) for i in (1, 2, 3)],
                "all": [med_between(0, dur, i) for i in (1, 2, 3)],
            }
            curves["formant_frames"] = frames
    return out, curves, x_full


# ---------------------------------------------------------------------------
# Графики
# ---------------------------------------------------------------------------
def title_for(sample, metrics):
    return ("%s · %s (%s) · %.2f с" % (
        sample["id_label"], sample["title"], sample["license"], metrics["duration_analyzed_s"]))


def plot_wave_and_spec(ax_w, ax_s, sample, metrics, curves, cmap="magma"):
    seg = curves["seg"]
    dur = curves["dur"]
    t = np.linspace(0, dur, len(seg))
    color = COL_BURP if sample["kind"] == "burp" else COL_FART
    ax_w.plot(t, seg, color=color, linewidth=0.7)
    ax_w.set_xlim(0, dur)
    ax_w.set_ylim(-1.05, 1.05)
    ax_w.set_ylabel("Амплитуда")
    ax_w.set_title(title_for(sample, metrics), loc="left", fontweight="bold")
    ax_w.grid(alpha=0.2)

    f = curves["f"]
    PdB = 10 * np.log10(curves["P"] + 1e-12)
    fmax = 8000
    m = f <= fmax
    vmax = float(PdB[m].max())
    vmin = vmax - 65.0
    im = ax_s.imshow(PdB[m], origin="lower", aspect="auto",
                     extent=[0, dur, 0, fmax / 1000.0], cmap=cmap, vmin=vmin, vmax=vmax,
                     interpolation="bilinear")
    ax_s.set_ylabel("Частота, кГц")
    ax_s.set_yticks([0, 2, 4, 6, 8])
    ax_s.set_xlabel("Время, с")
    ax_s.grid(False)
    cb = plt.colorbar(im, ax=ax_s, fraction=0.035, pad=0.015)
    cb.ax.tick_params(labelsize=7)
    cb.set_label("дБ", fontsize=7.5)
    return im


def describe_metrics(sample, m):
    parts = []
    if sample["kind"] == "burp":
        parts.append("f0≈%s Гц" % m["f0_median_hz"])
        parts.append("центроид≈%s Гц" % m["spectral_centroid_median_hz"])
        fm = m.get("lpc_formants") or {}
        if fm.get("all") and all(v is not None for v in fm["all"]):
            parts.append("F1/F2/F3≈%s/%s/%s Гц" % tuple(fm["all"]))
        parts.append("rolloff95≈%s Гц" % m["rolloff95_median_hz"])
    else:
        parts.append("f0≈%s Гц" % m["f0_median_hz"])
        parts.append("центроид≈%s Гц" % m["spectral_centroid_median_hz"])
        parts.append("модуляция≈%s Гц" % m["envelope_modulation_dominant_hz"])
        parts.append("rolloff95≈%s Гц" % m["rolloff95_median_hz"])
        parts.append("дрейф %+.0f%%" % m["low_band_delta_pct"])
    return " · ".join(parts)


def make_overview(samples, metrics_by_id, curves_by_id, filename, main_ids):
    n = len(main_ids)
    fig = plt.figure(figsize=(13.0, 3.15 * n + 0.7), dpi=135)
    gs = fig.add_gridspec(n, 2, width_ratios=[1.0, 2.25], hspace=0.62, wspace=0.16,
                          left=0.065, right=0.955, top=0.93, bottom=0.07)
    for row, sid in enumerate(main_ids):
        s = next(x for x in samples if x["id"] == sid)
        m = metrics_by_id[sid]
        aw = fig.add_subplot(gs[row, 0])
        asp = fig.add_subplot(gs[row, 1])
        plot_wave_and_spec(aw, asp, s, m, curves_by_id[sid])
        if row == n - 1:
            aw.set_xlabel("Время, с")
        asp.text(0.995, -0.30, describe_metrics(s, m), transform=asp.transAxes,
                 ha="right", va="top", fontsize=7.4, color="#444")
    fig.suptitle("Отрыжки: волновые формы и спектрограммы (0–8 кГц)" if samples[0]["kind"] == "burp"
                 else "Пердежи: волновые формы и спектрограммы (0–8 кГц)",
                 fontsize=13, fontweight="bold", y=0.985)
    fig.savefig(os.path.join(FIG_DIR, filename), bbox_inches="tight")
    plt.close(fig)


def make_formants(samples, metrics_by_id, curves_by_id, filename):
    main_ids = ["burp_ezwa", "burp_jeuwre", "burp_hotxstrike"]
    fig, axes = plt.subplots(1, 3, figsize=(13.2, 4.4), dpi=135, sharey=True)
    for ax, sid in zip(axes, main_ids):
        s = next(x for x in samples if x["id"] == sid)
        m = metrics_by_id[sid]
        frames = curves_by_id[sid].get("formant_frames") or []
        arr = np.array(frames) if frames else np.zeros((0, 4))
        if len(arr):
            tt = arr[:, 0]
            for col, label, color in ((1, "F1", "#d9480f"), (2, "F2", "#1c7ed6"), (3, "F3", "#7048e8")):
                vals = median_filter(arr[:, col], size=5, mode="nearest") if len(arr) >= 5 else arr[:, col]
                ax.plot(tt, vals, label=label, color=color, linewidth=1.6)
        ax.set_title("%s · %s" % (s["id_label"], s["title"]), loc="left", fontweight="bold")
        ax.set_xlabel("Время, с")
        ax.set_ylim(0, 3600)
        ax.set_xlim(0, max(0.2, curves_by_id[sid]["dur"]))
        fm = m.get("lpc_formants") or {}
        if fm.get("early") and fm.get("late"):
            ax.text(0.02, 0.97,
                    "F1: %s→%s  F2: %s→%s  F3: %s→%s Гц" % (
                        fm["early"][0], fm["late"][0], fm["early"][1], fm["late"][1], fm["early"][2], fm["late"][2]),
                    transform=ax.transAxes, va="top", fontsize=7.2, color="#333")
        ax.grid(alpha=0.25)
    axes[0].set_ylabel("Частота формант, Гц")
    axes[-1].legend(loc="upper right", fontsize=8, framealpha=0.9)
    fig.suptitle("LPC-траектории формант реальных отрыжек (F1 / F2 / F3)", fontsize=13, fontweight="bold", y=1.02)
    fig.tight_layout()
    fig.savefig(os.path.join(FIG_DIR, filename), bbox_inches="tight")
    plt.close(fig)


def make_fart_modulation(samples, metrics_by_id, curves_by_id, filename):
    main_ids = ["fart_aimee", "fart_jjzh", "fart_human"]
    fig, axes = plt.subplots(3, 2, figsize=(12.6, 8.4), dpi=135)
    for row, sid in enumerate(main_ids):
        s = next(x for x in samples if x["id"] == sid)
        m = metrics_by_id[sid]
        c = curves_by_id[sid]
        ax = axes[row, 0]
        ax.plot(c["env_mod_f"], c["env_mod_p"], color=COL_FART, linewidth=1.6)
        ax.fill_between(c["env_mod_f"], c["env_mod_p"], color=COL_FART, alpha=0.18)
        ax.set_xlim(0, 120)
        ax.set_ylim(0, 1.08)
        ax.set_ylabel("Норм. мощность")
        ax.set_title("%s · модуляция огибающей" % s["id_label"], loc="left", fontweight="bold")
        peaks = m.get("envelope_modulation_peaks") or []
        if peaks:
            ptxt = ", ".join("%.1f Гц" % p["freq_hz"] for p in peaks[:2])
            ax.text(0.98, 0.93, "пики: " + ptxt, transform=ax.transAxes, ha="right", va="top", fontsize=7.6, color="#333")
        ax.grid(alpha=0.25)

        axr = axes[row, 1]
        if len(c["low_times"]):
            axr.plot(c["low_times"], c["low_track"], color="#2b8a3e", linewidth=1.5)
            axr.scatter([c["low_times"][0], c["low_times"][-1]], [c["low_track"][0], c["low_track"][-1]],
                        color="#0b7285", zorder=3, s=18)
        axr.set_ylabel("Доминирующая частота, Гц")
        axr.set_title("%s · низкочастотный трек (50–700 Гц)" % s["id_label"], loc="left", fontweight="bold")
        axr.text(0.02, 0.94,
                 "старт→финиш: %.0f→%.0f Гц (%+.0f%%)" % (c["low_early"], c["low_late"], c["low_delta_pct"]),
                 transform=axr.transAxes, va="top", fontsize=7.8, color="#333")
        axr.grid(alpha=0.25)
        if row == 2:
            ax.set_xlabel("Частота модуляции, Гц")
            axr.set_xlabel("Время, с")
    fig.suptitle("Пердежи: пульсация огибающей и плавный дрейф низкочастотного пика", fontsize=13, fontweight="bold", y=0.995)
    fig.tight_layout(rect=[0, 0, 1, 0.98])
    fig.savefig(os.path.join(FIG_DIR, filename), bbox_inches="tight")
    plt.close(fig)


def make_comparison(samples, metrics_by_id, curves_by_id, filename):
    burp_ids = ["burp_ezwa", "burp_jeuwre", "burp_hotxstrike"]
    fart_ids = ["fart_aimee", "fart_jjzh", "fart_human"]
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13.0, 4.8), dpi=135)

    # LTAS normalized dB, smoothed
    f = curves_by_id[burp_ids[0]]["f"]
    m = f <= 8000
    xs = f[m] / 1000.0
    def ltas_curve(sid):
        mp = curves_by_id[sid]["meanP"][m]
        db = 10 * np.log10(mp + 1e-20)
        db -= db.max()
        kernel = np.ones(31) / 31.0
        return np.convolve(db, kernel, mode="same")
    burps = np.array([ltas_curve(s) for s in burp_ids])
    farts = np.array([ltas_curve(s) for s in fart_ids])
    ax1.plot(xs, burps.mean(axis=0), color=COL_BURP, linewidth=2.0, label="Отрыжки: среднее")
    ax1.fill_between(xs, burps.min(axis=0), burps.max(axis=0), color=COL_BURP, alpha=0.18, label="Отрыжки: разброс")
    ax1.plot(xs, farts.mean(axis=0), color=COL_FART, linewidth=2.0, label="Пердежи: среднее")
    ax1.fill_between(xs, farts.min(axis=0), farts.max(axis=0), color=COL_FART, alpha=0.18, label="Пердежи: разброс")
    ax1.set_xlim(0, 8)
    ax1.set_ylim(-45, 2)
    ax1.set_xlabel("Частота, кГц")
    ax1.set_ylabel("Нормированная мощность, дБ")
    ax1.set_title("Средние спектры (LTAS, нормировка на максимум)", loc="left", fontweight="bold")
    ax1.legend(fontsize=7.8, loc="upper right", framealpha=0.92)
    ax1.grid(alpha=0.22)

    # band energy grouped bars
    bands_def = [(0, 150), (150, 300), (300, 600), (600, 1200), (1200, 2400), (2400, 5000), (5000, 10000)]
    labels = ["0–150", "150–300", "300–600", "600–1200", "1200–2400", "2400–5000", "5–10k"]
    def band_means(ids):
        arr = []
        for sid in ids:
            arr.append([b["pct"] for b in metrics_by_id[sid]["band_energy_pct"]])
        return np.array(arr).mean(axis=0)
    bm = band_means(burp_ids)
    fm = band_means(fart_ids)
    x = np.arange(len(labels))
    w = 0.38
    ax2.bar(x - w / 2, bm, width=w, color=COL_BURP, label="Отрыжки")
    ax2.bar(x + w / 2, fm, width=w, color=COL_FART, label="Пердежи")
    for xi, v in zip(x - w / 2, bm):
        ax2.text(xi, v + 1.2, "%.0f" % v, ha="center", va="bottom", fontsize=7.2)
    for xi, v in zip(x + w / 2, fm):
        ax2.text(xi, v + 1.2, "%.0f" % v, ha="center", va="bottom", fontsize=7.2)
    ax2.set_xticks(x)
    ax2.set_xticklabels(labels, rotation=24, ha="right")
    ax2.set_ylabel("Доля энергии полосы, %")
    ax2.set_title("Распределение энергии по полосам частот", loc="left", fontweight="bold")
    ax2.legend(fontsize=8, loc="upper right")
    ax2.set_ylim(0, max(bm.max(), fm.max()) * 1.22)
    ax2.grid(axis="y", alpha=0.22)
    fig.suptitle("Спектральное сравнение: отрыжка vs пердёж", fontsize=13, fontweight="bold", y=1.01)
    fig.tight_layout()
    fig.savefig(os.path.join(FIG_DIR, filename), bbox_inches="tight")
    plt.close(fig)


def make_extra(samples, metrics_by_id, curves_by_id, filename):
    extra_ids = ["burp_roaring", "fart_elcharpi", "fart_flatus", "fart_flatulence"]
    fig, axes = plt.subplots(2, 2, figsize=(12.2, 7.4), dpi=135)
    for ax, sid in zip(axes.flat, extra_ids):
        s = next(x for x in samples if x["id"] == sid)
        m = metrics_by_id[sid]
        c = curves_by_id[sid]
        f = c["f"]
        PdB = 10 * np.log10(c["P"] + 1e-12)
        msk = f <= 8000
        vmax = float(PdB[msk].max())
        im = ax.imshow(PdB[msk], origin="lower", aspect="auto",
                       extent=[0, c["dur"], 0, 8.0], cmap="magma", vmin=vmax - 65.0, vmax=vmax,
                       interpolation="bilinear")
        ax.set_title(title_for(s, m), loc="left", fontweight="bold", fontsize=8.8)
        ax.set_ylabel("Частота, кГц")
        ax.set_xlabel("Время, с")
        ax.set_yticks([0, 2, 4, 6, 8])
        ax.grid(False)
        ax.text(0.99, -0.28, describe_metrics(s, m), transform=ax.transAxes,
                ha="right", va="top", fontsize=7.0, color="#444")
    fig.suptitle("Дополнительные реальные образцы: ещё 1 отрыжка и 3 пердежа", fontsize=13, fontweight="bold", y=0.99)
    fig.tight_layout(rect=[0, 0, 1, 0.96])
    fig.savefig(os.path.join(FIG_DIR, filename), bbox_inches="tight")
    plt.close(fig)


def summary_for(metrics_list, kind):
    keys = ["duration_analyzed_s", "spectral_centroid_median_hz", "rolloff95_median_hz",
            "f0_median_hz", "envelope_modulation_dominant_hz", "low_band_delta_pct",
            "hf_ratio_gt2500", "hf_ratio_gt5000"]
    out = {}
    for k in keys:
        vals = [m[k] for m in metrics_list if m.get(k) is not None]
        if vals:
            out[k] = {"median": round(float(np.median(vals)), 2),
                      "min": round(float(np.min(vals)), 2),
                      "max": round(float(np.max(vals)), 2)}
    return out


def main():
    metrics_by_id = {}
    curves_by_id = {}
    samples_out = []
    for s in SAMPLES:
        print("analyzing", s["id"], "...")
        m, curves, _ = analyze_sample(s)
        metrics_by_id[s["id"]] = m
        curves_by_id[s["id"]] = curves
        entry = dict(s)
        entry["metrics"] = m
        samples_out.append(entry)

    make_overview(SAMPLES, metrics_by_id, curves_by_id, "fig_burps_overview.png", ["burp_ezwa", "burp_jeuwre", "burp_hotxstrike"])
    make_overview(SAMPLES, metrics_by_id, curves_by_id, "fig_farts_overview.png", ["fart_aimee", "fart_jjzh", "fart_human"])
    make_formants(SAMPLES, metrics_by_id, curves_by_id, "fig_burp_formants.png")
    make_fart_modulation(SAMPLES, metrics_by_id, curves_by_id, "fig_fart_modulation.png")
    make_comparison(SAMPLES, metrics_by_id, curves_by_id, "fig_spectral_compare.png")
    make_extra(SAMPLES, metrics_by_id, curves_by_id, "fig_extra_samples.png")

    main_metrics = {s["id"]: metrics_by_id[s["id"]] for s in SAMPLES if s["main"]}
    all_metrics = {s["id"]: metrics_by_id[s["id"]] for s in SAMPLES}
    result = {
        "generated_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "analysis_settings": {
            "sample_rate_hz": SR, "fft_window": 2048, "fft_hop": 512, "fft_zero_pad": 4096,
            "window": "hann", "envelope_modulation_band_hz": [2, 120],
            "lpc_order": 14, "lpc_downsample_hz": 11025,
        },
        "samples": samples_out,
        "class_summary_main": {
            "burp": summary_for([metrics_by_id[i] for i in ("burp_ezwa", "burp_jeuwre", "burp_hotxstrike")], "burp"),
            "fart": summary_for([metrics_by_id[i] for i in ("fart_aimee", "fart_jjzh", "fart_human")], "fart"),
        },
        "class_summary_all": {
            "burp": summary_for([m for s, m in all_metrics.items() if next(x for x in SAMPLES if x["id"] == s)["kind"] == "burp"], "burp"),
            "fart": summary_for([m for s, m in all_metrics.items() if next(x for x in SAMPLES if x["id"] == s)["kind"] == "fart"], "fart"),
        },
    }
    with open(os.path.join(BASE, "metrics.json"), "w", encoding="utf-8") as fp:
        json.dump(result, fp, ensure_ascii=False, indent=2)
    print("written metrics.json and", len(os.listdir(FIG_DIR)), "figures")


if __name__ == "__main__":
    main()
