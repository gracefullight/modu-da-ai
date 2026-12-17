// UI strings for the extension page, the content script (bridge) and attachment checks.
// Kept free of DOM and React so the bridge bundle and the Node tests can import it.
// User questions and AI answers are never passed through here.

export type Lang = "ko" | "en";

/** Menu order and each language's own name. */
export const LANGS: readonly (readonly [Lang, string])[] = [
  ["ko", "한국어"],
  ["en", "English"],
];

/** localStorage key for a language the user picked. Absent means "follow Chrome". */
export const LANG_KEY = "modu.lang.v1";

export const isLang = (v: unknown): v is Lang => v === "ko" || v === "en";

/** Chrome's UI language, or the page language where `chrome.i18n` is missing (tests, web preview). */
export function uiLanguage(): string {
  try {
    const chromeUi = typeof chrome === "undefined" ? "" : chrome.i18n?.getUILanguage?.();
    return chromeUi || globalThis.navigator?.language || "";
  } catch {
    return "";
  }
}

/** A saved choice wins; otherwise Korean for a Korean Chrome and English for everything else. */
export function resolveLang(saved: unknown, ui: string = uiLanguage()): Lang {
  if (isLang(saved)) return saved;
  return /^ko(?:[-_]|$)/i.test(ui) ? "ko" : "en";
}

const fixed = (n: number) => n.toFixed(1);

