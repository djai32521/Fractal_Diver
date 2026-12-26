# 🟡 프랙탈 다이버 (Fractal Diver)

노란 잠수정을 몰고 살아 움직이는 3D 프랙탈의 틈으로 파고드는 비행 게임입니다. 안으로 들어갈수록 잠수정이 작아지고, 같은 모양 속에 또 다른 바다가 열립니다. API 키 없이 끝까지 할 수 있습니다.

**바로 플레이:** https://djai32521.github.io/Fractal_Diver/
**데모 모드(AI 항해사를 사전 준비된 예시로 체험):** https://djai32521.github.io/Fractal_Diver/?demo

![프랙탈 다이버 게임 화면](docs/game_ko.png)

## 주요 기능

| 기능 | 설명 |
|---|---|
| 🔍 들어갈수록 작아지기 | 틈 하나를 지날 때마다 5분의 1로 작아집니다. 버스만 하던 잠수정이 고양이, 귤, 모래알만 해지고, 오른쪽 크기 자가 지금 크기를 알려 줍니다 |
| 🫧 작아지기 버튼 | 누르고 있으면 그 자리에서 몸을 움츠려 좁은 틈을 지납니다. 대신 느려지고 산소를 더 씁니다 |
| 🌊 여덟 번의 잠수 | 숨 쉬는 틈, 해류, 불 꺼진 바다, 크기 자물쇠, 5초마다 뒤집히는 무게, 거울 바다. 잠수마다 조건이 하나씩 늘고 마지막에 결말이 있습니다 |
| 🧊 다섯 가지 프랙탈 | 만델벌브, 멩거 스펀지, 접는 상자, 별꽃 결정, 조약돌 산호. 그림 파일이 아니라 수식으로 매 순간 그립니다 |
| ⭐ 별과 도감 | 별 24개, 유실물 8개, 프랙탈과 크기 기록까지 도감 17칸. 벽에 바짝 스치면 점수와 산소를 얻습니다 |
| ♾️ 끝없는 잠수 | 돌아오지 않고 산소가 다할 때까지 안으로만 들어갑니다. 바다는 매번 새로 만들어집니다 |
| 🤖 AI 항해사 | 키가 있으면 Gemini가 잠수 사진을 보고 탐사 일지를 쓰고, 말로 적은 분위기를 새 프랙탈 바다로 바꿔 줍니다 |
| 📱 PC와 휴대폰 | 키보드, 마우스, 터치(화면 조이스틱과 버튼). 화질 자동 조절, 어지러움을 줄이는 설정이 있습니다 |

## 플레이 방법

1. **첫 잠수 시작**을 누르고 빛나는 틈으로 향합니다. 잠수정은 저절로 앞으로 갑니다.
2. 좁은 틈 앞에서 **작아지기**를 누르고 있습니다.
3. 새 바다가 열리면 빛줄기가 새어 나오는 다음 틈을 찾습니다.
4. 가장 안쪽의 빛나는 심장에 닿으면 왔던 길로 돌아 나옵니다. 나갈수록 커집니다.

| 조작 | 터치 · 마우스 | 키보드 |
|---|---|---|
| 방향 | 화면을 끌기(조이스틱) | 방향키 또는 WASD |
| 작아지기 | 버튼 누르고 있기 | Space |
| 빠르게 | 버튼 누르고 있기 | Shift |
| 사진 / 멈춤 | 위쪽 버튼 | C / Esc |

별 세 개: 심장의 빛을 가지고 돌아오기 / 빛 조각 60% 이상 / 세 번 넘게 부딪히지 않고 이어하기도 쓰지 않기.

## 어떻게 무한히 작아지나

껍질 안에 빈 공간이 있고, 그 가운데 5분의 1 크기의 다음 껍질이 떠 있습니다. 잠수정의 크기와 속도는 중심까지의 거리에 비례합니다. 한 층을 지나면 **좌표 전체를 5배로 다시 잡으므로** 화면은 끊기지 않고 숫자도 작아지지 않습니다. 그래서 끝없는 잠수에서도 정밀도가 무너지지 않습니다.

