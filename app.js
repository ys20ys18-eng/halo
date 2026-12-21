// Halo: 시계(아날로그/디지털) + 멜론·유튜브 바로가기 + 집중 타이머. 서버 없이 브라우저에서만 동작.
const $ = id => document.getElementById(id);
const W = ['일', '월', '화', '수', '목', '금', '토'];
const p2 = n => String(n).padStart(2, '0');
const store = {
  get: (k, d) => { try { return localStorage.getItem('halo.' + k) || d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem('halo.' + k, v); } catch { /* 저장 못 해도 화면은 동작 */ } },
};
const isTouch = matchMedia('(pointer: coarse)').matches;
const isAndroid = /Android/i.test(navigator.userAgent);
const state = { face: store.get('face', 'analog'), focus: false, timer: HaloTimer.newTimer() };

// ---- 시계 ----
function drawTicks() {
  for (let i = 0; i < 60; i++) {
    const a = i * 6 * Math.PI / 180, big = i % 5 === 0, r1 = big ? 82 : 88;
    $('ticks').insertAdjacentHTML('beforeend',
      `<line x1="${100 + r1 * Math.sin(a)}" y1="${100 - r1 * Math.cos(a)}" x2="${100 + 91 * Math.sin(a)}" y2="${100 - 91 * Math.cos(a)}" class="${big ? 'tk' : 'tk2'}" stroke-width="${big ? 2 : 1}" stroke-linecap="round"/>`);
  }
}

function drawClock(d) {
  const h = d.getHours(), m = d.getMinutes(), s = d.getSeconds();
  const ds = `${d.getMonth() + 1}월 ${d.getDate()}일 ${W[d.getDay()]}요일`;
  $('h').setAttribute('transform', `rotate(${(h % 12) * 30 + m / 2} 100 100)`);
  $('m').setAttribute('transform', `rotate(${m * 6 + s / 10} 100 100)`);
  $('s').setAttribute('transform', `rotate(${s * 6} 100 100)`);
  $('hm').innerHTML = `<span>${p2(h)}</span><i>:</i><span>${p2(m)}</span>`;
  $('adate').textContent = ds;
  $('ddate').textContent = ds;
  $('sb').style.width = `${(s + 1) / 60 * 100}%`;
  $('sn').textContent = `${p2(s)}초`;
  $('dr').style.strokeDashoffset = 439.82 * (1 - (s + 1) / 60); // 블루 테마의 초 고리
}

function showView() {
  const v = state.focus ? 'focus' : state.face;
  for (const id of ['analog', 'digital', 'focus']) $(id).classList.toggle('show', id === v);
  $('lbl').textContent = v.toUpperCase();
  press('bA', 'bD', state.face === 'analog');
}

function press(on, off, yes) {
  $(on).setAttribute('aria-pressed', yes);
  $(off).setAttribute('aria-pressed', !yes);
}

function setFace(face) {
  state.face = face;
  state.focus = false;
  store.set('face', face);
  showView();
  fitDigits();
}

// ---- 테마 ----
const BAR_COLOR = { // 폰 위쪽 상태 표시줄 색
  mint: '#bfe7d9', peach: '#fcd9c5', sky: '#d3e9f8', purple: '#4a4fa3', yellow: '#f7f7f7', teal: '#f2fbfa', pink: '#fff7f8',
  beige: '#ede8dc', violet: '#f7f2f9', green: '#16301e', blue: '#0a0b0d', red: '#141414', orange: '#101010', black: '#000000',
};
const GLASS = ['mint', 'peach', 'sky', 'purple']; // 나머지 10종은 유리 효과 없는 단색 카드
function setTheme(t) {
  document.body.dataset.t = t;
  document.body.classList.toggle('flat', !GLASS.includes(t));
  document.querySelector('meta[name=theme-color]').content = BAR_COLOR[t] || BAR_COLOR.mint;
  store.set('theme', t);
  document.querySelectorAll('.dots button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t));
}

// ---- 멜론·유튜브: 안드로이드는 앱을 먼저 열고, 앱이 없으면 웹으로 ----
function setLinks() {
  if (!isAndroid) return;
  const fb = u => 'S.browser_fallback_url=' + encodeURIComponent(u);
  $('melon').href = 'intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=com.iloen.melon;' + fb('https://m.app.melon.com/') + ';end';
  $('youtube').href = 'intent://www.youtube.com/#Intent;scheme=https;package=com.google.android.youtube;' + fb('https://m.youtube.com/') + ';end';
  for (const id of ['melon', 'youtube']) $(id).removeAttribute('target');
}

// ---- 화면 꺼짐 방지: 다른 앱에 갔다 오면 풀리므로 돌아올 때 다시 요청 ----
let wakeLock = null;
async function keepAwake() {
  if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  if (wakeLock && !wakeLock.released) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    $('lock').classList.add('on');
    wakeLock.addEventListener('release', () => $('lock').classList.remove('on'));
  } catch (e) {
    console.warn('화면 꺼짐 방지 실패:', e.name, e.message);
  }
}

// ---- 평소엔 시간만: 움직이거나 누르면 3초 보임 ----
let idleTimer;
function wake() {
  document.body.classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => document.body.classList.add('idle'), 3000);
}

// ---- 화면 가득: PC는 Enter, 폰은 가운데 두 번 톡톡 ----
// 화면 가득일 때 디지털 숫자를 지금 화면 크기에 꼭 맞게 키움(폰 종류·방향마다 크기가 달라 직접 잼)
function fitDigits() {
  const el = $('hm');
  el.style.fontSize = '';
  if (!document.body.classList.contains('full')) return;
  el.style.fontSize = '100px';
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  const scale = Math.min(innerWidth * 0.94 / r.width, innerHeight * 0.94 / r.height);
  el.style.fontSize = `${Math.floor(100 * scale)}px`;
}

