"""임시 폴더와 가짜 gh 호출만 쓴다. Git 원화가 없는 부분 복제에서도 실행한다."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

import archive as art


class ArchiveTest(TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.raw = self.root / art.RAW
        self.raw.mkdir(parents=True)
        self.image = self.raw / "courtyard-1.png"
        self.image.write_bytes(b"first\x00\xff")
        self.zip = self.root / art.CACHE / art.filename("1.2.3")
        self.index = self.root / art.CATALOG / "1.2.3.json"
        quiet = patch("builtins.print")
        quiet.start()
        self.addCleanup(quiet.stop)

    def pack(self):
        return art.pack(self.root, "1.2.3", [self.image])

    def test_only_new_images(self):
        (self.raw / "README.md").touch()
        (self.raw / "old.png").touch()
        self.assertEqual(art.pending(self.root, {"old.png"}, {}), [self.image])
        self.pack()
        catalog = art.catalog(self.root, {"old.png"})
        self.assertEqual(art.pending(self.root, {"old.png"}, catalog), [])
        second = self.raw / "second.webp"
        second.write_bytes(b"next")
        self.assertEqual(art.pending(self.root, {"old.png"}, catalog), [second])
        with self.assertRaises(ValueError):
            art.pack(self.root, "1.2.3", [second])

    def test_restore_and_rebuild(self):
        first = self.pack()
        self.assertEqual(first["url"], "https://github.com/codemaniaaa/murim-sect/releases/download/art-v1.2.3/murim-art-1.2.3.zip")
        self.image.unlink()
        records = art.catalog(self.root, set())
        art.restore(self.root, records, False)
        self.assertEqual(self.image.read_bytes(), b"first\x00\xff")
        self.zip.unlink()
        art.restore(self.root, records, False)  # 같은 원화가 있으면 ZIP이 없어도 된다.
        self.assertEqual(art.pack(self.root, "1.2.3", [self.image], first), first)

    def test_conflict_in_later_version_writes_nothing(self):
        self.pack()
        other = self.raw / "other.jpg"
        other.write_bytes(b"v2")
        art.pack(self.root, "1.2.4", [other])
        self.image.unlink()
        other.write_bytes(b"local edits")
        with self.assertRaisesRegex(ValueError, "다른 원본"):
            art.restore(self.root, art.catalog(self.root, set()), False)
        self.assertFalse(self.image.exists())
        self.assertEqual(other.read_bytes(), b"local edits")

    def test_corrupt_archive_or_image(self):
        record = self.pack()
        self.image.unlink()
        record["files"][0]["sha256"] = "0" * 64
        with self.assertRaisesRegex(ValueError, "원화 SHA-256"):
            art.restore(self.root, {"1.2.3": record}, False)
        self.zip.write_bytes(b"corrupt")
        with self.assertRaisesRegex(ValueError, "ZIP 크기"):
            art.restore(self.root, art.catalog(self.root, set()), False)
        self.assertFalse(self.image.exists())

    def test_bad_paths_and_collisions(self):
        record = self.pack()
        with self.assertRaisesRegex(ValueError, "겹칩니다"):
            art.catalog(self.root, {self.image.name})
        for name in ("../outside.png", "sub/image.png", "C:\\bad.png", "con.png", "bad.exe"):
            with self.subTest(name=name), self.assertRaises(ValueError):
                record["files"][0]["name"] = name
                self.index.write_text(json.dumps(record), encoding="utf-8")
                art.catalog(self.root, set())

    @patch("archive.subprocess.run")
    def test_download_is_explicit_and_checks_before_caching(self, run):
        self.pack()
        self.image.unlink()
        original = self.zip.read_bytes()
        self.zip.unlink()
        records = art.catalog(self.root, set())
        with self.assertRaises(ValueError):
            art.restore(self.root, records, False)
        run.assert_not_called()
        run.side_effect = lambda cmd, **kw: Path(cmd[-1]).write_bytes(b"invalid")
        with self.assertRaises(ValueError):
            art.restore(self.root, records, True)
        self.assertFalse(self.zip.exists())
        run.side_effect = lambda cmd, **kw: Path(cmd[-1]).write_bytes(original)
        art.restore(self.root, records, True)
        self.assertEqual(self.image.read_bytes(), b"first\x00\xff")
        self.assertEqual(run.call_args.args[0][:4], ["gh", "release", "download", "art-v1.2.3"])

    @patch("archive.subprocess.run")
    @patch("archive.subprocess.check_output")
    def test_publish_needs_committed_manifest_and_intact_zip(self, git, run):
        data = self.pack()
        git.side_effect = ["abc", b"{}", "abc", self.index.read_bytes()]
        with self.assertRaises(ValueError):
            art.publish(self.root, "1.2.3", data)
        run.assert_not_called()
        art.publish(self.root, "1.2.3", data)
        cmd = run.call_args.args[0]
        self.assertEqual(cmd[:4], ["gh", "release", "create", "art-v1.2.3"])
        self.assertIn("--latest=false", cmd)
        self.assertEqual(cmd[cmd.index("--target") + 1], "abc")
        self.zip.write_bytes(b"bad")
        with self.assertRaises(ValueError):
            art.publish(self.root, "1.2.3", data)
        run.assert_called_once()
