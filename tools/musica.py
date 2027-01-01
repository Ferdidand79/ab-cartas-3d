"""Música original de AB Cartas, compuesta y sintetizada aquí mismo (sin muestras ni obras de terceros).
python tools/musica.py -> public/audio/orbita.mp3 (bucle continuo). 100 pulsos por minuto, 32 compases."""
import numpy as np, subprocess, wave
SR = 44100; BPM = 100; B = 60 / BPM; COMP = 32; N = int(COMP * 4 * B * SR); rng = np.random.default_rng(2027)
L, R = np.zeros(N), np.zeros(N); envio = np.zeros((2, N))
f = lambda m: 440 * 2 ** ((m - 69) / 12)
def poner(s, t, g=1.0, pan=0.0, rev=0.0):  # todo da la vuelta: el final se funde con el inicio
    i = (int(t * SR) + np.arange(len(s))) % N; l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    np.add.at(L, i, s * g * l); np.add.at(R, i, s * g * r)
    if rev: np.add.at(envio[0], i, s * g * rev * l); np.add.at(envio[1], i, s * g * rev * r)
def filtro(s, corte):  # pasabajos suave en frecuencia
    F = np.fft.rfft(s); q = np.fft.rfftfreq(len(s), 1 / SR); return np.fft.irfft(F / (1 + (q / corte) ** 4), len(s))
# Re mayor lidio: esperanza y espacio. Dos vueltas de ocho compases, la segunda sube.
AC = [[50, 57, 62, 66, 69], [47, 54, 62, 66, 69], [43, 55, 59, 62, 69], [45, 57, 61, 64, 71], [50, 57, 62, 66, 73], [54, 57, 61, 66, 69], [43, 55, 59, 66, 71], [45, 57, 62, 64, 69]]
def nivel(c):  # la pieza respira: abre, crece, llega y descansa
    return {0: (0, 0, .55), 1: (.6, .25, .8), 2: (1, .8, 1), 3: (.45, .3, .85)}[c // 8]
for c in range(COMP):
    a, t0 = AC[c % 8], c * 4 * B; ritmo, brillo, col = nivel(c)
    d = 4 * B + 1.6; t = np.arange(int(d * SR)) / SR; env = np.minimum(1, t / 1.1) * np.minimum(1, (d - t) / 1.6)
    for k, m in enumerate(a[1:]):  # colchón: sierras desafinadas y filtradas
        for det, p in ((-.07, -.7), (.0, 0), (.08, .7)):
            s = sum(np.sin(2 * np.pi * f(m + det) * h * t + rng.random() * 6) / h for h in range(1, 7)); poner(filtro(s, 700 + 900 * brillo) * env, t0, .017 * col, p * .8, .55)
    n = f(a[0] - 12); t = np.arange(int(4 * B * SR)) / SR; poner((np.sin(2 * np.pi * n * t) + .3 * np.sin(4 * np.pi * n * t)) * np.minimum(1, t / .05) * np.exp(-t * .35), t0, .13 * col)
    ar = [a[1], a[3], a[2], a[4], a[3], a[2] + 12, a[4], a[3]]  # arpegio de cristal
    for i in range(16):
        if ritmo == 0 and i % 4: continue
        m = ar[i % 8] + 12; t = np.arange(int(.9 * SR)) / SR; s = (np.sin(2 * np.pi * f(m) * t + 1.6 * np.exp(-t * 9) * np.sin(4 * np.pi * f(m) * t))) * np.exp(-t * 5.2)
        v = (.055 if i % 4 == 0 else .034) * (.55 + .45 * max(ritmo, brillo)); p = np.sin(i * .9 + c) * .75; poner(s, t0 + i * B / 4, v, p, .5); poner(s, t0 + (i + 3) * B / 4, v * .32, -p, .5)
    if brillo >= .8:  # melodía
        for q, dur, m in [[(0, 1.5, 78), (1.5, .5, 76), (2, 2, 74)], [(0, 1, 73), (1, 1, 74), (2, 2, 69)], [(0, 1.5, 71), (1.5, .5, 74), (2, 2, 78)], [(0, 3, 76), (3, 1, 73)], [(0, 1.5, 81), (1.5, .5, 78), (2, 2, 76)], [(0, 1, 78), (1, 1, 76), (2, 2, 73)], [(0, 2, 74), (2, 1, 76), (3, 1, 78)], [(0, 4, 76)]][c % 8]:
            t = np.arange(int((dur * B + .5) * SR)) / SR; vib = .012 * np.sin(2 * np.pi * 5 * t) * np.minimum(1, t / .5); s = (np.sin(2 * np.pi * f(m) * t + vib * 20) + .25 * np.sin(4 * np.pi * f(m) * t) + .1 * np.sin(6 * np.pi * f(m) * t)) * np.minimum(1, t / .06) * np.minimum(1, (t[-1] - t) / .5); poner(s, t0 + q * B, .05, .12, .6)
    if ritmo:
        for b in range(4):
            t = np.arange(int(.32 * SR)) / SR; k = np.sin(2 * np.pi * (46 * t + 9 * (1 - np.exp(-t * 34)))) * np.exp(-t * 11)
            if b % 2 == 0 or ritmo == 1: poner(k, t0 + b * B, .3 * ritmo)
            if b % 2 and ritmo >= .6: t = np.arange(int(.2 * SR)) / SR; h = rng.normal(size=len(t)); poner((h - filtro(h, 1500)) * np.exp(-t * 24), t0 + b * B, .036 * ritmo, .1, .5)
            for x in range(2): t = np.arange(int(.05 * SR)) / SR; h = rng.normal(size=len(t)); poner((h - filtro(h, 7000)) * np.exp(-t * 90), t0 + (b + x / 2) * B, (.03 if x else .016) * ritmo, .35 if x else -.35)
# Reverberación circular de sala grande
t = np.arange(N) / SR; mez = []
for ch, seco in enumerate((L, R)):
    ir = rng.normal(size=N) * np.exp(-t * 2.1) * (t > .018); ir = filtro(ir, 4200); ir /= np.sqrt((ir ** 2).sum()); mez.append(seco + .75 * np.fft.irfft(np.fft.rfft(envio[ch]) * np.fft.rfft(ir), N))
x = np.stack(mez); x -= x.mean(1, keepdims=True); x = np.tanh(x / np.abs(x).max() * 1.35); x *= .84 / np.abs(x).max()
with wave.open("orbita.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); x = np.concatenate([x, x[:, :SR]], 1)  # un segundo repetido: el bucle toma una ventana exacta
    w.writeframes((x.T * 32767).astype("<i2").tobytes())
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "orbita.wav", "-c:a", "libmp3lame", "-b:a", "112k", "public/audio/orbita.mp3"], check=True)
print("segundos", N / SR, "rms por tramo", [round(float(np.sqrt((x[:, i * N // 4:(i + 1) * N // 4] ** 2).mean())), 3) for i in range(4)], "salto del bucle", round(float(abs(x[:, 0] - x[:, -1]).max()), 4))
