<!--
  기본 템플릿 (refactor / perf / chore / build / ci / 기타).
  기능·버그 수정·문서 PR은 전용 템플릿을 쓰세요:
    ?template=feature.md  |  ?template=bugfix.md  |  ?template=docs.md
  제목은 Conventional Commits 형식으로: 예) refactor(api): 서비스별 요청 헤더 정리
-->

## 요약

<!-- 무엇을, 왜 바꿨는지 한두 문장 -->

## 변경 내용

- 

## 확인 방법

```bash
bun run check
bun run typecheck
bun run build
bun run test
```

## 체크리스트

- [ ] PR 제목이 Conventional Commits 형식이에요 (Release Please가 버전과 CHANGELOG에 사용해요)
- [ ] 한 가지 변경에 집중했어요
- [ ] 필요한 테스트를 추가하거나 고쳤어요
- [ ] `bun run check`, `bun run typecheck`, `bun run test`가 로컬에서 통과해요
- [ ] 동작·권한·데이터 처리가 바뀌면 README / PRIVACY.md를 함께 고쳤어요
- [ ] `public/manifest.json` 권한을 늘리지 않았어요 (늘렸다면 이유를 적었어요)
- [ ] 비밀값, 쿠키, 토큰, 개인 대화 내용을 커밋하지 않았어요
- [ ] `.agents/` 변경은 의도한 것이에요

## 관련 이슈

<!-- 예: Closes #123 -->
