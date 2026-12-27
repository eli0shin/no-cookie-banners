#!/usr/bin/env python3

import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent / "sealed-app.py"


class SealedApp(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.folder = Path(temporary.name)
        app = self.folder / "built" / "NoCookieBanners.app"
        (app / "PlugIns").mkdir(parents=True)
        (app / "NoCookieBanners").write_bytes(b"part of Apple's SDK" * 100)
        (app / "NoCookieBanners").chmod(0o755)
        (app / "PlugIns" / "manifest.json").write_text("{}")
        self.sealed = self.folder / "sealed"
        self.assertEqual(self.run_script("seal", app, self.sealed).returncode, 0)

    def run_script(self, *args, key="KEY", run="1"):
        env = os.environ | {"XCODE_SDK_DEPLOY_KEY": key, "GITHUB_RUN_ID": run}
        return subprocess.run([sys.executable, SCRIPT, *args], env=env, capture_output=True, text=True)

    def test_opens_as_it_was_sealed(self):
        # A secret can gain or lose its last newline on the way.
        result = self.run_script("open", self.sealed, self.folder / "opened", key="KEY\n")
        self.assertEqual(result.returncode, 0, result.stderr)
        app = self.folder / "opened" / "NoCookieBanners.app"
        self.assertEqual((app / "NoCookieBanners").read_bytes(), b"part of Apple's SDK" * 100)
        self.assertTrue(os.access(app / "NoCookieBanners", os.X_OK))
        self.assertEqual((app / "PlugIns" / "manifest.json").read_text(), "{}")

    def test_stays_shut_to_another_key_another_run_and_a_changed_file(self):
        changed = self.folder / "changed"
        data = bytearray(self.sealed.read_bytes())
        data[-1] ^= 1
        changed.write_bytes(data)
        for file, options in ((self.sealed, {"key": "OTHER"}), (self.sealed, {"run": "2"}), (changed, {})):
            result = self.run_script("open", file, self.folder / "opened", **options)
            self.assertEqual(result.returncode, 1)
            self.assertIn("wasn't sealed by this run", result.stderr)
            self.assertFalse((self.folder / "opened").exists())

    def test_needs_a_key(self):
        result = self.run_script("seal", self.folder / "built" / "NoCookieBanners.app", self.folder / "other", key="")
        self.assertEqual(result.returncode, 1)
        self.assertIn("XCODE_SDK_DEPLOY_KEY is not set", result.stderr)


if __name__ == "__main__":
    unittest.main()
