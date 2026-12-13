"""별도 보관하는 새 원화. 게임 빌드와 배포는 이 ZIP을 내려받지 않는다."""

import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import BadZipFile, ZIP_STORED, ZipFile, ZipInfo

REPO = "codemaniaaa/murim-sect"
RAW = Path("art/raw")
CATALOG = Path("tools/art/archives")
CACHE = Path(".art-archives")
LIMIT = 2 * 1024**3
VERSION = re.compile(r"\d+\.\d+\.\d+", re.ASCII)
# Windows 예약어도 다른 환경에서 미리 거른다.
IMAGE = re.compile(r"(?!(?:aux|prn|con|nul|com[1-9]|lpt[1-9])\.)[a-z0-9][a-z0-9_-]*\.(?:png|webp|jpe?g|avif)")
HASH = re.compile(r"[0-9a-f]{64}")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(stream):
    h = sha256()
    for block in iter(lambda: stream.read(1024 * 1024), b""):
        h.update(block)
    return h.hexdigest()


def fingerprint(path):
    require(not path.is_symlink() and path.is_file(), f"일반 파일이 아닙니다. {path}")
    with path.open("rb") as data:
        return {"bytes": path.stat().st_size, "sha256": digest(data)}


def install_new(part, dest):
    # 두 경로는 같은 파일 시스템에 있다. Windows의 rename은 기존 파일을 대체하지 않는다.
    if os.name == "nt":
        part.rename(dest)
    else:
        dest.hardlink_to(part)


def tag(version):
    return f"art-v{version}"


def filename(version):
    return f"murim-art-{version}.zip"


def url(version):
    return f"https://github.com/{REPO}/releases/download/{tag(version)}/{filename(version)}"


def valid_record(record):
    return (isinstance(record, dict) and type(record.get("bytes")) is int
            and 0 < record["bytes"] < LIMIT and isinstance(record.get("sha256"), str)
            and HASH.fullmatch(record["sha256"]))


def catalog(root, tracked):
    """CI의 부분 복제에서도 Git에 있는 파일명과 목록만으로 중복을 검사한다."""
    result = {}
    known = set(tracked)
    for path in sorted((root / CATALOG).glob("*.json")):
        version = path.stem
        data = json.loads(path.read_text(encoding="utf-8"))
        require(VERSION.fullmatch(version) and isinstance(data, dict)
                and data.get("version") == version and data.get("url") == url(version)
                and valid_record(data.get("archive")), f"보관 목록 오류. {path}")
        files = data.get("files")
        require(isinstance(files, list) and files, f"빈 보관 목록. {path}")
        for entry in files:
            require(valid_record(entry), f"크기 또는 SHA-256 오류. {path}")
            name = entry.get("name")
            require(isinstance(name, str) and IMAGE.fullmatch(name),
                    f"허용되지 않은 파일명. {name}")
            require(name not in known, f"원본 경로가 겹칩니다. {name}")
            known.add(name)
        require(sum(f["bytes"] for f in files) < data["archive"]["bytes"],
                f"무압축 ZIP 크기 오류. {path}")
        result[version] = data
    return result


def pending(root, tracked, records):
    known = set(tracked)
    for data in records.values():
        known.update(entry["name"] for entry in data["files"])
    folder = root / RAW
    if not folder.exists():
        return []
    files = []
    for path in sorted(folder.iterdir()):
        if path.name in known or path.name in {"README.md", ".DS_Store", "Thumbs.db"}:
            continue
        require(IMAGE.fullmatch(path.name) and path.is_file()
                and not path.is_symlink(), f"원화 경로를 확인하세요. {path}")
        files.append(path)
    return files


def verify(path, record):
    """ZIP 전체와 각 항목을 모두 검사한다. ZIP 안의 경로를 추출 경로로 쓰지 않는다."""
    require(fingerprint(path) == record["archive"], f"ZIP 크기 또는 SHA-256 불일치. {path}")
    with ZipFile(path) as archive:
        require(archive.namelist() == [e["name"] for e in record["files"]], "ZIP 파일 목록 불일치")
        for entry in record["files"]:
            info = archive.getinfo(entry["name"])
            require(info.compress_type == ZIP_STORED and info.file_size == entry["bytes"],
                    f"ZIP 형식 또는 원화 크기 불일치. {info.filename}")
            with archive.open(info) as data:
                require(digest(data) == entry["sha256"], f"원화 SHA-256 불일치. {info.filename}")