const ko = {
  appName: "모두다아이",
  fullName: "모두다아이(모두다AI)",
  docTitle: "모두다아이 · AI 답변 비교",
  services: ["이음큐브", "에이닷올", "톡톡박사"],
  language: "언어",

  seconds: (s: number) => `${fixed(s)}초`,
  duration: (s: number) =>
    s < 60 ? `${fixed(s)}초` : `${Math.floor(s / 60)}분 ${fixed(s % 60)}초`,
  answering: "답변 받는 중",
  answered: "답변",
  answeredIn: (d: string) => `답변 · ${d}`,
  failed: "실패",
  arrived: (done: number, total: number) => `${total}곳 중 ${done}곳 도착`,
  allAnswered: (n: number) => `${n}곳 모두 답변`,
  someFailed: (ok: number, failed: number) => `${ok}곳 답변 · ${failed}곳 실패`,
  fastest: (name: string, d: string) => `가장 빠른 곳 ${name} ${d}`,
  total: (d: string) => `전체 ${d}`,

  madeBy: "만든 사람",
  report: "문제 제보",
  issues: "GitHub 이슈",
  sponsor: "후원하기",
  source: "소스 코드",
  privacy: "개인정보처리방침",
  ad: "광고",
  adTitle: "광고 영역",
  adBody: "GitHub Sponsors로 후원하신 뒤 메일로 문의 부탁드려요.",
  adEmail: "메일 문의",
  adSubject: "[모두다아이] 광고 문의",

  themeSystem: "시스템",
  themeLight: "라이트",
  themeDark: "다크",

  finishFirst: "음성 입력이나 파일 읽기를 마친 뒤 이동하세요.",
  installFirst: "Chrome에 확장 프로그램을 설치한 뒤 전송하세요.",
  readFailed: "파일을 읽지 못했어요. 다시 선택하세요.",
  clearDraft: "먼저 작성 중인 질문을 정리하세요.",
  reattach: "파일을 다시 선택하고 내용을 확인한 뒤 전송하세요.",
  resendConfirm: "이미 전송된 질문일 수 있어요. 다시 보낼까요?",
  waiting: "답변 대기 중",
  answerOf: (name: string) => `${name} 답변`,
  writing: "답변 쓰는 중",
  retryAttach: "다시 첨부해 보내기",
  retry: "다시 보내기",
  copy: "답변 복사",
  copied: "복사했어요.",
  clipboardFailed: "클립보드 권한을 확인하세요.",
  openThread: "원본 대화 열기",
  openService: "서비스 열기",
  openOriginal: (name: string) => `${name} 원본 열기`,
  notSent: (name: string) => `${name}에는 보내지 않았어요`,
  placeholder: "질문을 입력하세요. / 템플릿 · @ AI 선택",
  placeholderFollowUp: "이어서 질문하세요",
  removeFile: (name: string) => `${name} 삭제`,
  uploadNote: "전송하면 선택한 서비스에 파일이 올라갑니다. 모두다아이에는 파일명만 남아요.",
  adotDaily: " 에이닷올은 하루 3개까지 가능해요.",
  continueThread: "이전 대화에 이어서 질문",
  newThread: "새 대화에서 질문",
  attach: "파일 첨부",
  sendTo: (n: number) => `${n}곳에 전송`,

  collapse: "메뉴 접기",
  expand: "메뉴 펼치기",
  newChat: "새 대화",
  searchChats: "대화 검색",
  results: "검색 결과",
  chats: "내 대화",
  question: "질문",
  answer: "답변",
  noResults: "검색 결과가 없어요.",
  noChats: "아직 대화가 없어요.",
  settings: "설정",
  lightMode: "라이트 모드",
  darkMode: "다크 모드",
  namedBy: (name: string) => `${name}이 붙인 이름`,
  rename: "이름 변경",
  pin: "대화 고정",
  unpin: "고정 해제",
  saveMarkdown: "Markdown 저장",
  deleteChat: "대화 삭제",
  deleteConfirm: "모두다아이에서 이 대화를 삭제할까요? 각 AI의 원본은 그대로 남습니다.",
  connections: "연결 관리",
  connectedCount: "연결된 서비스 수",
  storageFull: "저장 공간이 부족합니다. 대화를 내보내고 오래된 기록을 삭제하세요.",
  heroTitle: "한 번 물으면 세 AI가 답해요",
  heroSub: "질문을 보낼 AI를 아래에서 선택하세요.",
  starters: [
    ["아이디어 찾기", "작은 팀이 일주일 안에 만들 수 있는 서비스 아이디어 3개를 제안해 줘."],
    ["장단점 비교", "재택근무와 사무실 근무의 장단점을 같은 기준으로 비교해 줘."],
    ["코드 검토", "다음 코드에서 오류 가능성과 개선점을 찾아 줘.\n"],
  ],
  keepOpen: "답변을 받는 동안 이 화면을 열어 두세요.",
  noPersonal: "개인정보는 입력하지 마세요.",
  close: "닫기",
  connectIntro:
    "이 Chrome 프로필의 로그인 상태로 각 서비스에 바로 질문해요. 탭을 따로 열지 않아요. 로그인이 풀리면 해당 사이트를 열어 다시 로그인하세요.",
  connected: "연결됨",
  signInNeeded: "로그인 필요",
  open: "열기",
  fileTabs: "파일을 첨부한 질문만 해당 사이트를 백그라운드 탭으로 열어 올려요.",
  recheck: "연결 다시 확인",
  display: "화면",
  theme: "테마",
  syncScroll: "스크롤 함께 움직이기",
  syncScrollHint: "답변 하나를 스크롤하면 다른 답변도 같은 질문 위치로 따라가요.",
  syncScrollOff: "스크롤 따로 움직이기",
  history: "기록",
  savedChats: "저장된 대화",
  count: (n: number) => `${n}개`,
  deleteAll: "모두 삭제",
  deleteAllConfirm: (n: number) =>
    `모두다아이에 저장된 대화 ${n}개를 모두 삭제할까요? 되돌릴 수 없어요. 각 AI 서비스의 원본 대화는 그대로 남아요.`,
  deletedAll: "대화를 모두 삭제했어요.",
  localOnly: "대화 기록은 이 브라우저에만 저장돼요.",
  about: "정보",
  omaBody:
    "모두다아이도 oh-my-agent로 만들었어요. Claude Code, Codex, Cursor 같은 코딩 에이전트에 스킬과 전문 에이전트 팀을 붙여 주는 오픈소스예요.",
  viewOnGitHub: "GitHub에서 보기",

  sideBySide: "좌우로 나란히",
  stacked: "위아래로 나란히",
  tabs: "탭으로 하나씩",
  show: (name: string) => `${name} 보이기`,
  equalSize: "같은 크기로",
  answers: "답변",
  restore: "원래 크기로",
  maximize: "이 답변만 크게",
  restoreName: (name: string) => `${name} 원래 크기로`,
  maximizeName: (name: string) => `${name} 크게 보기`,
  hide: "이 답변 숨기기",
  hideName: (name: string) => `${name} 숨기기`,
  resize: (a: string, b: string) => `${a}와 ${b} 크기 조절`,
  resizeHint: "끌어서 크기 조절 · 두 번 눌러 같은 크기로",

  chatName: "대화 이름",
  saveName: "이름 저장",
  cancel: "취소",
  cancelRename: "이름 변경 취소",
  otherNames: "다른 AI가 지은 이름",
  suggestion: (service: string, title: string) => `${service} 제안: ${title}`,

  readAloud: "답변 읽어주기",
  stopReading: "읽기 중지",
  noVoice: (korean: boolean): string =>
    korean ? "기기의 한국어 음성을 확인하세요." : "기기의 영어 음성을 확인하세요.",

  voiceInput: "음성 입력",
  stopVoice: "음성 입력 종료",
  cancelVoice: "음성 입력 취소",
  voiceConsent:
    "음성 인식을 위해 녹음된 음성이 브라우저의 음성 인식 서비스 제공업체로 전송될 수 있어요. 인식된 글은 입력창에만 추가되며 자동으로 전송되지 않아요.",
  agree: "동의하고 시작",
  recognizing: "인식 중…",
  listening: "말씀해 주세요…",
  voiceUnsupported: "이 브라우저는 음성 입력을 지원하지 않아요. 직접 입력해 주세요.",
  voiceFailed: "음성 인식에 실패했어요. 다시 시도해 주세요.",
  voiceStartFailed: "음성 입력을 시작하지 못했어요. 다시 시도해 주세요.",
  voiceStopFailed: "음성 입력을 마치지 못했어요. 다시 시도해 주세요.",
  voiceErrors: {
    "not-allowed": "브라우저와 기기 설정에서 마이크 권한을 허용해 주세요.",
    "service-not-allowed": "브라우저에서 음성 인식 서비스 사용이 차단됐어요.",
    "audio-capture": "마이크 연결과 사용 상태를 확인해 주세요.",
    "no-speech": "말소리가 들리지 않았어요. 마이크를 확인하고 다시 말씀해 주세요.",
    // Speech was heard but the recognition service never answered. Chromium-based browsers
    // other than Chrome often ship Web Speech without a working service.
    "no-result":
      "말소리는 들렸지만 이 브라우저의 음성 인식 서비스가 답하지 않았어요. Chrome에서 다시 시도하거나 직접 입력해 주세요.",
    network: "네트워크 연결을 확인하고 다시 시도해 주세요.",
    "language-not-supported": "이 브라우저는 한국어 음성 인식을 지원하지 않아요.",
    aborted: "음성 입력이 중단됐어요.",
  } as Record<string, string>,

  commands: [
    ["/요약", "핵심만 세 줄로 정리", "다음 내용을 핵심만 세 줄로 요약해 줘.\n"],
    ["/비교", "같은 기준으로 장단점 비교", "다음 선택지의 장단점을 같은 기준으로 비교해 줘.\n"],
    ["/코드", "오류와 개선점 검토", "다음 코드에서 오류 가능성과 개선점을 찾아 줘.\n"],
  ],
  onlyThis: "이 AI만 선택",
  all: "전체",
  allThree: "세 AI 모두 선택",
  targets: "전송 대상",
  templates: "질문 템플릿",
  openTemplates: "질문 템플릿 열기",
  template: "템플릿",

  /** Failures saved with a result, re-rendered in the current language. `{service}` is filled in. */
  errors: {
    interrupted: "답변 수신이 중단됐어요. 원본 대화를 확인하세요.",
    failed: "답변을 받지 못했어요. 원본 대화를 확인하세요.",
    extensionOnly: "Chrome 확장 프로그램에서 전송할 수 있어요.",
    empty: "답변이 비어 있어요. 원본 대화를 확인하세요.",
    login: "{service}에 로그인돼 있지 않아요. 사이트에서 로그인한 뒤 다시 보내세요.",
    dropped: "답변을 받는 중 연결이 끊겼어요. 원본 대화에서 답변을 확인하세요.",
    noEditor: "입력창을 찾지 못했어요. 원본 탭을 열어 로그인 상태를 확인하세요.",
    noThread: "원본 주소가 없어 다음 질문은 새 대화로 시작합니다.",
    noReply: "답변을 불러오지 못했어요. 원본 탭을 확인하세요.",
    tabLost: "탭 연결이 끊겼어요. 중복 전송을 막기 위해 다시 보내지 않았어요.",
  },

  /** Attachment limits per service. */
  files: {
    max5: "한 번에 5개까지 첨부할 수 있어요.",
    perDay3: "하루에 3개까지 첨부할 수 있어요.",
    one: "한 번에 1개만 첨부할 수 있어요.",
    unsupported: (name: string) => `${name} 형식을 지원하지 않아요.`,
    empty: (name: string) => `${name} 파일이 비어 있어요.`,
    image10: "이미지는 10 MB까지 가능해요.",
    doc5: "문서는 5 MB까지 가능해요.",
    image20: "이미지는 20 MiB까지 가능해요.",
    doc50: "문서는 50 MiB까지 가능해요.",
    total100: "첨부 합계가 100 MiB 미만이어야 해요.",
    total24: "모두다아이는 한 번에 총 24 MiB까지 전송해요.",
  },

  /** Messages from the content script that drives a site's own composer. */
  bridge: {
    timeout: "2분이 지났어요. 원본 탭에서 답변을 확인하세요.",
    notFresh: "새 대화 화면이 아닙니다.",
    noEditor: "입력창을 찾지 못했어요. 로그인을 확인하세요.",
    tooLong: (n: number) => `질문은 ${n}자 이하로 입력하세요.`,
    existing: "기존 대화가 있어 전송하지 않았어요.",
    draft: "원본 탭에 작성 중인 글이나 첨부 파일이 있어 보내지 않았어요.",
    checkEditor: "입력창을 확인하세요.",
    afterAttach: "첨부 후 입력창을 확인할 수 없어요.",
    editorChanged: "입력창이 바뀌어 중단했어요.",
    pageChanged: "화면이 변경되어 전송을 중단했어요.",
    noSend: "전송 버튼이 없어 질문을 입력창에 남겼어요.",
    busy: "이미 답변을 받고 있어요.",
    checkQuestion: "질문을 다시 확인하세요.",
    cannotAttach: "첨부할 수 없는 화면이에요. 원본 탭을 확인하세요.",
    changedWhileAttaching: "첨부 중 화면이 바뀌어 전송하지 않았어요.",
    attachUnconfirmed:
      "첨부를 확인하지 못해 질문을 보내지 않았어요. 원본 탭에서 파일과 업로드 한도를 확인하세요.",
  },
};

