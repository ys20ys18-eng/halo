// 집중 타이머 상태(화면과 분리해 테스트 가능). 남은 시간은 '끝나는 시각' 기준이라 폰이 잠깐 멈춰도 어긋나지 않음.
const FOCUS_SEC = 25 * 60, REST_SEC = 5 * 60;

function newTimer() {
  return { phase: 'focus', endAt: null, leftSec: FOCUS_SEC };
}

function remaining(t, now) {
  return t.endAt === null ? t.leftSec : Math.max(0, Math.ceil((t.endAt - now) / 1000));
}

function toggle(t, now) {
  if (t.endAt === null) return { ...t, endAt: now + t.leftSec * 1000 };
  return { ...t, endAt: null, leftSec: remaining(t, now) };
}

function reset() {
  return newTimer();
}

// 시간이 다 되면: 집중 → 휴식 자동 시작, 휴식 → 집중으로 돌아가 멈춤. 바뀌었으면 ding=true.
function step(t, now) {
  if (t.endAt === null || remaining(t, now) > 0) return { t, ding: false };
  if (t.phase === 'focus') return { t: { phase: 'rest', endAt: t.endAt + REST_SEC * 1000, leftSec: REST_SEC }, ding: true };
  return { t: newTimer(), ding: true };
}

function total(t) {
  return t.phase === 'focus' ? FOCUS_SEC : REST_SEC;
}

const HaloTimer = { FOCUS_SEC, REST_SEC, newTimer, remaining, toggle, reset, step, total };
if (typeof module !== 'undefined') module.exports = HaloTimer;
