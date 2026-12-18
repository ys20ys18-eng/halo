// 실행: node test/timer.test.js
const assert = require('node:assert');
const T = require('../timer.js');

let t = T.newTimer();
assert.strictEqual(T.remaining(t, 0), 1500, '처음은 25분');
t = T.toggle(t, 0);
assert.strictEqual(T.remaining(t, 60_000), 1440, '1분 지나면 24분');
t = T.toggle(t, 60_000);
assert.strictEqual(T.remaining(t, 999_999), 1440, '일시정지 중엔 안 줄어듦');
t = T.toggle(t, 100_000);
let r = T.step(t, 100_000 + 1440_000);
assert.ok(r.ding, '집중 끝 딩');
assert.strictEqual(r.t.phase, 'rest');
assert.strictEqual(T.remaining(r.t, 100_000 + 1440_000), 300, '휴식 5분 자동 시작');
r = T.step(r.t, 100_000 + 1740_000);
assert.ok(r.ding, '휴식 끝 딩');
assert.strictEqual(r.t.phase, 'focus');
assert.strictEqual(r.t.endAt, null, '다음 집중은 직접 시작');
assert.strictEqual(T.step(T.newTimer(), 1e12).ding, false, '멈춘 타이머는 안 울림');
assert.strictEqual(T.remaining(T.toggle(T.newTimer(), 0), 9e9), 0, '음수 없음');
console.log('timer tests: 11 passed');
