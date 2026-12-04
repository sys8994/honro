"""Write a directly openable gallery for the exact Seolo review artifact."""

from argparse import ArgumentParser
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import posixpath
import re
from urllib.parse import quote

from PIL import Image, ImageDraw, ImageFont, ImageOps


def gallery_item(root, path):
    url = quote(path.relative_to(root).as_posix(), safe='/')
    label = escape(path.stem.replace('-', ' '))
    if path.suffix == '.mp4':
        preview = f'<video controls preload="none" src="{url}"></video>'
    elif path.suffix in {'.jpg', '.png'}:
        preview = f'<img loading="lazy" src="{url}" alt="{label}">'
    else:
        preview = ''
    return f'<figure>{preview}<figcaption><a href="{url}">{label}</a></figcaption></figure>'


def write_section(root, title, description, path):
    entries = sorted(p for p in path.rglob('*') if p.is_file() and
                     (p.suffix != '.log' or p.name == 'headless-launch-contact.log'))
    items = '\n'.join(gallery_item(root, file) for file in entries)
    return f'<section><h2>{escape(title)}</h2><p>{escape(description)}</p>{items or "<p>Unavailable in this run.</p>"}</section>'


def comparison_sheet(root):
    views = (
        ('KayKit source motion', 'source/motion-reference-stills.png'),
        ('Seolo retarget at level hold', 'actor/retarget-level--72.png'),
        ('Production renderer at level hold', 'actor/runtime-level--72.png'),
        ('High-angle archive still', 'high-angle/Zeeland_f875.png'),
        ('Production renderer at 75 degrees', 'actor/runtime-75--72.png'),
        ('Production renderer at 80 degrees', 'actor/runtime-80--72.png'),
    )
    if not all((root / source).is_file() for _, source in views):
        return
    page = Image.new('RGB', (2820, 1880), '#192423')
    draw = ImageDraw.Draw(page)
    font = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    label = ImageFont.truetype(font, 31)
    draw.text((32, 20), 'Seolo V3.1 motion source and current poses', fill='#f6f3e6', font=ImageFont.truetype(font, 43))
    for index, (name, source) in enumerate(views):
        x, y = 35 + (index % 3)*936, 96 + (index // 3)*883
        draw.text((x, y), name, fill='#f6f3e6', font=label)
        with Image.open(root / source) as image:
            crop = ImageOps.contain(image.convert('RGB'), (885, 815), Image.Resampling.LANCZOS)
        page.paste(crop, (x+(885-crop.width)//2, y+48+(815-crop.height)//2))
    destination = root / 'comparison'
    destination.mkdir(exist_ok=True)
    page.save(destination / 'source-to-runtime.png')


def resolve_review_links(review, revision):
    repository = f'https://github.com/sys8994/honro/blob/{revision}/'
    for note in review.rglob('*.md'):
        location = note.relative_to(review).parent.as_posix()

        def replace(match):
            path, anchor, fragment = match[1].partition('#')
            if not path or ':' in path or path.startswith('/'):
                return match[0]
            target = posixpath.normpath(posixpath.join(location, path))
            if target.startswith('../') or (review / target).exists():
                return match[0]
            return f']({repository}{quote(target, safe="/")}{anchor}{fragment})'

        original = note.read_text(encoding='utf-8')
        updated = re.sub(r'\]\(([^()\s]+)\)', replace, original)
        if original != updated:
            note.write_text(updated, encoding='utf-8')


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('--out', type=Path, required=True)
    cli.add_argument('--revision', required=True)
    cli.add_argument('--sha', required=True)
    args = cli.parse_args()
    root = args.out.resolve()
    identity = {'revision': args.revision, 'reviewedAndCapturedGlbSha256': args.sha}
    (root / 'identity.json').write_text(json.dumps(identity, indent=2) + '\n')
    comparison_sheet(root)
    resolve_review_links(root / 'review', args.revision)
    sections = [
        ('Motion and reference sheet', 'Source footage, a retarget sample and the same current runtime character at representative poses.', 'comparison'),
        ('KayKit source', 'Creator-provided CC0 action clips at their 30 fps source rate.', 'source'),
        ('High-angle visual references', 'Licensed photographic and archive visual references. The frame crops preserve original timing.', 'high-angle'),
        ('Seolo retarget and production actor renderer', 'Controlled cameras and exact 24 fps sample timing on the release GLB.', 'actor'),
        ('Native Practice A01 and A09', 'Official game entry with ordinary input. Tactical manual camera is an existing in-game setting.', 'native/practice'),
        ('Native Stage 01', 'Standard title, tavern and campaign departure with working player controls.', 'native/stage-01'),
        ('Prepared obstruction and launch receipts', 'Legal native Practice wall position and separately identified headless ceiling results.', 'native/obstruction'),
        ('Stepped native diagnostic', 'Ordinary in-game Space release recorded with a prescribed browser clock. These frames show the actual game animation and physics at 24 presentation samples per second.', 'native/diagnostic'),
        ('Exact release inputs', 'Model and manifest from the reviewed immutable revision, with the editable Blender source path and verified digest in the receipt.', 'exact'),
        ('Review and technical receipts', 'Independent review record when supplied and measured native conditions.', 'review'),
    ]
    content = '\n'.join(write_section(root, name, detail, root / folder) for name, detail, folder in sections)
    css = ('body{max-width:1040px;margin:2rem auto;padding:0 1rem;background:#18211f;color:#eef0e9;'
           'font:16px/1.5 system-ui,sans-serif}img,video{max-width:100%;height:auto}'
           'a{color:#bfe3ea}section{margin-top:3rem}figure{margin:1rem 0}')
    (root / 'index.html').write_text(f'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
        f'<title>Seolo V3.1 motion evidence</title><style>{css}</style><h1>Seolo V3.1 motion evidence</h1>'
        f'<p>Exact model {escape(args.sha[:12])} · <a href="identity.json">Build identity</a></p>{content}', encoding='utf-8')
    sha_rows = []
    for path in sorted(root.rglob('*')):
        if path.is_file() and path != root / 'SHA256SUMS':
            sha_rows.append(f'{sha256(path.read_bytes()).hexdigest()}  {path.relative_to(root).as_posix()}')
    (root / 'SHA256SUMS').write_text('\n'.join(sha_rows) + '\n', encoding='utf-8')
