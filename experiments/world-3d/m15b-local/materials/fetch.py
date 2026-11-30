"""Archive the exact three upstream maps for each CC0 material and record provenance."""

from concurrent.futures import ThreadPoolExecutor
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
from urllib.request import Request, urlopen
from zipfile import ZipFile


ROOT = Path(__file__).resolve().parent
AGENT = "HONRO-Material-Review/1.0 (https://github.com/sys8994/honro)"
POLY_HAVEN = {
    "pine-litter": ("forrest_ground_03", 0.87, 0.66),
    "leaf-litter": ("forest_leaves_04", 0.85, 0.64),
    "packed-earth": ("dirt", 0.88, 0.65),
    "weathered-rock": ("rock_01", 0.88, 0.64),
    "wet-gravel": ("brown_mud_rocks_01", 0.84, 0.68),
}


def download(url):
    with urlopen(Request(url, headers={"User-Agent": AGENT}), timeout=90) as response:
        return response.read()


def metadata(url):
    return json.loads(download(url))


def file_record(data, filename, url, key):
    target = ROOT / "original" / key / filename
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.is_file() and target.read_bytes() != data:
        raise ValueError(f"Upstream bytes changed for {target}. Preserve the old version separately.")
    if not target.is_file():
        target.write_bytes(data)
    return {
        "file": target.relative_to(ROOT).as_posix(), "url": url, "bytes": len(data),
        "sha256": hashlib.sha256(data).hexdigest(),
    }


def poly_haven(item):
    key, (asset, saturation, normal_strength) = item
    info_url = f"https://api.polyhaven.com/info/{asset}"
    files_url = f"https://api.polyhaven.com/files/{asset}"
    info, files = metadata(info_url), metadata(files_url)
    upstream = {}
    for role, field, ext in [("color", "Diffuse", "jpg"), ("normal", "nor_gl", "png"),
                             ("rough", "Rough", "jpg")]:
        entry = files[field]["2k"][ext]
        url = entry["url"]
        blob = download(url)
        if len(blob) != entry["size"] or hashlib.md5(blob).hexdigest() != entry["md5"]:
            raise ValueError(f"Poly Haven file does not match its published size/MD5: {url}")
        upstream[role] = file_record(blob, PurePosixPath(url).name, url, key)
    return key, {
        "source": f"https://polyhaven.com/a/{asset}", "licenseUrl": "https://polyhaven.com/license",
        "metadata": [info_url, files_url], "assetId": asset, "title": info["name"],
        "authors": list(info["authors"]), "version": "2K source maps pinned by SHA-256",
        "dimensionsM": [value / 1000 for value in info["dimensions"]],
        "saturation": saturation, "normalStrength": normal_strength, "original": upstream,
    }


def ambient_moss():
    key, asset = "ground-moss", "Ground037"
    info_url = f"https://ambientcg.com/api/v2/full_json?id={asset}&include=downloadData"
    info = metadata(info_url)["foundAssets"][0]
    variants = info["downloadFolders"]["default"]["downloadFiletypeCategories"]["zip"]["downloads"]
    entry = next(entry for entry in variants if entry["attribute"] == "2K-JPG")
    url = entry["downloadLink"]
    blob = download(url)
    if len(blob) != entry["size"]:
        raise ValueError(f"ambientCG file size mismatch: {url}")
    upstream = {}
    with ZipFile(io.BytesIO(blob)) as archive:
        for role, field in [("color", "Color"), ("normal", "NormalGL"), ("rough", "Roughness")]:
            name = f"{asset}_2K-JPG_{field}.jpg"
            upstream[role] = file_record(archive.read(name), name, url, key)
    return key, {
        "source": f"https://ambientcg.com/view?id={asset}",
        "licenseUrl": "https://docs.ambientcg.com/license/", "metadata": [info_url],
        "assetId": asset, "title": info["displayName"], "authors": ["ambientCG"],
        "version": entry["fileName"], "archiveSha256": hashlib.sha256(blob).hexdigest(),
        "dimensionsM": [info["dimensionX"] / 100, info["dimensionY"] / 100],
        "saturation": 0.75, "normalStrength": 0.60, "original": upstream,
    }


def granite():
    key = "lichen-granite"
    asset = "stone-granite-boulder-weathered-lichen-patch-gray"
    base = f"https://3d-api.freegameui.net/files/materials/{asset}/"
    upstream = {}
    for role, remote, field in [("color", "574f5f1ccb06", "basecolor"),
                                ("normal", "e5fdc02be83c", "normal"),
                                ("rough", "cd03ead9fbe6", "roughness")]:
        url = f"{base}{remote}/map_{field}.png?dl=1"
        upstream[role] = file_record(download(url), f"{asset}_{field}.png", url, key)
    return key, {
        "source": f"https://3d.freegameui.net/en/materials/{asset}",
        "licenseUrl": "https://3d.freegameui.net/en/license", "assetId": asset,
        "title": "Weathered Gray Granite with Lichen", "authors": ["Free Game 3D Assets"],
        "version": "2026-11-23, 2K PNG", "dimensionsM": [1, 1],
        "saturation": 0.86, "normalStrength": 0.63, "original": upstream,
    }


if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=4) as pool:
        jobs = [pool.submit(poly_haven, item) for item in POLY_HAVEN.items()]
        jobs.extend([pool.submit(ambient_moss), pool.submit(granite)])
        materials = dict(job.result() for job in jobs)
    for item in materials.values():
        item["license"] = "CC0-1.0"
        item["normalConvention"] = "OpenGL (+Y)"
    (ROOT / "sources.json").write_text(json.dumps(materials, indent=2) + "\n", encoding="utf-8")
    print(f"{len(materials)} material sets archived")
