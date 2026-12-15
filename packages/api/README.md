# OpenAI 호환 로컬 API (선택 기능)

이음큐브·에이닷올·톡톡박사를 OpenAI Chat Completions 형식으로 호출할 수 있게 해 주는 선택 기능입니다. 웹스토어 버전에는 들어 있지 않고, 소스에서 직접 빌드해야 쓸 수 있습니다.

OpenCode, Qwen Code 연결 방법은 [API 설정 가이드](https://gracefullight.dev/modu-da-ai/api/)에 있습니다.

```text
OpenAI 클라이언트 ──HTTP──▶ 127.0.0.1:8787 (packages/api)
                              │ native messaging (stdin/stdout)
                              ▼
                        확장 서비스 워커 (apps/extension/src/gateway.ts)
                              │ fetch, 브라우저 로그인 그대로
                              ▼
                  이음큐브 · 에이닷올 · 톡톡박사 웹 API
```

- 서비스 호출은 확장 안에서만 합니다. 쿠키와 토큰은 브라우저 밖으로 나가지 않고, 로컬 서버와 확장 사이에는 질문과 답변만 오갑니다.
- 서버는 `127.0.0.1`에서만 열리고, 모든 요청에 API 키가 있어야 합니다. Host가 `127.0.0.1`/`localhost`가 아니거나 웹 페이지(`Origin: http(s)://…`)에서 온 요청은 거절합니다.
- 서버는 Chrome이 확장 연결과 함께 띄우고, 브라우저를 닫으면 같이 꺼집니다.

## 설치

```sh
bun run build:api        # dist/를 API 빌드로 만듭니다(이름: 모두다아이 API, nativeMessaging 권한 추가)
bun run api install      # 네이티브 호스트 등록, API 키 생성
bun run api key          # API 키 출력
```

1. `chrome://extensions`에서 `dist/` 폴더를 불러오거나, 이미 불러왔다면 새로고침합니다.
2. `install`은 `dist/` 경로로 계산한 확장 ID에만 연결을 허용합니다. 다른 폴더나 ID를 쓰면 `--id=<확장 ID>`를 붙입니다. 포트는 `--port=8787`로 바꿉니다.
3. 설치된 Chromium 계열 브라우저(Chrome, Edge, Brave, Arc, Vivaldi, Chromium 등)에 모두 등록합니다. 지우려면 `bun run api uninstall`.

설정과 키는 `~/.config/modu-da-ai/api.json`(권한 600)에 있습니다. 지원 OS는 macOS와 Linux입니다.

## 사용

```sh
curl http://127.0.0.1:8787/v1/chat/completions \
  -H "Authorization: Bearer $(bun packages/api/src/cli.ts key)" \
  -H "Content-Type: application/json" \
  -d '{"model":"eumcube","messages":[{"role":"user","content":"안녕"}]}'
```

```python
from openai import OpenAI

client = OpenAI(base_url="http://127.0.0.1:8787/v1", api_key="sk-modu-...")
r = client.chat.completions.create(model="toktokbaksa", messages=[{"role": "user", "content": "안녕"}])
print(r.choices[0].message.content)
```

| model         | 서비스            |
| ------------- | ----------------- |
| `eumcube`     | 이음큐브 (KT)     |
| `adotall`     | 에이닷올 (SKT)    |
| `toktokbaksa` | 톡톡박사 (카카오) |

한글 이름(`이음큐브` 등)도 받습니다.

| 경로                        | 설명                                                               |
| --------------------------- | ------------------------------------------------------------------ |
| `GET /v1/models`            | 모델 목록                                                          |
| `POST /v1/chat/completions` | 답변. `stream: true`면 SSE(`chat.completion.chunk`, 끝에 `[DONE]`) |
| `GET /health`               | 확장 연결 여부와 서비스별 로그인 상태(읽기만 함)                   |

## 대화 이어 가기

OpenAI API는 매번 전체 대화를 보내고, 세 서비스는 서버에 대화방을 둡니다. 둘을 이렇게 맞춥니다.

- 이 서버가 받은 답변과 그 대화방을 메모리에 기억합니다. 다음 요청의 앞부분(마지막 질문 앞까지)이 기억한 대화와 같으면, 같은 대화방에 **마지막 질문만** 보냅니다.
- 모르는 대화(서버 재시작 뒤, 직접 만든 기록, system 메시지만 있는 경우)는 새 대화방을 만들고 `[지시]`·`[이전 대화]`·`[질문]`을 한 번에 적어 보냅니다.
- 비스트리밍 응답의 `X-Modu-Thread` 헤더에 원본 대화 주소가 있습니다.

## 한계

- 공식 API가 아닙니다. 사이트 웹 API가 바뀌면 실패할 수 있고, 각 서비스의 이용약관은 직접 확인해야 합니다.
- 요청 하나가 서비스 계정에 실제 대화 하나를 만듭니다. 대량·자동 호출은 피하세요.
- 텍스트만 지원합니다. 이미지·파일, tools/function calling, `n > 1`은 받지 않습니다. `temperature` 같은 생성 옵션은 무시하고, `usage`는 0으로 채웁니다.
- 서비스 오류와 시간 초과는 424로 돌려줍니다. OpenAI SDK는 5xx·408·429를 자동으로 다시 보내는데, 그때마다 서비스에 대화가 생기기 때문입니다. 스트리밍은 첫 글자가 올 때 시작하므로 그 전 실패도 424 JSON으로 옵니다. 답변 도중 끊기면 스트림 끝에 오류 이벤트를 보냅니다.
- 클라이언트가 연결을 끊어도 서비스 쪽 답변 생성은 멈추지 않습니다.
- 서비스에 로그인돼 있지 않으면 401 `service_login_required`를 돌려줍니다. 브라우저에서 로그인한 뒤 다시 보내세요.
