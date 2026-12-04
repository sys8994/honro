"""Acquire KayKit Free 1.1 through its creator's public download controls."""
from argparse import ArgumentParser
from hashlib import sha256
from html import unescape
from http.cookiejar import CookieJar
from io import BytesIO
import json
from pathlib import Path
import re
from urllib.parse import urlencode
from urllib.request import HTTPCookieProcessor, Request, build_opener
from zipfile import ZipFile


CREATOR = "https://kaylousberg.itch.io/kaykit-character-animations"
UPLOAD = "15799903"
PACKAGE = "KayKit_Character_Animations_1.1"
ZIP_SHA = "65882f31f905ad2e953819648a59287cdeab8f623908d5ef701971d3758be20f"
SOURCE_SHA = "7fef1fc0e7b0feafd34b8e12d23f514c8c1f9d068047a691b854b56f1774dff5"
LICENSE_SHA = "373b159044d1a886ed15f57ca5a7673ba14e2623c460283452705f2056912ed9"
SOURCE_MEMBER = f"{PACKAGE}/Animations/gltf/Rig_Medium/Rig_Medium_CombatRanged.glb"
LICENSE_MEMBER = f"{PACKAGE}/License.txt"


def verified(data, expected, label):
    actual = sha256(data).hexdigest()
    if actual != expected:
        raise ValueError(f"{label} SHA-256 mismatch: {actual}")
    return data


def acquire():
    client = build_opener(HTTPCookieProcessor(CookieJar()))
    client.addheaders = [
        ("User-Agent", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/156 Safari/537.36")
    ]

    def get(url):
        with client.open(url, timeout=45) as response:
            return response.read()

    def submit(url, referring, page):
        match = re.search(r'name="csrf_token" value="([^"]+)"', page)
        if not match:
            raise ValueError("The creator download form did not provide a CSRF token")
        payload = urlencode({"csrf_token": unescape(match[1])}).encode()
        request = Request(url, data=payload, headers={
            "Referer": referring, "Origin": "https://kaylousberg.itch.io",
            "X-Requested-With": "XMLHttpRequest",
        })
        with client.open(request, timeout=45) as response:
            return json.load(response)["url"]

    landing = get(CREATOR + "?ref=honro").decode()
    download_page = submit(CREATOR + "/download_url", CREATOR, landing)
    form = get(download_page).decode()
    if UPLOAD not in form or "Free 1.1" not in form:
        raise ValueError("The creator's public page does not list the pinned Free 1.1 upload")
    return get(submit(f"{CREATOR}/file/{UPLOAD}?source=view_game&as_props=1", download_page, form))


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--archive", type=Path, help="Verify an already acquired original creator ZIP")
    args = parser.parse_args()
    data = verified(args.archive.read_bytes() if args.archive else acquire(), ZIP_SHA, "Creator ZIP")
    with ZipFile(BytesIO(data)) as bundle:
        source = verified(bundle.read(SOURCE_MEMBER), SOURCE_SHA, "Ranged GLB")
        notice = verified(bundle.read(LICENSE_MEMBER), LICENSE_SHA, "License notice")
        if b"CC0" not in notice:
            raise ValueError("The verified original license does not mention CC0")
    output = args.out / "kaykit"
    output.mkdir(parents=True, exist_ok=True)
    (output / "Rig_Medium_CombatRanged.glb").write_bytes(source)
    (output / "License.txt").write_bytes(notice)
    info = {
        "creator": "Kay Lousberg", "creatorPage": CREATOR, "uploadId": UPLOAD,
        "version": "Free 1.1", "license": "CC0 1.0", "archiveSha256": ZIP_SHA,
        "sourceZipMember": SOURCE_MEMBER, "sourceSha256": SOURCE_SHA,
        "licenseZipMember": LICENSE_MEMBER, "licenseSha256": LICENSE_SHA,
    }
    (output / "provenance.json").write_text(json.dumps(info, indent=2) + "\n", encoding="utf-8")
    print(f"Verified KayKit {info['version']} original ZIP, GLB and CC0 notice")