function toggleFull() {
  const on = !document.body.classList.contains('full');
  document.body.classList.toggle('full', on);
  fitDigits();
  // 폰 전체 화면은 첫 터치 때 따로 켬(bind 참고), 여기서는 화면 안에서만 가득 채움
  if (isTouch) return;
  if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  else if (!on && document.fullscreenElement) document.exitFullscreen();
}

// 카드 가운데에서 위로 쓸어 올리면 다음 테마(맨 아래 가장자리는 안드로이드 홈 동작이라 카드 안에서만)
const THEMES = [...document.querySelectorAll('.dots button')].map(b => b.dataset.t);
let down = null; // 손가락 시작점과 마지막 위치
function swipedUp() {
  if (!down) return false;
  const dx = down.lx - down.x, dy = down.ly - down.y;
  down = null;
  return dy < -40 && Math.abs(dx) < Math.abs(dy);
}

function nextTheme() {
  const i = THEMES.indexOf(document.body.dataset.t);
  setTheme(THEMES[(i + 1) % THEMES.length]);
}

let lastTap = 0;
function onCardTap(e) {
  if (e.target.closest('button')) return;
  if (swipedUp()) return nextTheme();
  const now = Date.now();
  if (now - lastTap < 350) { toggleFull(); lastTap = 0; } else lastTap = now;
}

// ---- 세로·가로: 폰은 돌린 방향을 따르고 버튼은 고정을 시도, PC는 창 크기를 바꿈 ----
const landMQ = matchMedia('(orientation: landscape)');
function applyOrient() {
  const land = isTouch ? landMQ.matches : store.get('orient', 'portrait') === 'landscape';
  document.body.classList.toggle('land', land);
  press('bL', 'bP', land);
}

async function setOrient(o) {
  if (!isTouch) {
    store.set('orient', o);
    o === 'landscape' ? window.resizeTo(800, 440) : window.resizeTo(410, 820);
    return applyOrient();
  }
  // 폰: 방향 고정은 전체 화면에서만 되고 그마저 실패해(12-18 시험) 폰을 돌린 방향을 따름
  try { await screen.orientation.lock(o); } catch (e) { console.warn('방향 고정 안 됨, 폰 방향을 따름:', e.name); }
  applyOrient();
}

// ---- 집중 타이머 ----
let audio;
function ding() {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = 880;
  g.gain.setValueAtTime(0.4, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 1.2);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + 1.2);
}

function drawTimer(now) {
  const t = state.timer, left = HaloTimer.remaining(t, now), rest = t.phase === 'rest';
  $('ft').textContent = `${p2(Math.floor(left / 60))}:${p2(left % 60)}`;
  $('fs').textContent = rest ? '휴식' : '집중';
  $('fr').setAttribute('stroke-dasharray', `${left / HaloTimer.total(t) * 553} 553`);
  $('fr').style.stroke = rest ? '#7fb7e6' : '';
  $('fGo').textContent = t.endAt === null ? '시작' : '일시정지';
  $('fIco').classList.toggle('run', t.endAt !== null);
}

function onTimerGo() {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  state.timer = HaloTimer.toggle(state.timer, Date.now());
  drawTimer(Date.now());
}

// ---- 1초마다 ----
function tick() {
  const now = Date.now();
  drawClock(new Date(now));
  const r = HaloTimer.step(state.timer, now);
  state.timer = r.t;
  if (r.ding) ding();
  drawTimer(now);
}

// ---- 연결 ----
function bind() {
  $('bA').addEventListener('click', () => setFace('analog'));
  $('bD').addEventListener('click', () => setFace('digital'));
  $('bP').addEventListener('click', () => setOrient('portrait'));
  $('bL').addEventListener('click', () => setOrient('landscape'));
  document.querySelectorAll('.dots button').forEach(b => b.addEventListener('click', () => setTheme(b.dataset.t)));
  $('fIco').addEventListener('click', () => { state.focus = !state.focus; showView(); });
  $('fGo').addEventListener('click', onTimerGo);
  $('fRe').addEventListener('click', () => { state.timer = HaloTimer.reset(); drawTimer(Date.now()); });
  $('card').addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY }; });
  $('card').addEventListener('pointermove', e => { if (down) { down.lx = e.clientX; down.ly = e.clientY; } });
  $('card').addEventListener('pointercancel', () => { if (swipedUp()) nextTheme(); }); // 브라우저가 손가락을 가로챈 경우
  $('card').addEventListener('pointerup', onCardTap);
  ['pointermove', 'pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, wake));
  document.addEventListener('pointerdown', keepAwake);
  // 폰: 웹 앱은 아래 줄을 못 없애서, 화면을 처음 누를 때 전체 화면으로(12-18 사용자 선택, 안드로이드 안내글은 감수)
  if (isTouch) document.addEventListener('pointerdown', () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); toggleFull(); } }); // 버튼은 Space로 누름
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('full'); });
  document.addEventListener('visibilitychange', keepAwake);
  landMQ.addEventListener('change', applyOrient);
  addEventListener('resize', fitDigits);
}

drawTicks();
setTheme(BAR_COLOR[store.get('theme')] ? store.get('theme') : 'mint');
setLinks();
applyOrient();
showView();
bind();
wake();
keepAwake();
tick();
setInterval(tick, 1000);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
