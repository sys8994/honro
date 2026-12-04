"""Record an actual game launch with an explicitly stepped presentation clock."""

from base64 import b64decode
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory


CLOCK = """() => {
  const nativeRequest = window.requestAnimationFrame.bind(window);
  const nativeCancel = window.cancelAnimationFrame.bind(window);
  const nativeNow = performance.now.bind(performance);
  const priorNow = Object.getOwnPropertyDescriptor(performance, 'now');
  let current, next = 1000000000;
  const queued = new Map();
  window.requestAnimationFrame = callback => { queued.set(++next, callback); return next; };
  window.cancelAnimationFrame = id => { if (id >= 1000000000) queued.delete(id); else nativeCancel(id); };
  window.presentationClock = {
    ready: () => queued.size > 0,
    pause() {
      current = nativeNow();
      Object.defineProperty(performance, 'now', {value: () => current, configurable: true});
    },
    advance(delta) {
      current += delta;
      const callbacks = [...queued.values()];
      queued.clear();
      for (const callback of callbacks) callback(current);
      return callbacks.length;
    },
    resume() {
      window.requestAnimationFrame = nativeRequest;
      window.cancelAnimationFrame = nativeCancel;
      if (priorNow) Object.defineProperty(performance, 'now', priorNow);
      else delete performance.now;
      for (const callback of queued.values()) nativeRequest(callback);
      delete window.presentationClock;
    }
  };
}"""


def render_release(page, output):
    fps, count = 24, 34
    cdp = page.context.new_cdp_session(page)
    frames = []
    page.evaluate(CLOCK)

    def capture(folder, index, simulated_ms):
        screenshot = cdp.send('Page.captureScreenshot', {'format': 'png', 'captureBeyondViewport': False})
        (folder / f'{index:03d}.png').write_bytes(b64decode(screenshot['data']))
        state = page.evaluate('seoloEvidence.frames.at(-1)')
        frames.append({'index': index, 'simulationMillisecondsFromInput': simulated_ms,
                       'pose': state, 'shownAtPerformanceMs': page.evaluate('performance.now()')})

    try:
        # The last outstanding regular render can enqueue its successor before
        # the monotonic game clock is paused at its current value.
        page.wait_for_function('presentationClock.ready()', polling=40, timeout=12000)
        page.evaluate('presentationClock.pause()')
        with TemporaryDirectory(prefix='seolo-stepped-frames-') as temporary:
            folder = Path(temporary)
            capture(folder, 0, -round(1000/fps, 3))
            page.keyboard.up('Space')
            elapsed = 0
            for index in range(1, count):
                next_elapsed = round((index - 1) * 1000/fps)
                if next_elapsed > elapsed:
                    if not page.evaluate('delta=>presentationClock.advance(delta)', next_elapsed - elapsed):
                        raise RuntimeError('No native rendering callback was scheduled for the diagnostic frame')
                elapsed = next_elapsed
                capture(folder, index, elapsed)
            subprocess.run(['ffmpeg', '-y', '-nostdin', '-v', 'error', '-framerate', str(fps),
                '-i', str(folder / '%03d.png'), '-c:v', 'libx264', '-threads', '2', '-crf', '18',
                '-pix_fmt', 'yuv420p', '-movflags', 'faststart', str(output / 'diagnostic-presentation.mp4')], check=True)
            for clip in ('Release', 'Recover'):
                matches = [row for row in frames if (row['pose'] or {}).get('clip') == clip]
                if matches:
                    evidence = matches[len(matches)//2]['index']
                    (output / f'diagnostic-{clip.lower()}.png').write_bytes((folder / f'{evidence:03d}.png').read_bytes())
    finally:
        cdp.detach()
        page.evaluate('window.presentationClock?.resume()')

    receipt = {'scope': 'Diagnostic stepped presentation clock on actual native gameplay. Same normal Space launch; browser time was advanced at a prescribed cadence.',
               'movieFps': fps, 'frames': frames}
    (output / 'diagnostic-presentation.json').write_text(json.dumps(receipt, indent=2) + '\n')
    for clip in ('Release', 'Recover'):
        poses = [row['pose'] for row in frames if row['pose'] and row['pose'].get('clip') == clip and
                 row['pose'].get('camera', {}).get('actor', {}).get('full')]
        if len({pose.get('phase') for pose in poses}) < 3:
            raise RuntimeError(f'Stepped diagnostic could not show three distinct full-actor {clip} phases')
