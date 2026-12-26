/* data.js — 잠수 여덟 번, 색, 유실물, 크기 비유, 준비된 예시 답변 */
export const LEN = 12; // 잠수정의 처음 길이(m)
/** 크기 비유: [이 길이(m) 이상, 한국어, English]. 어림한 값이다 */
export const SIZES = [[8, "버스", "a bus"], [3, "자동차", "a car"], [1.2, "자전거", "a bicycle"], [0.55, "큰 개", "a big dog"], [0.2, "고양이", "a cat"], [0.045, "귤", "a tangerine"], [0.012, "포도알", "a grape"], [0.0028, "쌀알", "a grain of rice"], [0.0004, "모래알", "a grain of sand"], [0.00009, "먼지 한 톨", "a speck of dust"], [0.000018, "꽃가루", "a pollen grain"], [0.000004, "적혈구", "a red blood cell"], [0.0000006, "세균", "a bacterium"], [0.00000003, "바이러스", "a virus"], [0.000000002, "단백질 한 알", "a protein"], [0.0000000002, "물 분자", "a water molecule"], [0, "원자보다 작음", "smaller than an atom"]];
export const TYPE_NAME = { bulb: ["만델벌브", "Mandelbulb"], menger: ["멩거 스펀지", "Menger sponge"], box: ["접는 상자", "Folding box"], star: ["별꽃 결정", "Star crystal"], pebble: ["조약돌 산호", "Pebble coral"] };
export const TYPE_NOTE = {
  bulb: ["점을 구면 좌표로 돌리고 거듭제곱하기를 되풀이해 생기는 모양. 울퉁불퉁한 겉면에 작은 봉오리가 끝없이 나 있어요.", "Made by repeatedly rotating and raising a point in spherical coordinates. Small buds cover every bump."],
  menger: ["정육면체를 27칸으로 나눠 가운데 칸들을 빼고, 남은 칸에도 똑같이 되풀이한 모양이에요.", "Split a cube into 27, remove the middles, then do the same to every piece that is left."],
  box: ["공간을 상자처럼 접고 공처럼 뒤집기를 되풀이하면 나타나는 모양이에요.", "What appears when space is folded like a box and turned inside out like a ball, again and again."],
  star: ["거울처럼 접고 조금 돌린 다음 두 배로 키우기를 되풀이한 모양이에요. 돌리는 각도가 바뀌면 꽃잎이 움직여요.", "Mirror, turn a little, double in size, repeat. Change the angle and the petals move."],
  pebble: ["별꽃 결정과 같은 방법인데 접은 뒤 밀어내는 방향만 달라요. 그 차이 하나로 둥근 조약돌 더미가 됩니다.", "The same recipe as the star crystal, pushed in a slightly different direction. That one change makes round pebbles."],
};
/** 색: 위 물빛, 아래 물빛, 겉면, 속면, 무늬, 빛 */
export const PAL = [
  ["#a9e4dc", "#2f8f9d", "#f0694a", "#ffd9ac", "#8c2f4b", "#fff3c4"],
  ["#ffd2bd", "#c4697a", "#127c80", "#8fe3c4", "#0d3f57", "#fff6d8"],
  ["#f2dfa8", "#b7843f", "#1f5d8c", "#f4ead0", "#c2502e", "#e6fbff"],
  ["#0d1b2c", "#04070f", "#5f8fa3", "#d9e8c8", "#2c4a7c", "#e9ff9e"],
  ["#c5def7", "#5a86c2", "#e2512f", "#fff1dc", "#7a1f3a", "#fffbe0"],
  ["#d8cdf3", "#6d5aa8", "#f2b632", "#fff0c0", "#b23a6b", "#ffffff"],
  ["#bfeccb", "#2d8a72", "#f6f0df", "#e79a3c", "#1d5f63", "#fff7c9"],
  ["#ffcfc2", "#a8324a", "#ffb03a", "#ffe9c9", "#5b1840", "#fffbe6"],
];
/* 껍질: t 모양, at 목 너비, aw 입구 너비, turn 앞 틈에서 얼마나 돌아가 있나(라디안), el 위아래 각도, tw 꼬임, c 조건 */
export const DIVES = [
  { id: "first", rel: 1, sh: [{ t: "bulb", at: 0.12, turn: 0, el: 0.05 }, { t: "bulb", at: 0.1, turn: 1.1, el: 0.25 }] },
  { id: "breath", rel: 1, sh: [{ t: "bulb", at: 0.13, turn: 0.7, el: 0.1, c: "br" }, { t: "pebble", at: 0.13, turn: -1.3, el: -0.3, c: "br" }, { t: "bulb", at: 0.13, turn: 1.6, el: 0.35, c: "br" }] },
  { id: "current", rel: 0, sh: [{ t: "menger", at: 0.12, turn: 0.8, el: 0.12, c: "cur" }, { t: "menger", at: 0.1, turn: -1.8, el: 0.3, c: "cur" }, { t: "box", at: 0.1, turn: 1.9, el: -0.25, c: "cur" }] },
  { id: "dark", rel: 1, sh: [{ t: "star", at: 0.13, turn: 0.6, el: -0.1, c: "dark" }, { t: "bulb", at: 0.12, turn: 1.7, el: 0.3, c: "dark" }, { t: "star", at: 0.1, turn: -2, el: -0.2, c: "dark" }] },
  { id: "lock", rel: 0, sh: [{ t: "box", at: 0.11, turn: 0.5, el: 0.05, c: "lock", lk: ["S"] }, { t: "box", at: 0.12, turn: -1.4, el: 0.28, c: "lock", lk: ["B"] }, { t: "star", at: 0.12, turn: 1.6, el: -0.3, c: "lock", lk: ["S", "B"] }] },
  { id: "gravity", rel: 1, sh: [{ t: "star", at: 0.12, turn: -0.7, el: 0.1, c: "grav" }, { t: "menger", at: 0.12, turn: 1.8, el: -0.3, c: "grav" }, { t: "bulb", at: 0.11, turn: -1.7, el: 0.3, c: "grav" }, { t: "star", at: 0.1, turn: 1.5, el: 0.1, c: "grav" }] },
  { id: "mirror", rel: 0, sh: [{ t: "pebble", at: 0.12, turn: 0.75, el: 0.42, c: "mir" }, { t: "bulb", at: 0.12, turn: 2, el: -0.45, c: "mir" }, { t: "pebble", at: 0.12, turn: -1.9, el: 0.45, c: "mir" }] },
  { id: "heart", rel: 2, sh: [{ t: "bulb", at: 0.12, turn: 0.6, el: 0.1, c: "br" }, { t: "menger", at: 0.11, turn: -1.6, el: 0.3, c: "cur" }, { t: "star", at: 0.12, turn: 1.8, el: -0.2, c: "dark" }, { t: "box", at: 0.12, turn: -1.5, el: 0.25, c: "lock", lk: ["B", "S"] }, { t: "pebble", at: 0.12, turn: 1.7, el: 0.4, c: "mir" }] },
];
/** 유실물: 잠수마다 하나. [그림 번호, 한국어 이름, 설명, English, note] */
export const RELICS = [
  ["button", "외투 단추", "누군가 창밖을 내다보다 떨어뜨렸다. 실이 아직 달려 있다.", "Coat button", "Someone dropped it while looking out of a window. The thread is still on."],
  ["key", "태엽 열쇠", "벽이 숨 쉬는 박자에 맞춰 혼자 조금씩 돈다.", "Wind-up key", "It turns a little by itself, in time with the breathing walls."],
  ["bottle", "편지 든 병", "편지에는 \u2018해류를 믿으세요\u2019라고만 적혀 있다.", "Message in a bottle", "The letter only says: trust the current."],
  ["lamp", "꺼진 손전등", "건전지를 넣는 자리에 조개껍데기가 들어 있다.", "Dead flashlight", "There are seashells where the batteries should be."],
  ["ring", "크기가 변하는 반지", "작아졌을 때 주웠는데 커져도 손가락에 맞는다.", "Ring that always fits", "Picked up while small. It still fits after growing."],
  ["cup", "거꾸로 든 찻잔", "뒤집혀 있는데 차가 쏟아지지 않는다.", "Upside-down teacup", "It is upside down and the tea stays in."],
  ["glove", "왼손 장갑", "거울 속에서는 오른손 장갑이다.", "Left-hand glove", "In the mirror it is a right-hand glove."],
  ["photo", "낡은 사진", "노란 잠수정 창문 안에서 누가 손을 흔들고 있다. 날짜는 내일이다.", "Old photograph", "Someone waves from the window of a yellow submarine. It is dated tomorrow."],
];
/** AI 항해사와 새 바다 만들기의 준비된 예시(실제 Gemini 답변이 아님) */
export const SAMPLE_LOG = { ko: { name: "잠든 산호 성당", log: "틈을 지나자 천장이 보이지 않는 방이 열렸다. 벽마다 봉오리가 돋아 있고, 봉오리마다 또 작은 봉오리가 나 있다. 엔진을 끄고 잠깐 귀를 기울였다.", mood: "조용하고 따뜻함" }, en: { name: "Sleeping Coral Cathedral", log: "Past the gap a room opened with no ceiling in sight. Buds cover the walls, and every bud has smaller buds. I cut the engine and listened for a while.", mood: "quiet and warm" } };
export const SAMPLE_SEA = { ko: { wish: "해 질 녘 감귤밭 같은 바다", name: "감귤 노을 바다" }, en: { wish: "a sea like a tangerine orchard at sunset", name: "Tangerine Dusk Sea" }, v: { shape: "star", second: "bulb", waterTop: "#ffd9a0", waterBottom: "#c8553d", surface: "#2f7d5b", inner: "#ffcf5c", pattern: "#8a2c4f", light: "#fff4cf", layers: 3, gapWidth: 0.12, twist: 0.4, spin: 0.35, condition: "current" } };