def pack(root, version, files, original=None):
    require(isinstance(version, str) and VERSION.fullmatch(version), "게임 버전을 확인하세요.")
    path = root / CACHE / filename(version)
    manifest = root / CATALOG / f"{version}.json"
    require(not path.exists() and (original or not manifest.exists()), f"{version} 보관본이 이미 있습니다.")
    entries = [{"name": p.name, **fingerprint(p)} for p in files]
    require(entries and all(valid_record(e) for e in entries), "비어 있거나 너무 큰 원화가 있습니다.")
    require(sum(e["bytes"] for e in entries) < LIMIT, "한 버전의 ZIP은 2 GiB 미만이어야 합니다.")
    path.parent.mkdir(parents=True, exist_ok=True)
    manifest.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=path.parent) as tmp:
        part = Path(tmp) / path.name
        with ZipFile(part, "x") as archive:
            for file in files:
                # 고정한 시각과 권한으로 다른 환경에서도 같은 ZIP을 만든다.
                info = ZipInfo(file.name)
                info.create_system = 3
                info.external_attr = 0o100644 << 16
                with file.open("rb") as src, archive.open(info, "w") as dst:
                    shutil.copyfileobj(src, dst)
        require(part.stat().st_size < LIMIT, "ZIP이 GitHub 첨부 한도를 넘었습니다.")
        data = {"version": version, "url": url(version), "archive": fingerprint(part), "files": entries}
        if original:
            require(data == original, "기록된 보관본과 다릅니다. 다시 만든 ZIP을 저장하지 않습니다.")
        verify(part, data)
        # 같은 경로에 있던 파일은 건드리지 않는다.
        install_new(part, path)
        if not original:
            with manifest.open("x", encoding="utf-8", newline="\n") as out:
                out.write(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
    print(f"검증 완료 · 원화 {len(files)}장 · {path}\nGit에 넣을 목록 · {manifest}")
    return data


def missing(root, record):
    result = []
    for entry in record["files"]:
        dest = root / RAW / entry["name"]
        if dest.exists() or dest.is_symlink():
            actual = fingerprint(dest)
            require(all(actual[k] == entry[k] for k in actual), f"다른 원본이 있습니다. {dest}")
        else:
            result.append(dest)
    return result


def download(root, record):
    version = record["version"]
    cache = root / CACHE
    cache.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=cache) as tmp:
        path = Path(tmp) / filename(version)
        subprocess.run(["gh", "release", "download", tag(version), "--repo", REPO,
                        "--pattern", path.name, "--output", str(path)], check=True)
        verify(path, record)
        install_new(path, cache / path.name)


def restore(root, records, allow_download):
    # 하나라도 충돌하거나 손상되면 원화 폴더에 파일을 넣기 전에 멈춘다.
    jobs = []
    for version, record in records.items():
        files = missing(root, record)
        if not files:
            continue
        path = root / CACHE / filename(version)
        if not path.exists() and allow_download:
            download(root, record)
        require(path.exists(), f"{path} 파일이 필요합니다. {record['url']}")
        verify(path, record)
        jobs.append((path, files))
    for path, files in jobs:
        (root / RAW).mkdir(parents=True, exist_ok=True)
        with ZipFile(path) as archive, TemporaryDirectory(dir=root / RAW) as tmp:
            for dest in files:
                part = Path(tmp) / dest.name
                with archive.open(dest.name) as src, part.open("xb") as dst:
                    shutil.copyfileobj(src, dst)
                install_new(part, dest)
    print(f"원화 {sum(len(files) for _, files in jobs)}장 복원 완료")


def publish(root, version, record):
    path = root / CACHE / filename(version)
    manifest = CATALOG / f"{version}.json"
    verify(path, record)
    commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root, text=True).strip()
    saved = subprocess.check_output(["git", "show", f"{commit}:{manifest.as_posix()}"], cwd=root)
    require(json.loads(saved) == record, "목록을 커밋한 뒤 게시하세요.")
    subprocess.run(["gh", "release", "create", tag(version), str(path), str(root / manifest),
                    "--repo", REPO, "--target", commit, "--latest=false",
                    "--title", f"무림 문파 {version} 제작 원화",
                    "--notes", f"원화 {len(record['files'])}장 · ZIP SHA-256 {record['archive']['sha256']}"],
                   check=True)


def main(root):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["status", "pack", "verify", "restore", "publish"])
    parser.add_argument("version", nargs="?")
    parser.add_argument("--download", action="store_true", help="복원할 때 누락된 ZIP을 GitHub에서 가져온다")
    args = parser.parse_args()
    require(not args.download or args.action == "restore", "--download는 restore 전용입니다.")
    require(not args.version or args.action != "status", "버전 인수를 확인하세요.")
    for folder in (RAW, CACHE, CATALOG):
        require((root / folder).resolve() == root / folder, f"폴더 링크는 허용하지 않습니다. {folder}")
    paths = subprocess.check_output(["git", "ls-files", "-z", "--", "art/raw"], cwd=root, text=True)
    tracked = {Path(p).name for p in paths.split("\0") if p and p != "art/raw/README.md"}
    records = catalog(root, tracked)
    if args.version:
        require(args.version in records, f"해당 버전의 목록이 없습니다. {args.version}")
        records = {args.version: records[args.version]}
    if args.action == "pack" and args.version:
        data = records[args.version]
        pack(root, args.version, [root / RAW / entry["name"] for entry in data["files"]], data)
    elif args.action in {"status", "pack"}:
        files = pending(root, tracked, records)
        absent = sum(len(missing(root, rec)) for rec in records.values())
        print(f"Git 원화 {len(tracked)}장 · 보관 목록 {len(records)}개 · 미복원 {absent}장 · 새 원화 {len(files)}장")
        for file in files:
            print(file.name)
        if files and args.action == "pack":
            version = json.loads((root / "package.json").read_text(encoding="utf-8"))["version"]
            pack(root, version, files)
    elif args.action == "restore":
        restore(root, records, args.download)
    elif args.action == "publish":
        require(args.version, "공개할 버전을 명시하세요.")
        publish(root, args.version, records[args.version])
    else:
        for version, record in records.items():
            verify(root / CACHE / filename(version), record)
        print(f"보관본 {len(records)}개 검증 완료")


if __name__ == "__main__":
    try:
        main(Path(__file__).resolve().parents[2])
    except (OSError, ValueError, KeyError, BadZipFile, subprocess.CalledProcessError) as error:
        sys.exit(f"원화 보관 실패 · {error}")
