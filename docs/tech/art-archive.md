# 새 원화 보관과 복원

[이미지 용량](asset-size.md) · [제작 안내](../design/art-guide.md) · [보관 도구](../../tools/art/archive.py)

게임 실행, 테스트, 배포에는 `public/`과 `src/`의 가공본을 쓴다. **1.106.0까지 Git에 넣은 원화 297장은 그대로 둔다.** 이후에 추가하는 그림 원본만 버전별로 묶는다. 원화를 바꿀 때는 새 파일명을 쓴다.

| 파일 | 보관 위치 |
| --- | --- |
| 기존 원화, 원본 안내문 | Git이 이미 추적하는 `art/raw/` 파일 |
| 새 원화 | 로컬 `art/raw/` 및 버전별 ZIP |
| ZIP | 로컬 `.art-archives/murim-art-버전.zip` 및 공개 후 GitHub Releases |
| 원화 목록 | Git의 `tools/art/archives/버전.json` 및 공개 후 GitHub Releases |
| 게임용 그림과 제작 도구 | 기존 위치에서 Git으로 관리 |

저장소 루트에서 Python 3.10 이상으로 실행한다. npm 명령은 `python`을 호출한다. `python3`만 설치된 환경에서는 `npm run art:archive --` 대신 `python3 -B tools/art/archive.py`를 쓴다. 공개와 원격 다운로드에는 인증된 GitHub CLI(`gh`)가 필요하다.

## 새 그림을 넣을 때

1. 게임 버전을 먼저 정한다. `art/raw/`에 새 원화를 넣고 제작 도구로 게임용 그림을 만든다. 파일명에는 영문 소문자와 숫자, 하이픈, 밑줄을 쓴다. 첫 글자는 영문자나 숫자다. PNG, WebP, JPG, JPEG, AVIF를 소문자 확장자로 받는다.
2. 첫 명령으로 새 원화 이름을 검토한다. 한 버전의 그림을 모두 넣은 뒤 한 번만 묶는다.

```sh
npm run art:archive -- status
npm run art:archive -- pack
npm run art:archive -- verify
```

`pack`은 `package.json`의 버전을 쓰며 기존 Git 원화와 이전 보관 목록의 이름을 제외한다. 새 그림이 없으면 파일을 만들지 않는다. ZIP에 원본 바이트를 그대로 담아 ZIP 전체와 그림별 크기, SHA-256을 확인한다. ZIP은 2 GiB 미만이어야 한다. 같은 버전의 ZIP이나 목록을 덮어쓰지 않는다.

3. 생성한 JSON 목록과 가공본, 제작 도구, 사용한 프롬프트를 함께 커밋한다. 문서에는 새 원화 파일명과 목록 링크를 적는다. 목록에 있는 다운로드 주소는 공개 후에 열린다. 새 원화와 ZIP은 Git에서 제외하므로 **공개 전에는 반드시 작업 폴더 밖에도 복사본을 보관한다.**

## 공개할 때

해당 목록을 포함한 커밋이 GitHub에 올라간 뒤 **공개 승인을 받았을 때만** 실행한다. 아래 `1.107.0`은 절차를 보여 주는 예시다.

```sh
npm run art:archive -- verify 1.107.0
npm run art:archive -- publish 1.107.0
```

`publish`는 ZIP을 다시 검증하고 목록이 현재 커밋과 일치하는지 확인한다. [GitHub CLI](https://cli.github.com/manual/gh_release_create)로 `codemaniaaa/murim-sect`의 현재 커밋에 `art-v1.107.0` 태그와 공개 릴리스를 만들고 ZIP과 JSON을 첨부한다. 게임의 최신 릴리스 표시를 유지하기 위해 `--latest=false`를 쓴다. 자동 검사와 Pages 배포는 이 명령을 실행하지 않는다.

공개 후에는 새 복제본에서 아래 원격 복원을 실행해 다운로드와 무결성을 확인한다. 기존 원화나 백업을 자동으로 삭제하는 단계는 없다.

## 다시 제작할 때

부분 복제본에서는 먼저 `git sparse-checkout add art/raw`로 Git의 기존 원화를 받는다. 새 원화는 다음 명령 중 필요한 것만 실행한다.

| 목적 | 명령 |
| --- | --- |
| 로컬 ZIP에서 한 버전 복원 | `npm run art:archive -- restore 1.107.0` |
| 누락된 ZIP까지 GitHub에서 받아 한 버전 복원 | `npm run art:archive -- restore 1.107.0 --download` |
| 모든 목록에 대해 누락된 파일 복원 | `npm run art:archive -- restore --download` |
| 로컬 원화와 목록으로 잃어버린 ZIP 다시 만들기 | `npm run art:archive -- pack 1.107.0` |

`restore`는 목록과 파일이 모두 일치하는지 확인한 뒤 `art/raw/`의 빈 자리에만 쓴다. 같은 파일은 건너뛴다. 내용이 다른 파일이나 손상된 ZIP이 있으면 복원 전에 멈춘다. `verify`는 버전을 생략하면 모든 목록의 로컬 ZIP을 검사한다. 원화만 복원했다면 필요할 때 `npm run art`로 다시 가공한다.

## 검증

`python -B -m unittest discover -s tools/art -p test_archive.py`로 새 원화 선별, 재생성, 충돌과 손상 처리, 경로 검사, 다운로드 및 공개 명령을 시험한다. 원격 명령은 모의 호출한다. 1.106.0 원화 297장을 별도 임시 폴더에서 묶고 복원해 모두 원본과 바이트 단위로 일치함을 확인했다.
