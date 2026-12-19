# 모두다 AI (모두다아이) · Modu Da AI

**'모두의 AI'(모두아이, AI for All) 세 서비스의 질문과 답변을 한 화면에서 확인하는 Chrome 확장 프로그램입니다.**

소개 페이지: https://moduda-ai.gracefullight.dev/

'모두의 AI'(AI for All)는 과학기술정보통신부와 SKT·카카오·KT 컨소시엄이 2026년 12월 15일 함께 출시한 전 국민 AI 서비스 공동 브랜드입니다. KT **이음큐브**, SKT **에이닷올**, 카카오 **톡톡박사** 세 서비스가 있는데, 서비스마다 사이트가 따로라서 같은 질문을 세 번 입력하고 답변을 오가며 비교해야 합니다.

모두다 AI(모두다아이)는 질문을 한 번 입력하면 세 서비스에 동시에 보내고, 답변을 한 화면에 모아 보여 줍니다. 서비스마다 답이 어떻게 다른지, 어디가 먼저 답했는지 바로 볼 수 있어요.

![세 서비스 답변을 한 화면에서 비교](docs/compare.jpg)

> 모두다 AI는 개인이 만든 비공식 오픈소스 프로젝트입니다. 과학기술정보통신부, '모두의 AI'(AI for All) 및 각 서비스 운영사와 제휴하거나 공식 인증을 받지 않았습니다.

## 주요 기능

- **한 번에 질문**: 이음큐브(KT), 에이닷올(SKT), 톡톡박사(카카오)에 동시에 전송. `@`로 보낼 서비스를 고를 수 있어요.
- **화면 배치**: 좌우·위아래·탭 배치, 크기 조절, 크게 보기, 숨기기, 스크롤 함께 움직이기.
- **실시간 답변**: 답변이 쓰이는 대로 표시하고 서비스별 응답 시간을 보여 줍니다.
- **이어서 질문**: 후속 질문은 각 서비스의 같은 대화로 이어져 앞 내용을 기억합니다.
- **탭 없이 동작**: 텍스트 질문은 서비스 사이트를 열지 않고 확장 화면에서 바로 주고받습니다.
- **대화 관리**: 제목·질문·답변 검색(띄어쓰기 무관, 찾은 부분 미리보기), 고정, 이름 변경, Markdown 저장, 삭제. 가장 먼저 도착한 서비스의 대화 제목을 자동으로 붙이고, 다른 서비스가 지은 제목은 이름 변경 때 제안합니다.
- **편의 기능**: `/` 템플릿(요약·비교·코드 검토), 음성 입력, 답변 읽어주기·복사, 원본 대화 열기.
- **언어**: 화면 문구는 한국어와 English를 지원합니다. 처음에는 Chrome 표시 언어를 따르고, 사이드바나 설정의 언어 메뉴에서 고른 언어를 기억합니다. 질문과 AI 답변은 번역하지 않습니다.
- **설정**: 언어, 테마(시스템·라이트·다크), 스크롤 함께 움직이기, 대화 모두 삭제, 문제 제보(GitHub 이슈), 소스 코드·개인정보처리방침 바로가기.

![이름 변경 제안](docs/rename.jpg)

## 설치

