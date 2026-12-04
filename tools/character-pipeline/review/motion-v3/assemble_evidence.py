from argparse import ArgumentParser
from pathlib import Path
import json
import shutil
import subprocess

from PIL import Image, ImageDraw, ImageFont

parser = ArgumentParser(description='Assemble the source frames into timed reference media')
parser.add_argument('--out', type=Path, required=True)
root = parser.parse_args().out.resolve()
kaykit = root / 'kaykit'
video = kaykit / 'video'
stills = kaykit / 'stills'
for folder in (video, stills):
    folder.mkdir(parents=True, exist_ok=True)

clips = [
    ('Ranged_Bow_Draw', 'Level draw'),
    ('Ranged_Bow_Aiming_Idle', 'Level hold'),
    ('Ranged_Bow_Release', 'Level release'),
    ('Ranged_Bow_Draw_Up', 'Raised draw'),
    ('Ranged_Bow_Release_Up', 'Raised release'),
]
frames = [
    ('Ranged_Bow_Draw', 16, 'Level draw'),
    ('Ranged_Bow_Aiming_Idle', 27, 'Level hold'),
    ('Ranged_Bow_Release', 2, 'Early release gesture'),
    ('Ranged_Bow_Draw_Up', 40, 'Raised full draw'),
]
sampling = json.loads((kaykit / 'sampling.json').read_text())
tracking = sampling['clips']
font_files = Path('/usr/share/fonts/truetype/dejavu')
title_font = ImageFont.truetype(str(font_files / 'DejaVuSans-Bold.ttf'), 26)
label_font = ImageFont.truetype(str(font_files / 'DejaVuSans-Bold.ttf'), 17)
detail_font = ImageFont.truetype(str(font_files / 'DejaVuSans.ttf'), 13)

ink, muted = '#f1f5f9', '#a6b4c6'
sheet = Image.new('RGB', (1680, 558), '#101820')
draw = ImageDraw.Draw(sheet)
draw.text((20, 12), 'KayKit Free 1.1 — source animation', fill=ink, font=title_font)
draw.text((22, 49), '30 fps • camera azimuth −40° / elevation +8° • neutral display shading • no added props',
          fill=muted, font=detail_font)
stills_meta = []
for i, (clip, frm, label) in enumerate(frames):
    x = 20 + i*416
    path = kaykit / 'frames' / clip / f'{frm:03}.png'
    output = stills / f'{i+1:02}-{clip}-{frm:03}.png'
    shutil.copyfile(path, output)
    pose = tracking[clip]['frames'][frm]
    sheet.paste(Image.open(path), (x, 79))
    draw.text((x, 488), label, fill=ink, font=label_font)
    draw.text((x, 513), f'{clip} · f{frm:02} @ {pose["seconds"]:.3f} s',
              fill=muted, font=detail_font)
    stills_meta.append({
        'file': str(output.relative_to(kaykit)),
        'sourceClip': clip,
        'sourceFrame': frm,
        'seconds': pose['seconds'],
        'label': label
    })
sheet.save(kaykit / 'motion-reference-stills.png')

ffmpeg = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y']
paths = []
for slug, label in clips:
    out = video / f'{slug}.mp4'
    source = kaykit / 'frames' / slug / '%03d.png'
    draw_title = 'drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
    draw_detail = 'drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    vf = ('pad=400:462:0:0:0x101820,'
          f'{draw_title}:text={label}:fontsize=15:fontcolor=0xf1f5f9:x=13:y=407,'
          f'{draw_detail}:text={slug} / 30 fps:fontsize=12:fontcolor=0xa6b4c6:x=13:y=428,'
          f'{draw_detail}:text=SOURCE f%{{n}}:fontsize=12:fontcolor=0xf1f5f9:x=w-tw-13:y=407')
    subprocess.run(ffmpeg + [
        '-framerate', '30', '-start_number', '0', '-i', str(source), '-vf', vf,
        '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart', str(out)], check=True)
    paths.append(out)
file_list = video / 'concat.txt'
file_list.write_text(''.join(f"file '{p.name}'\n" for p in paths))
subprocess.run(ffmpeg + [
    '-f', 'concat', '-safe', '0', '-i', str(file_list),
    '-c', 'copy', '-movflags', '+faststart', str(kaykit / 'motion-reference-30fps.mp4')
], check=True)

(kaykit / 'evidence-view.json').write_text(json.dumps({
    'cameraAzimuthDegrees': -40,
    'cameraElevationDegrees': 8,
    'axisConvention': sampling['viewCoordinateSystem'],
    'framesPerSecond': 30,
    'encodedFramePolicy': 'every keyed integer frame including both endpoints',
    'stills': stills_meta,
    'motionObservations': {
        'Ranged_Bow_Draw': '0 initial; mid-raise by 16; near full draw by 24; settles into Hold at 40',
        'Ranged_Bow_Aiming_Idle': '0–55, with small midpoint motion near 27',
        'Ranged_Bow_Release': '0 start gesture, 1 visible transition onset, by 2 clear sweep; 40 settled pose',
        'Ranged_Bow_Draw_Up': '0 initial; 24 near full draw; settles into the raised pose at 40',
        'Ranged_Bow_Release_Up': '0 start gesture, 1 visible transition onset, by 2 clear sweep; 41 settled pose'
    },
    'contactEvidence': 'Source GLB omits bow, string and arrow. Event labels describe visible animation only. Hand-slot points are attachment guides, with no physical contact evidenced.'
}, indent=2) + '\n')
