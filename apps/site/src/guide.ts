// Content of the API setup guide (api/index.html). Plain strings so the page, the copy
// buttons and the LLM prompts all show exactly the same commands and settings.

export const API_BASE = "http://127.0.0.1:8787/v1";
export const KEY_ENV = "MODU_API_KEY";

export const apiModels = [
  { id: "eumcube", name: "이음큐브", org: "KT" },
  { id: "adotall", name: "에이닷올", org: "SKT" },
  { id: "toktokbaksa", name: "톡톡박사", org: "카카오" },
] as const;

export const setup = `git clone https://github.com/gracefullight/modu-da-ai.git
cd modu-da-ai
bun install
bun run build:api   # dist/를 API 빌드(모두다아이 API)로 만들어요
bun run api install # 네이티브 호스트 등록, API 키 생성`;

export const keyEnv = `# modu-da-ai 폴더에서 실행해요. 키는 화면에 찍지 않고 변수에만 넣어요.
export ${KEY_ENV}="$(bun run --silent api key)"

# 연결 확인: 모델 3개가 보이면 돼요.
curl -s ${API_BASE}/models -H "Authorization: Bearer $${KEY_ENV}"`;

const capabilities = `"capabilities": { "tools": false, "input": ["text"], "output": ["text"] }`;

export const opencodeConfig = `{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "modu": {
      "name": "모두다아이",
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": {
        "baseURL": "${API_BASE}",
        "apiKey": "{env:${KEY_ENV}}"
      },
      "models": {
${apiModels
  .map(
    (m, i) => `        "${m.id}": {
          "name": "${m.name}",
          ${capabilities}
        }${i < apiModels.length - 1 ? "," : ""}`,
  )
  .join("\n")}
      }
    }
  }
}`;

export const opencodeTitle = `{
  "agents": {
    "title": { "disabled": true }
  }
}`;

export const opencodeRun = `opencode            # 실행한 뒤 /models 에서 "모두다아이" 모델을 골라요
opencode run --model modu/eumcube "TypeScript satisfies 연산자를 예시와 함께 설명해 줘"

# OpenCode를 백그라운드 서비스로 쓰고 있다면 서비스에도 키를 넘겨요
opencode service set env ${KEY_ENV} "$${KEY_ENV}"`;

export const qwenConfig = `{
  "modelProviders": {
    "openai": [
${apiModels
  .map(
    (m, i) =>
      `      { "id": "${m.id}", "name": "${m.name} (모두다아이)", "envKey": "${KEY_ENV}", "baseUrl": "${API_BASE}" }${i < apiModels.length - 1 ? "," : ""}`,
  )
  .join("\n")}
    ]
  },
  "security": { "auth": { "selectedType": "openai" } },
  "model": { "name": "eumcube" }
}`;

export const qwenMemory = `{
  "memory": {
    "enableManagedAutoMemory": false,
    "enableManagedAutoDream": false
  }
}`;

export const qwenRun = `qwen                # 실행한 뒤 /model 에서 모델을 바꿔요
qwen -p "TypeScript satisfies 연산자를 예시와 함께 설명해 줘" --model toktokbaksa`;

const common = `공통 정보
- API 주소: ${API_BASE} (OpenAI Chat Completions 호환, 스트리밍 지원)
- API 키: 환경변수 ${KEY_ENV}에 들어 있어. 키 값을 설정 파일에 직접 쓰거나 화면에 출력하지 마.
- 모델 ID: ${apiModels.map((m) => `${m.id}(${m.name})`).join(", ")}
- 텍스트만 주고받고, 도구 호출(function calling)과 이미지 입력은 안 돼.
- 요청 하나가 서비스 계정에 실제 대화 하나를 만들어.

진행 방법
1. 지금 설정 파일을 읽고, 바꿀 부분을 diff로 보여 준 다음 내 확인을 받고 나서 저장해 줘.
2. 기존 설정은 지우지 말고 필요한 항목만 합쳐 줘. JSON 문법이 깨지지 않게 해 줘.
3. 저장한 뒤 ${KEY_ENV}가 설정돼 있는지 확인해 줘(값은 출력하지 마). 없으면 modu-da-ai 폴더에서 export ${KEY_ENV}="$(bun run --silent api key)"를 쓰라고 알려 줘.
4. curl -s ${API_BASE}/models -H "Authorization: Bearer $${KEY_ENV}"로 연결을 확인해 줘. 모델에 실제 질문을 보내는 건 내가 직접 할게.`;

export const opencodePrompt = `OpenCode에 "모두다아이" 로컬 API를 OpenAI 호환 provider로 추가해 줘.

${common}

OpenCode 설정
- 파일: ~/.config/opencode/opencode.json (opencode.jsonc를 쓰고 있으면 그 파일)
- providers.modu 항목을 추가해 줘: name "모두다아이", package "@opencode/ai/providers/openai-compatible", settings.baseURL "${API_BASE}", settings.apiKey "{env:${KEY_ENV}}"
- models에 ${apiModels.map((m) => m.id).join(", ")} 세 개를 넣고, 각각 name은 ${apiModels.map((m) => m.name).join(", ")}, ${capabilities}로 해 줘.
- opencode --version으로 버전을 먼저 확인해 줘. 기존 설정이 옛 형식(provider, npm, options)이면 같은 형식으로 맞춰 줘. 한 provider에 두 형식을 섞지 마.
- OpenCode는 질문마다 제목 생성 요청을 한 번 더 보내서 서비스에 대화가 하나 더 생겨. agents.title.disabled를 true로 할지 나에게 물어봐 줘(모든 모델의 자동 제목이 꺼져).
- OpenCode를 백그라운드 서비스로 쓰고 있으면 opencode service set env ${KEY_ENV} "$${KEY_ENV}"가 필요하다고 알려 줘.
- 끝나면 /models에서 modu/eumcube처럼 고르면 된다고 알려 줘.`;

export const qwenPrompt = `Qwen Code에 "모두다아이" 로컬 API를 OpenAI 호환 모델로 추가해 줘.

${common}

Qwen Code 설정
- 파일: ~/.qwen/settings.json
- modelProviders.openai 배열에 세 항목을 추가해 줘. 각 항목은 id, name, envKey "${KEY_ENV}", baseUrl "${API_BASE}"이고, id/name은 ${apiModels.map((m) => `${m.id}/"${m.name} (모두다아이)"`).join(", ")}이야.
- 배열에 다른 모델이 있으면 그대로 둬.
- security.auth.selectedType과 model.name이 비어 있으면 "openai"와 "eumcube"로 넣어 줘. 이미 다른 값이 있으면 바꾸지 말고 /model에서 고를 수 있다고만 알려 줘.
- Qwen Code는 답변마다 자동 메모리 정리 요청을 한 번 더 보내서 서비스에 대화가 하나 더 생겨. memory.enableManagedAutoMemory와 memory.enableManagedAutoDream을 false로 할지 나에게 물어봐 줘(다른 모델의 자동 메모리도 꺼져).
- 끝나면 qwen을 실행해 /model에서 고르면 된다고 알려 줘.`;

export const curlExample = `curl ${API_BASE}/chat/completions \\
  -H "Authorization: Bearer $${KEY_ENV}" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"eumcube","messages":[{"role":"user","content":"안녕"}]}'`;