1. [Chrome 웹스토어](https://chromewebstore.google.com/detail/moaelgiajabphkngafcjpmicoifhocha)에서 **Chrome에 추가**를 누릅니다.
   - 직접 설치하려면 [릴리스](https://github.com/gracefullight/modu-da-ai/releases/latest)에서 ZIP을 받아 압축을 풀고, `chrome://extensions` → 개발자 모드 → **압축해제된 확장 프로그램을 로드합니다** → `manifest.json`이 있는 폴더를 선택합니다.
2. 같은 Chrome 프로필에서 [이음큐브](https://ai.daum.net/moai?w=ai), [에이닷올](https://all.adot.ai), [톡톡박사](https://ai4all.kakao.com)에 각각 로그인합니다.
3. 툴바의 모두다 AI 아이콘을 누르고, 오른쪽 위 **연결 관리**에서 세 서비스가 "연결됨"인지 확인한 뒤 질문하세요. Enter는 전송, Shift+Enter는 줄바꿈입니다.

업데이트할 때는 압축을 풀었던 같은 폴더에 새 파일을 덮어쓰고 확장 관리 화면에서 새로고침하세요. 다른 폴더에 새로 설치하면 별도 확장으로 인식되어 이전 대화가 보이지 않을 수 있습니다.

## 동작 방식

- 텍스트 질문은 확장 화면에서 각 서비스의 웹 API로 바로 보냅니다. 이 브라우저에 로그인된 상태(쿠키)를 브라우저가 그대로 붙이므로 별도 로그인이나 API 키가 필요 없습니다.
- 매니페스트의 호스트 권한은 세 서비스 주소(`ai.daum.net`, `all.adot.ai`, `ai4all.kakao.com`, 톡톡박사 대화 서버 `chatkit.kakao.com`)뿐입니다. 로그인 쿠키를 붙인 API 호출과 아래 헤더 설정에 필요합니다. 파일 첨부용 콘텐츠 스크립트도 이 세 서비스 도메인에서만 실행됩니다.
- 서비스들이 요청 출처를 확인하기 때문에, `declarativeNetRequest` 세션 규칙으로 **이 확장이 직접 보내는 요청에만** 각 서비스 주소를 Origin/Referer로 설정합니다. 다른 사이트나 사용자가 보는 페이지의 요청은 건드리지 않습니다.
- 파일을 첨부한 질문은 해당 사이트를 백그라운드 탭으로 열어 업로드합니다. 세 곳 공통 형식은 JPG/JPEG, PNG, PDF, DOCX, HWP, HWPX이고, 합계 24 MiB까지 보낼 수 있습니다. 서비스별 개수·용량 제한은 각 사이트가 정합니다.
- 각 서비스가 API를 바꾸면 전송이나 수신이 실패할 수 있습니다. 실패한 질문은 자동으로 다시 보내지 않습니다.

## 개인정보

- 개발자 서버, 광고 스크립트, 분석·추적 코드가 없습니다. 질문은 사용자가 고른 서비스에만 전송됩니다.
- 사이드바의 광고 영역은 고정 문구와 링크(후원, 메일 문의)뿐이며 외부 광고를 불러오지 않습니다.
- 대화 기록과 설정은 이 브라우저의 확장 저장소에만 평문으로 저장됩니다. 모두다 AI에서 삭제해도 각 서비스의 원본 대화는 남습니다. 공용 프로필에서는 쓰지 마세요.
- 로그인 쿠키와 비밀번호는 읽거나 저장하지 않습니다. 톡톡박사는 서비스가 발급하는 이용 토큰을 메모리에서만 써서 같은 서비스 서버로 보냅니다.
- 음성 입력은 Chrome Web Speech API를 사용하며, 브라우저가 인식 서비스에 음성을 보낼 수 있습니다. 녹음은 저장하지 않습니다.
- 자세한 내용은 [개인정보처리방침](PRIVACY.md)을 확인하세요.

## 후원

모두다 AI가 도움이 됐다면 [GitHub Sponsors](https://github.com/sponsors/gracefullight)로 응원해 주세요. 앱의 **설정 → 후원하기**에서도 열 수 있습니다.

## 문제 제보

버그나 제안은 [GitHub 이슈](https://github.com/gracefullight/modu-da-ai/issues)로 남겨 주세요. 앱의 **설정 → 문제 제보**에서도 바로 열 수 있습니다.

## 개발

[Bun](https://bun.sh) 1.4 이상(패키지 관리·스크립트), Node.js 26 LTS 이상(Vitest 실행). React + TypeScript, Tailwind CSS v4(KRDS 토큰), Pretendard, Phosphor, Biome, Vite, Manifest V3.

```sh
mise install        # bun, hk, pkl
hk install          # pre-commit·pre-push 훅: Biome(GritQL 플러그인 포함) + TypeScript 7 타입체크
bun install
bun run check       # Biome 포맷·린트 (@gracefullight/biome-plugin 규칙 12개)
bun run typecheck   # 모든 워크스페이스 tsc (TypeScript 7)
bun run build
bunx playwright-core install chromium
bun run test        # Vitest projects: 확장(빌드된 확장을 Chromium에 로드해 모의 API로 검증)·protocol·api
SHELL_TEST=1 bun run test  # GUI를 띄울 수 없는 환경용
```

### 구조

[Bun 워크스페이스](https://bun.sh/docs/install/workspaces)입니다. 루트에서 `bun install` 한 번으로 모두 설치하고, 루트 스크립트가 각 워크스페이스를 실행합니다.

| 경로 | 패키지 | 내용 |
| --- | --- | --- |
| `apps/extension` | `@modu-da-ai/extension` | Chrome 확장. 빌드 결과는 루트 `dist/`에 둡니다(압축 해제 확장 ID가 이 경로로 정해짐) |
| `apps/site` | `@modu-da-ai/site` | 소개 페이지 (GitHub Pages) |
| `packages/protocol` | `@modu-da-ai/protocol` | OpenAI 요청 ↔ 서비스 대화 변환과 확장·로컬 서버 메시지 타입 (순수 함수) |
| `packages/api` | `@modu-da-ai/api` | OpenAI 호환 로컬 서버 (네이티브 메시징 호스트) |

### OpenAI 호환 로컬 API (선택)

세 서비스를 `http://127.0.0.1:8787/v1/chat/completions`로 호출할 수 있는 별도 빌드입니다. 서비스 호출은 확장 안에서 브라우저 로그인 그대로 하고, 쿠키는 브라우저 밖으로 나가지 않습니다. 웹스토어 버전에는 들어 있지 않습니다.

```sh
bun run build:api        # dist/를 API 빌드로 (nativeMessaging 권한 추가)
bun run api install      # 네이티브 호스트 등록과 API 키 생성
```

자세한 사용법과 한계는 [packages/api/README.md](packages/api/README.md)를 확인하세요.

### 릴리스

[Release Please](https://github.com/googleapis/release-please)가 main의 [Conventional Commits](https://www.conventionalcommits.org/ko/)(`feat:`, `fix:` 등)로 릴리스를 자동으로 만듭니다. main에 푸시된 커밋이 테스트(Extension checks)를 통과하면 릴리스 PR을 열고 바로 머지합니다. 그러면 `package.json`·`apps/extension/package.json`·`apps/extension/public/manifest.json` 버전과 `CHANGELOG.md`가 갱신되고, 태그와 GitHub 릴리스가 생성되며, 빌드한 확장 ZIP이 릴리스에 첨부됩니다. 이어서 [webstore.yml](.github/workflows/webstore.yml)이 같은 ZIP을 Chrome 웹스토어에 올리고 검토를 요청합니다. 검토 대기 중인 이전 버전이 있으면 그 제출을 취소하고 새 버전으로 바꿉니다. 인증은 GitHub OIDC와 Google Workload Identity Federation으로 서비스 계정을 쓰기 때문에 저장소에 키나 토큰이 없습니다. Actions에서 webstore 워크플로를 태그 없이 수동 실행하면 스토어 상태만 확인합니다. 같은 릴리스에서 Firefox 빌드(`bun run build:firefox`)와 소스 ZIP도 만들어 릴리스에 첨부하고, `FIREFOX_AMO_API_KEY`·`FIREFOX_AMO_API_SECRET` 시크릿이 있으면 [Firefox 부가 기능](https://addons.mozilla.org)에도 제출합니다. 같은 ZIP은 `EDGE_CLIENT_ID`·`EDGE_API_KEY`·`EDGE_PRODUCT_ID` 시크릿이 있으면 [Microsoft Edge 추가 기능](https://microsoftedge.microsoft.com/addons)에도 제출합니다([edge.yml](.github/workflows/edge.yml)). Edge API 키는 만료되므로 Partner Center에서 갱신해 시크릿을 바꿔야 합니다. [웨일 스토어](https://store.whale.naver.com)는 업로드 API가 없어서, 새 버전은 개발자 대시보드에서 릴리스 ZIP을 직접 올립니다. `docs`, `test`, `chore`, `ci` 커밋만 있으면 릴리스하지 않습니다.

### 소개 페이지

`apps/site/`는 GitHub Pages로 배포하는 랜딩 페이지입니다(Vite, React, TypeScript, Tailwind CSS v4, basecn, React Bits, three.js). 히어로의 3D 모델은 `apps/site/blender/build_scene.py`로 Blender에서 만들어 `apps/site/public/models/modu.glb`로 내보냅니다.

```sh
bun run site   # 개발 서버 (빌드는 bun run build:site)
uv run --python 3.13 --with bpy python apps/site/blender/build_scene.py  # 3D 모델 다시 만들기
```

빌드할 때 `index.html`에 구조화 데이터(JSON-LD: WebSite, SoftwareApplication, FAQPage)를 넣고 `sitemap.xml`을 만듭니다. FAQ와 링크는 페이지와 같은 `apps/site/src/content.ts`, `apps/site/src/site.ts`에서 가져옵니다. `llms.txt`, `site.webmanifest`, 파비콘(`favicon.svg`·`favicon.ico`·`apple-touch-icon.png`·`icons/`)은 `apps/site/public/`에 있습니다. 공유 이미지 `og.jpg`는 개발 서버에서 `/modu-da-ai/brand/og.html`을 1200×630으로 캡처해 만듭니다.

main에 `apps/site/` 변경이 푸시되면 Landing page 워크플로가 빌드해 배포합니다. `apps/site/` 변경은 확장 릴리스에 포함되지 않습니다.

테스트는 실제 서비스 대신 로컬 모의 API를 사용합니다. 실제 서비스의 전송 성공을 보증하지는 않습니다.

이 프로젝트는 [oh-my-agent](https://github.com/first-fluke/oh-my-agent)로 만들었습니다.

만든 사람: [gracefullight](https://github.com/gracefullight)

## 라이선스

MIT + NO CLAUDE License (MITNC-1.0). See [LICENSE](LICENSE).
