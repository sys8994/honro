"""Write a self-contained gallery for the source, retarget and game evidence."""
from argparse import ArgumentParser
from html import escape
from pathlib import Path
import json
from urllib.parse import quote


def figure(path, title):
    url = quote(path.as_posix(), safe="/")
    title = escape(title)
    if path.suffix == ".mp4":
        content = f'<video controls preload="none" src="{url}"></video>'
    elif path.suffix in {".png", ".jpg", ".jpeg"}:
        content = f'<img loading="lazy" src="{url}" alt="{title}">'
    else:
        content = ""
    return f'<figure>{content}<figcaption><a href="{url}">{title}</a></figcaption></figure>'


def list_files(folder, pattern, root):
    return sorted(p.relative_to(root) for p in folder.glob(pattern) if p.is_file())


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--baseline", required=True)
    parser.add_argument("--checkout", required=True)
    parser.add_argument("--model-sha256", required=True)
    parser.add_argument("--reviewed-model-sha256", required=True)
    args = parser.parse_args()
    out = args.out.resolve()
    matches = args.model_sha256 == args.reviewed_model_sha256
    provenance = {
        "baseline": args.baseline,
        "evidenceCheckout": args.checkout,
        "servedModelSha256": args.model_sha256,
        "reviewedLocalModelSha256": args.reviewed_model_sha256,
        "matchesReviewedLocalModelBytes": matches,
        "scope": "This archive records observations and does not make an artistic acceptance decision.",
    }
    (out / "provenance.json").write_text(json.dumps(provenance, indent=2) + "\n", encoding="utf-8")

    def section(name, note, paths):
        contents = "\n".join(figure(path, path.stem.replace("-", " ")) for path in paths)
        if not contents:
            contents = "<p>Capture unavailable in this run.</p>"
        return f"<section><h2>{escape(name)}</h2><p>{escape(note)}</p>{contents}</section>"

    source = out / "motion-source"
    rendered = out / "actor-render"
    native = out / "native-game"
    reviews = out / "review"
    derived = out / "derived"
    body = section(
        "Motion source", "KayKit Free 1.1 mannequin clips sampled at the source rate. The source asset has no bow, arrow or projectile simulation.",
        list_files(source, "motion-reference-*", out) + list_files(source, "*.json", out) +
        list_files(source, "*.txt", out) + list_files(source, "*.md", out),
    )
    body += section(
        "Retargeted actor", "Controlled stage sampling of the transferred animation before gameplay input and flight.",
        list_files(rendered, "retarget-*", out),
    )
    body += section(
        "Runtime pose solver", "Controlled pose and camera sampling using the production actor library.",
        list_files(rendered, "runtime-*.png", out) + list_files(rendered, "renderer-*.mp4", out) +
        list_files(rendered, "aim-measures.json", out),
    )
    for case in ("A01", "A09", "Stage-01", "Wall"):
        folder = native / case
        title = {"A01": "A01 Practice", "A09": "A09 Practice", "Stage-01": "Stage 01 battle",
                 "Wall": "Prepared Practice wall position"}[case]
        note = ("The actor was placed at a verified legal wall fixture before ordinary shot input."
                if case == "Wall" else "Actual input and browser-clock capture at the game root.")
        body += section(title, note, list_files(folder, "*.*", out))
    body += section("Technical receipts and independent review", "The report identifies the tested conditions and gaps.",
                    list_files(derived, "*.*", out) + list_files(native, "*.json", out) + list_files(reviews, "**/*.*", out))
    css = ("body{max-width:1080px;margin:2rem auto;padding:0 1rem;background:#18211f;color:#eef0e9;"
           "font:16px/1.45 system-ui,sans-serif}img,video{max-width:100%;height:auto}a{color:#bfe3ea}"
           "section{margin-top:3rem}figure{margin:1rem 0}")
    capture_note = "The CI model matches the independently reviewed local model byte-for-byte."
    if (derived / "ci-export-comparison.json").is_file():
        capture_note = ("This CI capture uses a separately rebuilt model. Its decoded geometry, clip timings and sampled "
                        "poses were compared against the independently reviewed local model in the technical receipt.")
    elif not matches:
        capture_note = "This CI capture uses the separately requested model hash."
    html = (f'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
            f'<title>Seolo V3 motion evidence</title><style>{css}</style>'
            f'<h1>Seolo V3 motion evidence</h1><p>CI model {escape(args.model_sha256[:12])}. {escape(capture_note)} '
            f'<a href="provenance.json">Build provenance</a></p>{body}')
    (out / "index.html").write_text(html, encoding="utf-8")
