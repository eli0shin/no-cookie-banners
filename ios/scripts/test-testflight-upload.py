#!/usr/bin/env python3

import http.server
import io
import json
import os
import plistlib
import shutil
import subprocess
import sys
import tempfile
import threading
import unittest
import zipfile
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent / "testflight-upload.py"


def make_ipa(**changes):
    info = {
        "CFBundleIdentifier": "com.eli0shin.no-cookie-banners",
        "CFBundleShortVersionString": "1.2.3",
        "CFBundleVersion": "20261223.1",
        "TFInternalTestingOnly": True,
        **changes,
    }
    data = io.BytesIO()
    with zipfile.ZipFile(data, "w") as ipa:
        ipa.writestr("Payload/NoCookieBanners.app/Info.plist", plistlib.dumps(info, fmt=plistlib.FMT_BINARY))
        ipa.writestr("Payload/NoCookieBanners.app/NoCookieBanners", bytes(range(256)) * 40)
    return data.getvalue()


IPA = make_ipa()


class AppStoreConnect(http.server.BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def answer(self, body, status=200):
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def handle_any(self):
        fake = self.server.fake
        length = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(length)
        path = self.path.split("?")[0]
        if path.startswith("/part/"):
            fake.parts[int(path.rsplit("/", 1)[1])] = (body, self.headers.get("X-Part"))
            return self.answer({})
        fake.authorized &= self.headers.get("Authorization", "").count(".") == 2
        fake.calls.append((self.command, path, json.loads(body) if body else None))
        if path == "/v1/apps":
            names = ["com.eli0shin.no-cookie-banners.beta", *fake.apps]
            return self.answer({"data": [
                {"type": "apps", "id": str(i), "attributes": {"bundleId": name, "name": "No Cookie Banners"}}
                for i, name in enumerate(names)
            ]})
        if (self.command, path) == ("POST", "/v1/buildUploads"):
            return self.answer({"data": {"type": "buildUploads", "id": "up"}}, 201)
        if (self.command, path) == ("POST", "/v1/buildUploadFiles"):
            base = f"http://127.0.0.1:{self.server.server_port}/part"
            half = len(IPA) // 2
            return self.answer({"data": {"type": "buildUploadFiles", "id": "file", "attributes": {
                "uploadOperations": [
                    {"method": "PUT", "url": f"{base}/{i}", "offset": offset, "length": size,
                     "requestHeaders": [{"name": "X-Part", "value": str(i)}]}
                    for i, (offset, size) in enumerate([(0, half), (half, len(IPA) - half)])
                ],
            }}}, 201)
        if (self.command, path) == ("PATCH", "/v1/buildUploadFiles/file"):
            return self.answer({"data": {"type": "buildUploadFiles", "id": "file"}})
        if path == "/v1/builds":
            return self.answer({"data": [{"type": "builds", "attributes": {"version": v}} for v in fake.builds]})
        if path == "/v1/apps/1/buildUploads":
            return self.answer({"data": [
                {"type": "buildUploads", "attributes": {"cfBundleVersion": version, "state": {"state": state}}}
                for version, state in fake.uploads
            ]})
        if path == "/v1/buildUploads/up":
            state = fake.states.pop(0) if len(fake.states) > 1 else fake.states[0]
            return self.answer({
                "data": {"type": "buildUploads", "id": "up", "attributes": {"state": state}},
                "included": [{"type": "builds", "id": "b", "attributes": {
                    "version": "20261223.1", "buildAudienceType": fake.audience,
                    "processingState": fake.processing}}],
            })
        if path == "/v1/builds/b/buildBetaDetail":
            state = fake.testing.pop(0) if len(fake.testing) > 1 else fake.testing[0]
            return self.answer({"data": {"type": "buildBetaDetails", "id": "b", "attributes": {
                "internalBuildState": state}}})
        return self.answer({"errors": [{"detail": "no such call"}]}, 404)

    do_GET = do_POST = do_PATCH = do_PUT = handle_any


class Fake:
    def __init__(self, states=({"state": "PROCESSING"}, {"state": "COMPLETE"}), audience="INTERNAL_ONLY",
                 apps=("com.eli0shin.no-cookie-banners",), processing="VALID", testing=("READY_FOR_BETA_TESTING", "IN_BETA_TESTING"),
                 builds=(), uploads=()):
        self.states, self.audience, self.apps = list(states), audience, apps
        self.processing, self.testing, self.builds, self.uploads = processing, list(testing), builds, uploads
        self.calls, self.parts, self.authorized = [], {}, True


class TestFlightUpload(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.key = subprocess.run(
            ["openssl", "genpkey", "-algorithm", "EC", "-pkeyopt", "ec_paramgen_curve:P-256"],
            check=True, capture_output=True, text=True,
        ).stdout

    def run_script(self, fake, *args, script=SCRIPT, patience="60"):
        server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), AppStoreConnect)
        server.fake = fake
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            return subprocess.run(
                [sys.executable, str(script), *args],
                capture_output=True, text=True, timeout=60,
                env={
                    "PATH": os.environ["PATH"],
                    "APP_STORE_CONNECT_API_URL": f"http://127.0.0.1:{server.server_port}",
                    "APP_STORE_CONNECT_API_KEY_ID": "KEY",
                    "APP_STORE_CONNECT_API_ISSUER_ID": "ISSUER",
                    "APP_STORE_CONNECT_API_KEY_P8": self.key,
                    "TESTFLIGHT_POLL_SECONDS": "0.01",
                    "TESTFLIGHT_PROCESSING_SECONDS": patience,
                },
            )
        finally:
            server.shutdown()
            server.server_close()

    def upload(self, fake, data=IPA, **options):
        with tempfile.TemporaryDirectory() as folder:
            ipa = Path(folder) / "NoCookieBanners.ipa"
            ipa.write_bytes(data)
            return self.run_script(fake, str(ipa), **options)

    def test_uploads_every_part(self):
        fake = Fake()
        result = self.upload(fake)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertTrue(fake.authorized)
        self.assertEqual(b"".join(fake.parts[i][0] for i in (0, 1)), IPA)
        self.assertEqual([fake.parts[i][1] for i in (0, 1)], ["0", "1"])
        bodies = {(method, path): body for method, path, body in fake.calls}
        created = bodies["POST", "/v1/buildUploads"]["data"]
        self.assertEqual(created["attributes"], {
            "cfBundleShortVersionString": "1.2.3", "cfBundleVersion": "20261223.1", "platform": "IOS",
        })
        self.assertEqual(created["relationships"]["app"]["data"]["id"], "1")
        self.assertIs(bodies["PATCH", "/v1/buildUploadFiles/file"]["data"]["attributes"]["uploaded"], True)

    def test_waits_until_the_testers_have_it(self):
        fake = Fake()
        result = self.upload(fake)
        self.assertEqual(result.returncode, 0, result.stderr)
        waited = [path for method, path, _ in fake.calls if method == "GET" and path != "/v1/apps"]
        self.assertEqual(waited, ["/v1/buildUploads/up"] * 2 + ["/v1/builds/b/buildBetaDetail", "/v1/buildUploads/up",
                                                               "/v1/builds/b/buildBetaDetail"])
        self.assertIn("internal testers have No Cookie Banners 1.2.3 (20261223.1)", result.stderr)

    def test_a_processed_build_testers_cant_have_fails(self):
        result = self.upload(Fake(testing=["MISSING_EXPORT_COMPLIANCE"]))
        self.assertEqual(result.returncode, 1)
        self.assertIn("MISSING_EXPORT_COMPLIANCE", result.stderr)

    def test_a_build_no_tester_group_gets_fails(self):
        # Already processed, so that the one look it takes is at what the testers have.
        fake = Fake(states=[{"state": "COMPLETE"}], testing=["READY_FOR_BETA_TESTING"])
        result = self.upload(fake, patience="0")
        self.assertEqual(result.returncode, 1)
        self.assertIn("internal testers don't have the build after 0 minutes (READY_FOR_BETA_TESTING)", result.stderr)

    def test_a_rejected_build_fails_with_apples_reason(self):
        errors = [{"code": "90035", "description": "Invalid Signature."}]
        result = self.upload(Fake(states=[{"state": "FAILED", "errors": errors}]))
        self.assertEqual(result.returncode, 1)
        self.assertIn("90035: Invalid Signature.", result.stderr)

    def test_a_build_that_isnt_internal_only_fails(self):
        result = self.upload(Fake(audience="APP_STORE_ELIGIBLE"))
        self.assertEqual(result.returncode, 1)
        self.assertIn("APP_STORE_ELIGIBLE", result.stderr)

    def test_an_ipa_without_the_internal_only_mark_is_never_sent(self):
        fake = Fake()
        result = self.upload(fake, make_ipa(TFInternalTestingOnly=False))
        self.assertEqual(result.returncode, 1)
        self.assertIn("isn't marked for internal testing only", result.stderr)
        self.assertEqual(fake.calls, [])

    def test_another_app_is_never_sent(self):
        fake = Fake()
        result = self.upload(fake, make_ipa(CFBundleIdentifier="com.example.other"))
        self.assertEqual(result.returncode, 1)
        self.assertEqual(fake.calls, [])

    def test_a_build_apple_marks_invalid_fails(self):
        result = self.upload(Fake(processing="INVALID"))
        self.assertEqual(result.returncode, 1)
        self.assertIn("rejected the build", result.stderr)

    def test_a_build_apple_never_finishes_with_fails(self):
        result = self.upload(Fake(states=[{"state": "PROCESSING"}]), patience="0")
        self.assertEqual(result.returncode, 1)
        self.assertIn("internal testers don't have the build", result.stderr)

    def test_an_app_the_key_cant_see_fails(self):
        result = self.upload(Fake(apps=()))
        self.assertEqual(result.returncode, 1)
        self.assertIn("no app com.eli0shin.no-cookie-banners", result.stderr)

    def build_number(self, code=0, **fake):
        """What it prints about a commit made on 2026-12-25 at 09:30:05 UTC."""
        with tempfile.TemporaryDirectory() as folder:
            script = Path(folder) / SCRIPT.name
            shutil.copy(SCRIPT, script)
            env = {"PATH": os.environ["PATH"], "HOME": folder, "GIT_COMMITTER_DATE": "2026-12-25T04:30:05-05:00"}
            for command in (["init", "-q"], ["-c", "user.name=t", "-c", "user.email=t@example.com",
                                             "commit", "-q", "--allow-empty", "-m", "x"]):
                subprocess.run(["git", *command], cwd=folder, env=env, check=True)
            result = self.run_script(Fake(**fake), "--build-number", script=script)
        self.assertEqual(result.returncode, code, result.stderr)
        return result.stdout.strip() or result.stderr

    def test_the_build_number_is_the_commits_time(self):
        self.assertEqual(self.build_number(builds=["20261225.93004", "20261224.235959.7"]), "20261225.93005")

    def test_a_commit_built_again_gets_the_next_number(self):
        self.assertEqual(self.build_number(builds=["20261225.93005"]), "20261225.93005.1")
        # A rejected upload's number stays taken. Uploads keep the leading zero that builds lose.
        self.assertEqual(
            self.build_number(builds=["20261225.93005"], uploads=[("20261225.093005.1", "FAILED")]),
            "20261225.93005.2",
        )

    def test_an_older_commit_fails_once_a_newer_one_is_up(self):
        self.assertIn("from a newer commit", self.build_number(code=1, builds=["20261225.100000"]))
        self.assertIn("from a newer commit", self.build_number(code=1, uploads=[("20261225.100000", "PROCESSING")]))
        self.assertEqual(self.build_number(uploads=[("20261225.100000", "FAILED")]), "20261225.93005")


if __name__ == "__main__":
    unittest.main()
