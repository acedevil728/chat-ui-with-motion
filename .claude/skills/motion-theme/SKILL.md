---
name: motion-theme
description: Agent UI(agent-ui/web)에 모션 테마(진행 애니메이션 묶음)를 추가·수정할 때. 예: "우주 테마로 로켓 발사 로더 추가", "물류 테마 만들어줘".
---

# 모션 테마

테마 = 슬롯 컴포넌트 4개(`src/motion/themes/<id>/`). 폴더를 만들면 자동 등록되고 `/motion-lab` 에 나온다.
**다른 테마·types.ts·base.css 는 읽지 않는다** — 필요한 것은 아래와 뼈대 파일 주석에 다 있다.

## 1. 판정 (구현 전, 표로 먼저 보여 줌)

요청 모션마다 **가능 / 단순화하면 가능 / 안 됨** + 넣을 슬롯·대안. 안 되는 것은 "안 됩니다"라고 쓴다.
- 가능: SVG + CSS(또는 `animateMotion`) — 회전·펄스·경로 이동·타이핑·막대·칸 채우기·색 전환·파티클 20개 이하
- 단순화: 액체·연기·불꽃(정해진 모양의 크기·투명도), 사실적 질감(그라디언트), 캐릭터(기하 도형), 3D(2.5D), 큰 지도(노드 8개 이하)
- 안 됨: 3D·실사(WebGL), 영상·GIF·Lottie 제작, 분석 데이터(CPU 값 등) 시각화, 기존 캐릭터·로고, 비허용 라이선스(GSAP 등), 소리·게임, 초당 3회 넘는 번쩍임, 슬롯 밖 위치
- 경계가 애매하면 [reference.md](reference.md) 를 읽는다. 핵심 모션이 안 되면 대안을 받은 뒤 진행. 입력이 모자라면 한 번만 묻는다(분위기, 핵심 모션 1~3개).

## 2. 만들기

```powershell
cd agent-ui\web
npm run new-theme -- <id> "<메뉴 이름>" "<한 줄 설명>" <분류>
```

분류는 선택 패널의 1차 묶음: `semi` 반도체 · `ai` AI · `devops` DevOps(개발 도구·클라우드) · `life` 생활(기본).
규칙을 이미 지키는 뼈대 5개가 생긴다. 각 파일의 **"여기를 바꾼다"** 부분(그림·`@keyframes`·문구)만 고친다.

| 슬롯 파일 | 자리 · 크기 | props (이미 연결됨) |
|---|---|---|
| `Loader.vue` | 진행 카드 머리 · 34px | `state`: idle·running·done·error, `size` |
| `ProgressMap.vue` | 진행 카드 본문 · 140px | `progress` 0~1, `state`, `steps[{key, status, title, short, kind, agent}]`, `activeStep`, `size` |
| `Avatar.vue` | 채팅 프로필 · 32px | `running` |
| `Hero.vue` | 첫 화면 · 높이 112px, 폭 자유 | `size` |

- 단계 수는 Agent 마다 3~10개로 다르다 → 개수에 기대지 말 것. `agent` 는 문자열이 아니라 `{ id, name }` 객체 → 이름은 `agent?.name`, `title`·`kind` 는 없을 수 있다. 단계 `status`: pending·running·ok·warn·fail·skipped, `kind`: lookup·code·log·db·server·search·test·llm·delegate·report·generic
- 테마 밖은 import 하지 않는다: 자기 폴더 · `../../types` · `../../shared/*`(useReducedMotion) · `vue` 만 (빌드가 검사). 테마 전용 색은 폴더에 `tokens.css` 를 두고 `index.ts` 에서 import
- 색은 CSS 변수만: `--accent --accent-soft --accent-ink --surface --surface-2 --surface-3 --border --border-strong --text --text-2 --text-3 --ok --warn --fail --info` (고정색은 테마 고유 물체에만). 강조색을 바꾸려면 `index.ts` 의 `accent` 주석을 푼다 (light·dark 둘 다, 흰 배경 대비 4.5:1)
- 움직임은 `transform`·`opacity`·`stroke-dashoffset` 만, 동시에 40개 이하. 상태(done·error·ok·warn·fail)는 정지 화면에서도 색·모양으로 구분
- 화면 문구는 한국어. 다른 파일(ProgressCard, registry 등)은 고치지 않는다

## 3. 확인

```powershell
npm run check-theme -- <id> --types     # 규칙·타입 검사, ✗ 줄만 고친다
```

그다음 `npm run dev` → `http://localhost:5173/motion-lab` 의 새 테마 섹션 (브라우저 도구가 있으면 직접 스크린샷):
"예시 단계" 3·5·7 단계, 라이트·다크, 개발자 도구 Rendering 의 `prefers-reduced-motion: reduce`.

## 4. 보고

판정표 · 만든 파일 · 확인한 것 / 못 한 것 (예: 다크 모드 미확인).
