# 이미지 용량과 원화 관리

[게임 소개](../../README.md) · [개발과 배포](development.md) · [새 원화 보관과 복원](art-archive.md)

1.106.0에서 저장소의 이미지 858.92 MiB 중 725.25 MiB가 제작 원화다. **코드를 수정하거나 게임을 실행할 때는 가공된 그림만 있으면 된다.** 원화는 제작 도구로 그림을 다시 만들 때 필요하다.

## 개발용 파일만 받기

새 폴더에 복제할 때 다음 명령을 쓴다. 기존 작업 폴더와 GitHub 저장소의 파일은 바뀌지 않는다.

```sh
git clone --depth 1 --filter=blob:none --sparse https://github.com/codemaniaaa/murim-sect.git murim-sect-dev
cd murim-sect-dev
git sparse-checkout set src public tools
npm ci
npm run dev
```

[`git clone`](https://git-scm.com/docs/git-clone)에서 최신 커밋만 받고 파일 본문은 필요할 때 가져오도록 설정한다. [`sparse-checkout`](https://git-scm.com/docs/git-sparse-checkout)으로 루트의 설정 파일과 세 폴더만 펼친다. 이 방법은 **새로 받는 양**을 줄인다. 전체 이력이 필요한 작업에는 `--depth 1`을 생략한다.

다른 자료가 필요해지면 이 복제본에서 필요한 명령만 실행한다. 파일을 처음 가져올 때는 네트워크 연결이 필요하다.

| 작업 | 명령 |
| --- | --- |
| 설계 문서 읽기 | `git sparse-checkout add docs/design docs/tech` |
| 문서의 그림과 영상까지 보기 | `git sparse-checkout add docs` |
| 그림이나 공유 표지 다시 만들기 | `git sparse-checkout add art/raw` 후 [새 원화 복원](art-archive.md#다시-제작할-때) |
| 소리 다시 만들기 | `git sparse-checkout add audio/raw` |
| 배포 설정 확인하기 | `git sparse-checkout add .github` |
| 현재 버전의 모든 폴더 받기 | `git sparse-checkout disable` |

## 용량 비교

2026-12-14에 [1.106.0 병합본](https://github.com/codemaniaaa/murim-sect/commit/90d9a2484a7d3618c835a69a80f01e837c2993a1)으로 측정했다. 1 MiB는 1,048,576바이트다.

| 범위 | 파일 수 | 크기 |
| --- | ---: | ---: |
| 전체 버전의 추적 파일 | 2,236 | 1,023.55 MiB |
| 개발용 복제본의 작업 파일 | 1,360 | 85.95 MiB |
| 개발용 복제본의 Git 팩 | 3개 팩 | 83.76 MiB |
| 공개 빌드 `dist/` | 2,089 | 109.80 MiB |
| 공개 빌드 중 이미지 | 975 | 64.55 MiB |

첫 두 줄은 같은 버전의 파일을 비교한 값이다. 전체는 `git ls-tree -rl HEAD`의 파일 크기 합계, 개발용은 Windows에서 설치 전 작업 파일 합계다. 줄바꿈 형식에 따라 조금 달라진다. 두 값 모두 `.git/`, `node_modules/`, `dist/`를 제외한다. 개발용 복제본의 Git 팩은 `git count-objects -vH`로 별도 측정했다.

개발용 복제본에서 새로 설치한 후 형 검사, 단위 테스트 1,199건, 빌드, [브라우저 검사와 공개 빌드 검사](development.md#검사)를 모두 통과했다. 검사가 끝난 뒤에도 Git 팩은 83.76 MiB였다.

### 저장소에 있는 이미지

| 경로 | 용도 | 파일 수 | 크기 |
| --- | --- | ---: | ---: |
| `art/raw/` | 제작 원화 | 297 | 725.25 MiB |
| `docs/images/` | 문서의 화면 예시와 도해 | 450 | 69.06 MiB |
| `public/` | 게임용 그림, 아이콘과 공유 표지 | 943 | 63.95 MiB |
| `src/` | 화면 장식 등 | 44 | 0.66 MiB |

같은 Git 객체를 쓰는 중복 이미지는 세 쌍으로 작업 파일 크기 차이는 총 17,032바이트다. `git archive --format=zip -6 HEAD art/raw`로 측정한 ZIP은 706.11 MiB다. 원화 폴더 전체를 압축해도 약 2.6%만 줄어든다.

### 실제 접속 시 받는 양

[공개 게임](https://codemaniaaa.github.io/murim-sect/)을 Chrome의 새 프로필에서 캐시를 끄고 390×844, 화면 배율 2배로 한 번 측정했다. 같은 출처의 문서와 리소스에 대해 [압축된 응답 본문 크기](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming/encodedBodySize)를 합했다. HTTP 헤더는 제외했다.

| 측정 시점 | 이미지 본문 | 전체 본문 |
| --- | ---: | ---: |
| 표지 준비 2초 뒤 | 1.45 MiB | 2.75 MiB |
| 입문 후 수련 화면이 열린 지 3초 뒤, 표지부터 누적 | 2.54 MiB | 5.20 MiB |

두 시점 모두 원화와 문서 파일 요청은 0건이었다. 화면 크기, 저장한 진행, 캐시와 플레이 시간에 따라 결과는 달라진다.

## 저장소 관리 방식

### 1. 개발과 자동 검사에서 필요한 폴더만 받기

개발용 복제본의 작업 파일 크기는 약 92% 줄었다. [PR 검사](../../.github/workflows/ci.yml)와 [Pages 빌드](../../.github/workflows/deploy.yml)에도 `src`, `public`, `tools` 세 폴더를 지정했다. [checkout v6](https://github.com/actions/checkout/blob/v6/src/git-source-provider.ts#L168-L172)는 `sparse-checkout`을 설정하면 파일 본문을 필요할 때 받는다. 게임용 그림과 소리는 저장소에서 곧바로 읽는다.

### 2. 새 원화는 버전별로 보관하기

[원화 보관 도구](art-archive.md)는 새 그림만 버전별 ZIP으로 묶는다. [GitHub Releases 첨부 파일](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases) 하나는 2 GiB 미만이어야 한다. 저장소에는 게임용 그림과 제작법, 원본 다운로드 주소 및 SHA-256이 담긴 목록을 남긴다. 로컬 보관과 공개는 별도 명령이다.

### 3. 기존 원화는 보존하기

기존 원화 297장은 문서와 제작 도구에서 계속 참조한다. 새 커밋에서 지워도 [과거 커밋의 파일은 이력에 남는다](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github#removing-a-file-that-was-added-in-an-earlier-commit). 기존 원화와 커밋 이력을 유지하고 배포용 그림의 화질도 그대로 뒀다.
