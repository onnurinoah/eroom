# 에듀센터 3D 공간

2층 보물찾기(예배당)와 3층 카페를 함께 걷는 3D 공간입니다. 이름만 적으면 들어오고, 여럿이 마이크를 켜고 말하고, 인도자가 공유한 화면을 의자에 앉아 크게 봅니다.

## 처음 여는 순서

1. **Cloudflare에 올리기:** Cloudflare 화면에서 Workers & Pages → Create application → GitHub → 이 저장소 → Save and Deploy. 이름은 `eroom` 그대로 둡니다.
2. **목소리와 화면 길 만들기:** Realtime → Serverless SFU 에서 앱을 하나 만들고 App ID 와 App Secret 을 적어 둡니다.
3. **비밀값 셋 넣기:** 올린 Worker 의 Settings → Variables and Secrets 에 아래 셋을 **Secret** 으로 넣고 Deploy.
   - `SFU_APP_ID`: 2번의 App ID
   - `SFU_APP_TOKEN`: 2번의 App Secret
   - `ADMIN_KEY`: 인도자만 아는 열쇠. 직접 정하고 8자 이상으로 합니다.

비밀값은 이 저장소에 적지 않습니다. 넣기 전에도 들어가기, 걷기, 채팅은 됩니다.

버셀이나 GitHub Pages 에는 화면만 올라가고 여럿을 이어 주는 서버는 돌지 않습니다. 그 주소에서는 혼자 둘러보기만 됩니다.

## 쓰는 법

- **모두:** 이름 적기 → 들어가기 → `마이크 꺼짐` 단추를 누르면 켜집니다. 같은 홀에 있는 사람끼리 들립니다. `얼굴 꺼짐` 을 누르면 얼굴도 켜집니다. 누른 사람만 보입니다.
- **인도자:** 문 앞에서 `인도자로 들어가기` 를 열고 열쇠를 적습니다. 화면 공유, 모두 마이크 끄기, 무대 화면 글, 홀마다 모임 링크 넣기가 생깁니다. 화면 공유는 컴퓨터에서 합니다.
- **보물찾기 의자:** 앉으면 공유된 화면이 크게 보입니다. 서 있을 때는 `공유된 화면 크게 보기` 를 누릅니다.

- **3층 카페:** 게임 자리(오목, 뒤집기, 짝 맞추기, 블록 쌓기), 간식부스, 나눔 카드, 중보기도함이 있습니다. 같은 테이블에 두 사람이 앉으면 함께 두고, 혼자면 컴퓨터와 둡니다.
- **중보기도함:** 누구나 이름 없이도 넣을 수 있고, 인도자 열쇠로 들어온 사람만 읽고 지웁니다. 글은 이 Worker 의 저장소에만 남습니다.
- **보물찾기:** 홀에 숨은 말씀 두루마리 일곱 개를 찾으면 보물함이 열립니다.
- **몸짓:** `몸짓` 단추나 숫자 1~6.

## 고치기

`src/` 는 3D, `web/` 은 문과 목소리와 화면, `worker/` 는 서버입니다. 고친 뒤 `npm install`, `npm run build` 하고 `public/` 까지 함께 올리면 Cloudflare 가 새로 엽니다.

- 홀 모양(`src/halls.js`)을 바꾸면 빛을 다시 구워야 합니다: `g++ -O3 -march=native -fopenmp tools/bake.cpp -o tools/bake`, `node tools/bake.mjs an 196`, `node tools/bake.mjs dm 196` (홀마다 10분쯤).
- 서버 시험: `.dev.vars.example` 을 `.dev.vars` 로 복사해 채우고 `npm run dev`, 다른 창에서 `npm test`.
- `test/fake-sfu.cjs` 는 Cloudflare 없이 목소리와 화면을 시험하는 가짜 서버입니다 (`@roamhq/wrtc` 필요, `.dev.vars` 에 `SFU_BASE`).
