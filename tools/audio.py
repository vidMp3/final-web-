# Sintetiza la música y los efectos del proyecto (sin samples ajenos). Correr: python3 tools/audio.py
import numpy as np, wave, subprocess, os
SR = 44100
rng = np.random.default_rng(96)
def t(d): return np.arange(int(d*SR))/SR
def ruido(n): return rng.uniform(-1, 1, n)
def pasabajos(x, k):
    return np.convolve(x, np.ones(k)/k, 'same')
def acorde(f, d, caida=1.2):
    x = t(d); s = 0
    for m in (1, 1.498, 2):
        for det in (0.996, 1.004):
            s = s + 2*((x*f*m*det) % 1)-1
    s = np.tanh(s*2.5)
    return pasabajos(s, 7)*np.exp(-x*caida)*np.minimum(1, x*300)*np.minimum(1, (d-x)*200)
def bombo():
    x = t(.18); return np.sin(2*np.pi*(50*x+3*(1-np.exp(-x*40))))*np.exp(-x*22)
def caja():
    x = t(.16); return (ruido(len(x))*.8+np.sin(2*np.pi*190*x)*.5)*np.exp(-x*26)
def platillo(d=.12, k=30):
    x = t(d); n = ruido(len(x)); return (n-pasabajos(n, 4))*np.exp(-x*k)
def mete(buf, s, en, g):
    i = int(en*SR); j = min(len(buf), i+len(s)); buf[i:j] += s[:j-i]*g
def guarda(nombre, s, ext):
    s = s/np.max(np.abs(s))*.89
    with wave.open('/tmp/a.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((s*32767).astype('<i2').tobytes())
    codec = ['-c:a', 'aac', '-b:a', '112k'] if ext == 'm4a' else ['-b:a', '112k']
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/a.wav', *codec, f'public/audio/{nombre}.{ext}'], check=True)
# música: 8 compases a 184 bpm, ritmo d-beat
beat = 60/184; N = int(32*beat*SR); mus = np.zeros(N)
riff = [82.4, 82.4, 98, 110, 82.4, 82.4, 123.5, 116.5]
for c in range(8):
    base = c*4*beat
    for e in range(8):
        f = riff[c] if e < 6 else riff[(c+1) % 8]
        mete(mus, acorde(f, beat/2*.95, 3), base+e*beat/2, .42)
        mete(mus, platillo(), base+e*beat/2, .16)
    for p in (0, 1.5, 2, 3.5): mete(mus, bombo(), base+p*beat, .9)
    for p in (1, 3): mete(mus, caja(), base+p*beat, .55)
    if c % 4 == 0: mete(mus, platillo(1.2, 3.5), base, .35)
guarda('tocada', np.tanh(mus*1.1), 'm4a')
g = np.zeros(int(1.8*SR)); mete(g, platillo(.8, 3)[::-1], 0, .5); mete(g, bombo(), .8, 1); mete(g, acorde(82.4, 1, 2.5), .8, .7); guarda('entrar', g, 'mp3')
guarda('acorde', acorde(110, 1.4, 2.2), 'mp3')
x = t(.09); guarda('click', ruido(len(x))*np.exp(-x*60), 'mp3')
x = t(1.4); n = pasabajos(ruido(len(x)), 12); gr = n*np.sin(np.pi*x/1.4)**2*(1+.4*np.sin(2*np.pi*7*x))
guarda('levantar', gr, 'mp3')
x = t(3); guarda('zumbido', (np.sin(2*np.pi*3900*x)*.5+np.sin(2*np.pi*4620*x)*.2)*np.minimum(1, x*2)*np.exp(-x*1.1), 'mp3')
