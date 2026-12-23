"""One sheet of eight painted locks, roots at the top. Colour comes from the beast."""
import numpy as np
from PIL import Image, ImageDraw


def sheet(path, seed=3, cell=(128, 256), cols=4, rows=2, ss=4, coarse=1.):
    rng = np.random.default_rng(seed)
    w, h = cell
    out = Image.new('RGBA', (w*cols, h*rows))
    for n in range(cols*rows):
        W, H = w*ss, h*ss
        shade = np.zeros((H, W), np.float32)
        alpha = Image.new('L', (W, H))
        tone = Image.new('L', (W, H))
        da, dt = ImageDraw.Draw(alpha), ImageDraw.Draw(tone)
        clumps = rng.integers(4, 7)
        tips = np.linspace(.17, .83, clumps) + rng.uniform(-.05, .05, clumps)
        reach = rng.uniform(.62, .97, clumps)
        reach[rng.integers(clumps)] = .97
        hairs = []
        for _ in range(int(230/coarse)):
            c = rng.integers(clumps)
            # a hair grows near its own clump, so the sheet stays combed
            x0 = np.clip(tips[c]*.62+.19 + rng.normal(0, .085), .07, .93)
            loose = rng.random() < .13
            x1 = tips[c] + rng.normal(0, .09 if loose else .022)
            y1 = reach[c]*rng.uniform(.72, 1.02) if not loose else rng.uniform(.5, .98)
            hairs.append((rng.random(), x0, x1, min(y1, .985), rng.uniform(-.05, .05), rng.uniform(.70, 1.)))
        hairs.sort()
        for z, x0, x1, y1, curl, lum in hairs:
            t = np.linspace(0, 1, 28)
            x = x0+(x1-x0)*(t**.8) + curl*np.sin(t*np.pi)
            y = y1*t
            r = (1.35*coarse*(1-t)**.6 + .50)*ss*.62
            lum = (.50+.50*z)*lum
            for i in range(27):
                a = (x[i]*W, y[i]*H)
                b = (x[i+1]*W, y[i+1]*H)
                da.line([a, b], 255, max(1, int(round(r[i]*2))))
                dt.line([a, b], int(255*lum*(.74+.26*t[i])), max(1, int(round(r[i]*2))))
        a = np.asarray(alpha.resize((w, h), Image.LANCZOS), np.float32)/255
        c = np.asarray(tone.resize((w, h), Image.BOX), np.float32)/255
        c = c/np.maximum(np.asarray(alpha.resize((w, h), Image.BOX), np.float32)/255, .02)
        c = np.where(a > .02, np.clip(c, 0, 1), .6)
        a[:, :3] = a[:, -3:] = 0
        a[-3:] = 0
        rgba = np.dstack([c, c, c, a])
        # a cut-out keeps its body in the small mip levels
        rgba[..., 3] = np.clip(a*1.15, 0, 1)
        out.paste(Image.fromarray((rgba*255).round().astype(np.uint8), 'RGBA'), ((n % cols)*w, (n//cols)*h))
    out.save(path)


if __name__ == '__main__':
    import sys
    sheet(sys.argv[1])