- 화면은 프래그먼트 셰이더의 거리 함수 레이마칭으로 그립니다. 외부 라이브러리는 쓰지 않습니다.
- 같은 거리 함수를 `sdf.js`에도 두어 충돌, 스침, 카메라가 벽에 묻히지 않게 하는 데 씁니다. 두 값이 맞는지 잠수마다 점 4,000개로 비교했습니다.
- 프레임 시간을 보고 해상도를 조절하고, 다른 탭으로 가면 멈춥니다.

### 프랙탈에 대해

- **만델벌브**는 2009년 대니얼 화이트와 폴 닐랜더가 구면 좌표를 써서 만든 3D 프랙탈입니다. ([Wikipedia](https://en.wikipedia.org/wiki/Mandelbulb)) 거리 추정으로 빠르게 그리는 방법은 [이니고 퀼레즈의 글](https://iquilezles.org/articles/mandelbulb/)을 참고했습니다.
- **멩거 스펀지**는 카를 멩거가 1926년에 설명한 도형입니다. ([Wikipedia](https://en.wikipedia.org/wiki/Menger_sponge))
- **접는 상자**는 톰 로가 2010년에 찾은 만델박스를 바탕으로 했습니다. ([Wikipedia](https://en.wikipedia.org/wiki/Mandelbox))
- 별꽃 결정과 조약돌 산호는 접기, 돌리기, 키우기를 되풀이해 만든 이 게임의 모양이며 이름도 지어낸 것입니다.
- 원래 프랙탈에는 이런 틈과 빈방이 없습니다. 놀이를 위해 파낸 것이고, 거리 값은 근사입니다. 크기 비유도 처음 길이를 12m로 놓은 어림값입니다.

## Gemini API 키 (선택)

[Google AI Studio](https://aistudio.google.com/apikey)에서 키를 만들어 앱의 **API 키** 창에 붙여 넣습니다. 키는 이 브라우저의 localStorage에만 저장되고 Google Gemini API로만 전송됩니다. 기본 모델은 `gemini-4-neon`이며 창에서 바꿀 수 있습니다. 탐사 일지를 부탁하면 고른 잠수 사진이 함께 전송됩니다.

## 로컬 실행

```bash
git clone https://github.com/djai32521/Fractal_Diver.git
cd Fractal_Diver
npx serve .        # 또는 python -m http.server 8080
```

## 파일 구조

```
index.html   화면 구조와 메타 정보
sdf.js       프랙탈 거리 함수(자바스크립트판), 충돌에 사용
shader.js    같은 거리 함수의 GLSL판, WebGL2 렌더러, 잠수정 그리기
game.js      세계 만들기, 비행, 충돌, 산소, 시점, 자동 조종
view.js      색, 빛줄기, 빛 조각, 떠다니는 알갱이
data.js      잠수 여덟 번, 색, 유실물, 크기 비유, 예시 답변
sound.js     WebAudio 합성(작아질수록 음이 높아짐)
app.js       화면 흐름, 조작, 화질 조절, 정산, 도감, AI 항해사
core.js      공통: 언어, Gemini REST 호출, 키 대화상자, 음량
i18n.js      한국어/영어 문구
img/         첫 화면과 도감에 쓰는 정지 그림(게임 렌더러로 만듦)
```

## 라이선스

MIT. 외부 라이브러리는 없고, 제목 글꼴 Bagel Fat One(SIL OFL)만 Google Fonts에서 불러옵니다.

---

**Fractal Diver** is a flying game about getting smaller. Steer a yellow submarine through a gap in a living 3D fractal and you shrink to one fifth, with a new sea of the same shape opening inside. Eight dives add one condition each (breathing gaps, currents, darkness, size locks, flipping weight, mirrored gaps), followed by an ending and an endless dive. Everything is ray-marched from distance functions in WebGL2 with no libraries, and the same functions run in JavaScript for collisions. Works without an API key; with one, Gemini writes a log from your dive photo and turns a described mood into a new sea. Korean and English.
