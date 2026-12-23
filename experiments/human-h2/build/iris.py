"""Iris, limbus and sclera for the eye shader, square, 1024: centre 60 % = 13 mm.  python iris.py <h04 eye png> <out>"""
import sys, cv2, numpy as np
a = cv2.imread(sys.argv[1]).astype(np.float32) / 255; S = a.shape[0]; h = int(S * 13 / 34 / 2); c = a[S // 2 - h:S // 2 + h, S // 2 - h:S // 2 + h]; c = cv2.resize(c, (512, 512), interpolation=cv2.INTER_LANCZOS4).clip(0, 1)
y, x = np.mgrid[0:512, 0:512]; r = np.hypot(x - 255.5, y - 255.5) / 256 * 6.5; an = np.arctan2(y - 255.5, x - 255.5); rng = np.random.default_rng(3)
fib = sum(np.sin(an * k + rng.uniform(0, 6) + .25 * np.sin(r * 2.1 + rng.uniform(0, 6))) * rng.uniform(.4, 1) / k ** .35 for k in rng.integers(28, 170, 42)); fib = np.tanh(fib / 4.5) * .5 + .5; ss = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
deep, warm = np.array([.030, .042, .060]), np.array([.085, .150, .235])                 # bgr, linear: dark umber of the portrait, a little ash in it
ir = deep + (warm - deep) * (fib ** 1.5)[..., None] * (.55 + .6 * ss(r, 4.9, 2.6))[..., None]; ir *= (1 - .72 * ss(r, 4.7, 5.75))[..., None]; pu = ss(r, 1.72, 1.50)[..., None]; ir = ir * (1 - pu) + .0022 * pu
cv2.imwrite(sys.argv[2], (np.where(ir < .0031308, ir * 12.92, 1.055 * ir ** (1 / 2.4) - .055).clip(0, 1) * 255 + .5).astype(np.uint8))