export type Messages = typeof ko;
export type ErrorCode = keyof Messages["errors"];
export type BridgeText = Messages["bridge"];

const en: Messages = {
  appName: "Modu Da AI",
  fullName: "Modu Da AI",
  docTitle: "Modu Da AI · Compare AI answers",
  services: ["EeumCube", "A.ll", "Dr. TalkTalk"],
  language: "Language",

  seconds: (s) => `${fixed(s)}s`,
  duration: (s) => (s < 60 ? `${fixed(s)}s` : `${Math.floor(s / 60)}m ${fixed(s % 60)}s`),
  answering: "Answering",
  answered: "Answered",
  answeredIn: (d) => `Answered · ${d}`,
  failed: "Failed",
  arrived: (done, total) => `${done} of ${total} answered`,
  allAnswered: (n) => (n === 1 ? "Answered" : `All ${n} answered`),
  someFailed: (ok, failed) => `${ok} answered · ${failed} failed`,
  fastest: (name, d) => `Fastest: ${name} ${d}`,
  total: (d) => `Total ${d}`,

  madeBy: "Made by",
  report: "Report a problem",
  issues: "GitHub Issues",
  sponsor: "Sponsor",
  source: "Source code",
  privacy: "Privacy policy",
  ad: "Ad",
  adTitle: "Ad space",
  adBody: "Sponsor on GitHub Sponsors, then email us.",
  adEmail: "Email us",
  adSubject: "[Modu Da AI] Ad inquiry",

  themeSystem: "System",
  themeLight: "Light",
  themeDark: "Dark",

  finishFirst: "Finish voice input or file reading first.",
  installFirst: "Install the Chrome extension to send questions.",
  readFailed: "Couldn't read the file. Select it again.",
  clearDraft: "Clear the question you're writing first.",
  reattach: "Select the file again, check the question, then send.",
  resendConfirm: "This question may already have been sent. Send it again?",
  waiting: "Waiting for an answer",
  answerOf: (name) => `${name} answer`,
  writing: "Writing",
  retryAttach: "Reattach and send",
  retry: "Send again",
  copy: "Copy answer",
  copied: "Copied.",
  clipboardFailed: "Check clipboard permission.",
  openThread: "Open original chat",
  openService: "Open service",
  openOriginal: (name) => `Open ${name}`,
  notSent: (name) => `Not sent to ${name}`,
  placeholder: "Ask anything. / for templates · @ to pick AIs",
  placeholderFollowUp: "Ask a follow-up",
  removeFile: (name) => `Remove ${name}`,
  uploadNote:
    "Files upload to the selected services when you send. Modu Da AI keeps only the file names.",
  adotDaily: " A.ll allows 3 files a day.",
  continueThread: "Continue the previous chat",
  newThread: "Ask in a new chat",
  attach: "Attach files",
  sendTo: (n) => `Send to ${n} ${n === 1 ? "AI" : "AIs"}`,

  collapse: "Collapse menu",
  expand: "Expand menu",
  newChat: "New chat",
  searchChats: "Search chats",
  results: "Results",
  chats: "Chats",
  question: "Question",
  answer: "Answer",
  noResults: "No results.",
  noChats: "No chats yet.",
  settings: "Settings",
  lightMode: "Light mode",
  darkMode: "Dark mode",
  namedBy: (name) => `Named by ${name}`,
  rename: "Rename",
  pin: "Pin chat",
  unpin: "Unpin",
  saveMarkdown: "Save as Markdown",
  deleteChat: "Delete chat",
  deleteConfirm: "Delete this chat from Modu Da AI? The original chats stay on each AI service.",
  connections: "Connections",
  connectedCount: "Connected services",
  storageFull: "Storage is full. Export your chats and delete old ones.",
  heroTitle: "Ask once, three AIs answer",
  heroSub: "Choose which AIs get your question.",
  starters: [
    ["Find ideas", "Suggest 3 service ideas a small team could build in a week."],
    [
      "Compare pros and cons",
      "Compare the pros and cons of remote and office work on the same criteria.",
    ],
    ["Review code", "Find possible bugs and improvements in the following code.\n"],
  ],
  keepOpen: "Keep this page open while answers arrive.",
  noPersonal: "Don't enter personal information.",
  close: "Close",
  connectIntro:
    "Questions go straight to each service with this Chrome profile's sign-ins, without opening tabs. If you get signed out, open the site and sign in again.",
  connected: "Connected",
  signInNeeded: "Sign-in needed",
  open: "Open",
  fileTabs: "Only questions with attachments open the site in a background tab to upload them.",
  recheck: "Check again",
  display: "Display",
  theme: "Theme",
  syncScroll: "Sync scrolling",
  syncScrollHint: "Scroll one answer and the others follow to the same question.",
  syncScrollOff: "Scroll separately",
  history: "History",
  savedChats: "Saved chats",
  count: (n) => String(n),
  deleteAll: "Delete all",
  deleteAllConfirm: (n) =>
    `Delete all ${n} chats saved in Modu Da AI? This can't be undone. The original chats stay on each AI service.`,
  deletedAll: "All chats deleted.",
  localOnly: "Chats are saved only in this browser.",
  about: "About",
  omaBody:
    "Modu Da AI was built with oh-my-agent, an open-source kit that adds skills and specialist agent teams to coding agents like Claude Code, Codex and Cursor.",
  viewOnGitHub: "View on GitHub",

  sideBySide: "Side by side",
  stacked: "Stacked",
  tabs: "One tab each",
  show: (name) => `Show ${name}`,
  equalSize: "Equal sizes",
  answers: "Answers",
  restore: "Restore size",
  maximize: "Maximize this answer",
  restoreName: (name) => `Restore ${name}`,
  maximizeName: (name) => `Maximize ${name}`,
  hide: "Hide this answer",
  hideName: (name) => `Hide ${name}`,
  resize: (a, b) => `Resize ${a} and ${b}`,
  resizeHint: "Drag to resize · double-click for equal sizes",

  chatName: "Chat name",
  saveName: "Save name",
  cancel: "Cancel",
  cancelRename: "Cancel rename",
  otherNames: "Names from other AIs",
  suggestion: (service, title) => `${service} suggestion: ${title}`,

  readAloud: "Read aloud",
  stopReading: "Stop reading",
  noVoice: (korean) =>
    korean ? "Install a Korean voice on this device." : "Install an English voice on this device.",

  voiceInput: "Voice input",
  stopVoice: "Stop voice input",
  cancelVoice: "Cancel voice input",
  voiceConsent:
    "Your voice may be sent to your browser's speech recognition provider. Recognized text only goes into the input box and is never sent automatically.",
  agree: "Agree and start",
  recognizing: "Recognizing…",
  listening: "Listening…",
  voiceUnsupported: "This browser doesn't support voice input. Type your question instead.",
  voiceFailed: "Speech recognition failed. Try again.",
  voiceStartFailed: "Couldn't start voice input. Try again.",
  voiceStopFailed: "Couldn't stop voice input. Try again.",
  voiceErrors: {
    "not-allowed": "Allow microphone access in your browser and device settings.",
    "service-not-allowed": "This browser blocks its speech recognition service.",
    "audio-capture": "Check that your microphone is connected and not in use.",
    "no-speech": "No speech detected. Check your microphone and try again.",
    "no-result":
      "Speech was heard, but this browser's recognition service didn't respond. Try again in Chrome or type instead.",
    network: "Check your network connection and try again.",
    "language-not-supported": "This browser doesn't support English speech recognition.",
    aborted: "Voice input stopped.",
  },

  commands: [
    ["/summary", "Three-line summary", "Summarize the following in three lines.\n"],
    [
      "/compare",
      "Pros and cons on the same criteria",
      "Compare the pros and cons of the following options on the same criteria.\n",
    ],
    [
      "/code",
      "Find bugs and improvements",
      "Find possible bugs and improvements in the following code.\n",
    ],
  ],
  onlyThis: "Only this AI",
  all: "All",
  allThree: "All three AIs",
  targets: "Send to",
  templates: "Question templates",
  openTemplates: "Open question templates",
  template: "Templates",

  errors: {
    interrupted: "The answer was interrupted. Check the original chat.",
    failed: "No answer came back. Check the original chat.",
    extensionOnly: "Questions can only be sent from the Chrome extension.",
    empty: "The answer was empty. Check the original chat.",
    login: "You're not signed in to {service}. Sign in on the site, then send again.",
    dropped: "The connection dropped mid-answer. Check the original chat for the answer.",
    noEditor: "Couldn't find the input box. Open the original tab and check that you're signed in.",
    noThread: "The original chat link is missing, so the next question starts a new chat.",
    noReply: "Couldn't load the answer. Check the original tab.",
    tabLost: "The tab disconnected. To avoid sending twice, the question wasn't resent.",
  },

  files: {
    max5: "Up to 5 files at a time.",
    perDay3: "Up to 3 files a day.",
    one: "One file at a time.",
    unsupported: (name) => `${name}: file type not supported.`,
    empty: (name) => `${name} is empty.`,
    image10: "Images up to 10 MB.",
    doc5: "Documents up to 5 MB.",
    image20: "Images up to 20 MiB.",
    doc50: "Documents up to 50 MiB.",
    total100: "Attachments must total less than 100 MiB.",
    total24: "Modu Da AI sends up to 24 MiB at a time.",
  },

  bridge: {
    timeout: "2 minutes passed. Check the answer in the original tab.",
    notFresh: "This isn't a new chat page.",
    noEditor: "Couldn't find the input box. Check that you're signed in.",
    tooLong: (n) => `Keep the question to ${n} characters or fewer.`,
    existing: "Not sent: this chat already has messages.",
    draft: "Not sent: the original tab has a draft or an attachment.",
    checkEditor: "Check the input box.",
    afterAttach: "Couldn't find the input box after attaching.",
    editorChanged: "Stopped: the input box changed.",
    pageChanged: "Stopped: the page changed.",
    noSend: "No send button found. The question was left in the input box.",
    busy: "Already receiving an answer.",
    checkQuestion: "Check your question.",
    cannotAttach: "Files can't be attached on this page. Check the original tab.",
    changedWhileAttaching: "Not sent: the page changed while attaching.",
    attachUnconfirmed:
      "Not sent: the upload couldn't be confirmed. Check the file and upload limits in the original tab.",
  },
};

export const messages: Record<Lang, Messages> = { ko, en };

/** Text for a failed result: a saved code renders in the current language, older text as saved. */
export function errorText(t: Messages, i: number, r: { error?: string; code?: ErrorCode }) {
  return r.code ? t.errors[r.code].replace("{service}", t.services[i]) : r.error;
}
