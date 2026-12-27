#!/usr/bin/env python3
"""The app one CI job builds and the next one signs. This repository's artifacts are public and the app
has pieces of Apple's SDK linked in, so it travels sealed with a key made from XCODE_SDK_DEPLOY_KEY:
only who can read the SDK can open it, and only in the run that sealed it.

sealed-app.py seal <NoCookieBanners.app> <file>: seals the app.
sealed-app.py open <file> <folder>: writes <folder>/NoCookieBanners.app, or fails if this run didn't
  seal it.

Environment: XCODE_SDK_DEPLOY_KEY and GITHUB_RUN_ID.
"""
import io
import os
import pathlib
import sys
import tarfile

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.hashes import SHA256
from cryptography.hazmat.primitives.kdf.hkdf import HKDF


def fail(message):
    sys.exit(f"sealed-app: {message}")


def setting(name):
    return os.environ.get(name, "").strip().encode() or fail(f"{name} is not set")


def cipher():
    return AESGCM(HKDF(SHA256(), 32, salt=None, info=b"no-cookie-banners sealed app").derive(setting("XCODE_SDK_DEPLOY_KEY")))


def seal(app, file):
    data = io.BytesIO()
    with tarfile.open(fileobj=data, mode="w:gz") as tar:
        tar.add(app, "NoCookieBanners.app")
    nonce = os.urandom(12)
    pathlib.Path(file).write_bytes(nonce + cipher().encrypt(nonce, data.getvalue(), setting("GITHUB_RUN_ID")))


def open_app(file, folder):
    sealed = pathlib.Path(file).read_bytes()
    try:
        data = cipher().decrypt(sealed[:12], sealed[12:], setting("GITHUB_RUN_ID"))
    except InvalidTag:
        fail(f"{file} wasn't sealed by this run with this key")
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as tar:
        tar.extractall(folder, filter="data")


if __name__ == "__main__":
    command = {"seal": seal, "open": open_app}.get(sys.argv[1] if len(sys.argv) == 4 else "")
    if not command:
        sys.exit(__doc__)
    command(*sys.argv[2:])
