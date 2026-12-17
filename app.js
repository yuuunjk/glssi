/* 바른글씨 v1.0.0 — A4 한 장 쓰기 학습지 생성기 (묶음 = 예시 1줄 + 연습 1줄) */
(function () {
  'use strict';
  var D = window.BG_DATA;
  var MM = 2.1;            // 1cqw = 시트 폭의 1% = 2.1mm (A4 210mm)
  var BW = 0.15;           // 칸 선 굵기(cqw) ≈ 0.32mm
  var VERSION = D.v || '1.0.0';

  /* 각 묶음 = 예시 1줄 + 연습 빈 1줄 (2줄). 한 장에 들어가는 묶음 수는
     A4 297mm 안쪽 높이(≈245.6mm)에 2줄 묶음을 넘침 없이 채운 값 — 위아래 여백 ≈ 묶음 간격 30%
     한 장은 하루 3개씩 영역(블록)으로 나뉘고, 영역마다 날짜 쓰는 칸이 있다. */
  var PER = 3;                       // 영역마다 3개 (= 하루 분량)
  var S3N = { 12: 9, 9: 12 };        // 3단계 한 장 문장 수 (줄 간격별)
  var STEPS = {
    s1: { cell: 15, cols: 12, rows: 2, bands: 6, guide: true,
          eyebrow: 'STEP 1 · 15mm 칸', title: '큰 글씨로 또박또박',
          lead: '십자 보조선을 보며 낱말을 하루 3개씩, 아래 한 줄에 스스로 써 보세요.',
          foot: 'STEP 1 · 15mm 칸' },
    s2: { cell: 13, cols: 14, rows: 2, bands: 6, guide: false,
          eyebrow: 'STEP 2 · 13mm 칸', title: '중간 글씨로 균형 있게',
          lead: '보조선 없이 칸의 가운데를 생각하며, 하루 3개씩 균형 있게 써 보세요.',
          foot: 'STEP 2 · 13mm 칸' },
    s3: { guide: true,
          eyebrow: 'STEP 3 · 실전 줄노트', title: '실전 글씨로 자연스럽게',
          lead: '', foot: 'STEP 3 · 줄노트 12mm' }
  };
  var MV = { s1: { x: -0.0102, y: -0.0051 }, s2: { x: 0.0130, y: 0.0366 } };

  /* ─────────── 상태 · 저장 ─────────── */
  var LS = 'bg.v1';
  /* 2026-12-18 — '보던 단계'만 sessionStorage 에 둔다(사용자: "모든 앱은 종료했다가 새로 열면 가장 기본적인
     홈화면을 열도록 해"). 같은 창에서 새로고침하면 보던 단계 그대로, 앱을 끝까지 닫았다 새로 열면 1단계부터.
     뽑아 둔 낱말·문장(picks·deck)과 보조선·줄 간격은 그대로 localStorage 다. */
  var STEP_KEY = 'bg.step.v1';
  var state = {
    step: 's1',
    topic: { s1: '전체', s2: '전체', s3: '전체' },
    guide: '보통',          // 1단계 보조선 진하기
    line: 12,               // 3단계 줄 간격(mm)
    lguide: true,           // 3단계 줄노트 가운데 파선 보조선 켜기/끄기
    picks: { s1: [], s2: [], s3: [] },
    deck: {}                // step|주제 → 남은 뽑기 순서(인덱스)
  };
  function load() {
    try {
      var raw = localStorage.getItem(LS);
      if (!raw) return;
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return;
      try {
        var savedStep = sessionStorage.getItem(STEP_KEY);
        if (savedStep === 's1' || savedStep === 's2' || savedStep === 's3') state.step = savedStep;
      } catch (e) {}
      if (o.topic) state.topic = Object.assign(state.topic, o.topic);
      if (o.guide === '보통' || o.guide === '진하게' || o.guide === '연하게') state.guide = o.guide;
      if (o.line === 12 || o.line === 9) state.line = o.line;
      if (o.lguide === true || o.lguide === false) state.lguide = o.lguide;
      if (o.picks) state.picks = Object.assign(state.picks, o.picks);
      if (o.deck && typeof o.deck === 'object') state.deck = o.deck;
    } catch (e) { /* 저장값이 깨졌으면 기본값으로 */ }
  }
  function save() {
    try {
      localStorage.setItem(LS, JSON.stringify({
        v: VERSION, topic: state.topic, guide: state.guide,
        line: state.line, lguide: state.lguide, picks: state.picks, deck: state.deck
      }));
      try { sessionStorage.setItem(STEP_KEY, state.step); } catch (e) {}
    } catch (e) { /* 사생활 보호 모드 등 저장 불가 → 무시 */ }
  }

  /* ─────────── 낱말·문장 뽑기 ─────────── */
  var isS3 = function (step) { return step === 's3'; };
  function arrFor(step) { return isS3(step) ? D.sent : D.words; }
  function needCount(step) {
    if (isS3(step)) return S3N[12] > S3N[9] ? S3N[12] : S3N[9];   // 12문장까지 미리 뽑아 두고 12mm에서는 9개만 사용
    return STEPS[step].bands;
  }
  function poolIdx(step) {
    var arr = arrFor(step), t = state.topic[step] || '전체', out = [];
    for (var i = 0; i < arr.length; i++) if (t === '전체' || arr[i].t === t) out.push(i);
    return out;
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function deckKey(step) { return (isS3(step) ? 's' : 'w') + '|' + (state.topic[step] || '전체'); }
  function take(step, n) {
    var pool = poolIdx(step), key = deckKey(step);
    var rest = Array.isArray(state.deck[key]) ? state.deck[key] : [];
    rest = rest.filter(function (i) { return pool.indexOf(i) >= 0; });
    var out = [];
    while (out.length < n) {
      if (!rest.length || pool.length <= out.length) {
        rest = shuffle(pool.slice());
        if (!rest.length) break;
      }
      var v = rest.shift();
      if (out.indexOf(v) < 0) out.push(v);
      if (out.length >= pool.length) break;
    }
    state.deck[key] = rest;
    return out;
  }
  function drawFor(step) {
    state.picks[step] = take(step, needCount(step));
  }
  function ensurePicks(step) {
    var p = state.picks[step] || [], arr = arrFor(step), n = needCount(step);
    var ok = p.length >= n && p.every(function (i) { return typeof i === 'number' && i >= 0 && i < arr.length; });
    if (!ok) { state.picks[step] = []; drawFor(step); }
  }

  /* ─────────── 글자 잉크표 ─────────── */
  var INK_U = D.upem || 2048, INK = D.ink || {};
  var _ctx = document.createElement('canvas').getContext('2d');
  var _inkCache = new Map();
  var ASC = 0.7998, DESC = 0.2002;      // OS/2 typo metrics (1638/410, upem 2048)
  var CAL_X = 0.0085, CAL_Y = -0.0274;  // 브라우저가 실제로 잡는 기준선 보정(화면 실측)
  function inkOf(ch) {
    if (_inkCache.has(ch)) return _inkCache.get(ch);
    var t = INK[ch], o;
    if (t) {
      o = { adv: t[0] / INK_U, ia: t[1] / INK_U, id: t[2] / INK_U, il: t[3] / INK_U, ir: t[4] / INK_U,
            a: ASC, d: DESC, valid: true };
    } else {
      var E = 400;
      _ctx.font = '400 ' + E + 'px "GangwonModu"';
      var m = _ctx.measureText(ch);
      o = { adv: m.width / E, a: (m.fontBoundingBoxAscent || 0) / E, d: (m.fontBoundingBoxDescent || 0) / E,
            ia: (m.actualBoundingBoxAscent || 0) / E, id: (m.actualBoundingBoxDescent || 0) / E,
            il: (m.actualBoundingBoxLeft || 0) / E, ir: (m.actualBoundingBoxRight || 0) / E };
      o.valid = o.adv > .2 && (o.ia + o.id) > .2;
    }
    _inkCache.set(ch, o);
    return o;
  }
  function shiftEm(ch) {
    var o = inkOf(ch);
    if (!o.valid) return { x: 0, y: 0 };
    return {
      x: (o.adv - o.ir + o.il) / 2 + CAL_X,
      y: (o.d - o.a) / 2 - (o.id - o.ia) / 2 + CAL_Y
    };
  }
  function inkStats(chars) {
    var iaSum = 0, idSum = 0, n = 0, idMax = 0, iaMax = 0;
    for (var i = 0; i < chars.length; i++) {
      var o = inkOf(chars[i]);
      if (!o.valid) continue;
      iaSum += o.ia; idSum += o.id; n++;
      if (o.id > idMax) idMax = o.id;
      if (o.ia > iaMax) iaMax = o.ia;
    }
    if (!n) return { iaAvg: .78, idAvg: .06, iaMax: .78, idMax: .06 };
    return { iaAvg: iaSum / n, idAvg: idSum / n, iaMax: iaMax, idMax: idMax };
  }
  function widthEm(s) {
    var w = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s[i], o = inkOf(c);
      w += o.valid ? o.adv : (c === ' ' ? .24 : .92);
    }
    return w;
  }

  /* ─────────── 시트 그리기 ─────────── */
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  var sheet = $('[data-sheet]');

  function headerHtml(st) {
    return '<div class="shead"><div>'
      + '<div class="eyebrow">' + esc(st.eyebrow) + '</div>'
      + '<h1 class="stitle">' + esc(st.title) + '</h1>'
      + '<div class="slead">' + esc(st.lead) + '</div>'
      + '</div><div class="shr">'
      + '<div class="ff"><span class="fl">이름</span><i class="fl-line w1"></i></div>'
      + '</div></div><div class="srule"></div>';
  }
  /* 영역 머리 — 며칠째인지 + 그날 날짜를 쓰는 칸 */
  function blockHeadHtml(i) {
    return '<div class="bhead"><span class="bday">' + (i + 1) + '일차</span>'
      + '<span class="bdt"><span class="bl">날짜</span><i class="bd wm"></i><span class="bu">월</span>'
      + '<i class="bd wd"></i><span class="bu">일</span></span></div>';
  }
  function groupOf(list) {
    var out = [];
    for (var i = 0; i < list.length; i += PER) out.push(list.slice(i, i + PER));
    return out;
  }
  function footerHtml(st) {
    return '<div class="sfoot"><span>바른글씨 · 매일 한 장</span><span><b>' + esc(st.foot) + '</b> · 1쪽</span></div>';
  }
  function cellsHtml(cols, rows, model) {
    var out = '';
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var cls = 'cell' + (c === cols - 1 ? ' lc' : '') + (r === rows - 1 ? ' lr' : '');
        var ch = (r === 0 && c < model.length) ? model[c] : '';
        out += '<div class="' + cls + '"><i class="gx"></i><i class="gy"></i>'
          + (ch && ch !== ' ' ? '<span class="m" data-ch="' + esc(ch) + '">' + esc(ch) + '</span>' : '')
          + '</div>';
      }
    }
    return out;
  }

  function renderGrid(step) {
    var st = STEPS[step];
    var cell = (st.cell / MM).toFixed(4) + 'cqw';
    var pad = ((100 - st.cols * (st.cell / MM) - 2 * BW) / 2).toFixed(4) + 'cqw';
    sheet.style.setProperty('--cell', cell);
    sheet.style.setProperty('--cols', st.cols);
    sheet.style.setProperty('--bw', BW.toFixed(3) + 'cqw');
    sheet.style.setProperty('--pad', pad);
    sheet.style.setProperty('--mfs', (st.cell / MM * 0.84).toFixed(4) + 'cqw');
    var mv = MV[step] || { x: 0, y: 0 };
    sheet.style.setProperty('--mvx', mv.x.toFixed(4) + 'em');
    sheet.style.setProperty('--mvy', mv.y.toFixed(4) + 'em');
    sheet.className = 'sheet-in' + (st.guide ? ' guide-mode' : '');

    var picks = (state.picks[step] || []).slice(0, st.bands).map(function (i) { return D.words[i]; });
    sheet.innerHTML = headerHtml(st)
      + '<div class="sbody">' + groupOf(picks).map(function (grp, gi) {
          return '<div class="blk">' + blockHeadHtml(gi) + grp.map(function (p, i) {
            return '<div class="band">'
              + '<div class="bcap"><span class="bn">' + (i + 1) + '</span><span class="bh">' + esc(p.g) + '</span></div>'
              + '<div class="grow">' + cellsHtml(st.cols, st.rows, p.w) + '</div>'
              + '</div>';
          }).join('') + '</div>';
        }).join('') + '</div>' + footerHtml(st);

    Array.prototype.forEach.call(sheet.querySelectorAll('.m'), function (el) {
      var s = shiftEm(el.getAttribute('data-ch'));
      el.style.setProperty('--dx', s.x.toFixed(4) + 'em');
      el.style.setProperty('--dy', s.y.toFixed(4) + 'em');
    });
  }

  /* 줄노트 한 줄 — 기준 실선과 가운데 파선을 한 SVG 좌표계(mm)에 그린다.
     예시 줄·연습 줄 모두 같은 함수로 그리므로 두 줄의 줄 높이·실선 위치·보조선 간격이 구조적으로 같다. */
  var LRULE_Q = 0.16, LGUIDE_Q = 0.14;            // 실선 0.336mm · 파선 0.294mm (cqw)
  var LDASH_Q = 0.34, LPER_Q = 0.92;              // 파선 한 칸 0.714mm · 되풀이 1.932mm
  function lineSvg(lhMm, midCqw) {
    var W = 210 - 2 * 4.8 * MM;                   // 줄 폭(mm) — 시트 좌우 여백 4.8cqw
    var rule = LRULE_Q * MM, dh = LGUIDE_Q * MM;
    var yc = lhMm - rule - midCqw * MM - dh / 2;  // 파선 중심(줄 위에서)
    return '<svg class="lnd" viewBox="0 0 ' + W.toFixed(2) + ' ' + lhMm + '" preserveAspectRatio="none" aria-hidden="true">'
      + '<rect class="rl" x="0" y="' + (lhMm - rule).toFixed(3) + '" width="' + W.toFixed(2) + '" height="' + rule.toFixed(3) + '"/>'
      + '<line class="gm" x1="0" y1="' + yc.toFixed(3) + '" x2="' + W.toFixed(2) + '" y2="' + yc.toFixed(3) + '"'
      + ' stroke-width="' + dh.toFixed(3) + '" stroke-dasharray="' + (LDASH_Q * MM).toFixed(3) + ' '
      + ((LPER_Q - LDASH_Q) * MM).toFixed(3) + '"/>'
      + '</svg>';
  }

  function renderLined() {
    var st = STEPS.s3;
    var lh = state.line / MM;
    var n = S3N[state.line] || S3N[12];
    var rows = (state.picks.s3 || []).slice(0, n).map(function (i) { return D.sent[i].s; });
    var maxEm = Math.max.apply(null, rows.map(widthEm));
    var fs = Math.min(lh * 0.70, 89 / maxEm);
    var BETA = 0.8272, GAP = (state.line === 9 ? 0.065 : 0.085);
    var s3 = inkStats(rows.join(''));
    var k = BETA + s3.idMax + GAP;
    var mid = fs * (s3.idMax + GAP + (s3.iaAvg - s3.idAvg) / 2 - (state.line === 9 ? 0.090 : 0.100));

    st.eyebrow = 'STEP 3 · 실전 줄노트';
    st.lead = '시험 답안을 쓰는 것처럼 ' + state.line + 'mm 줄에 문장을 따라 써 보세요.';
    st.foot = 'STEP 3 · 줄노트 ' + state.line + 'mm';

    sheet.style.setProperty('--mvx', '0em');
    sheet.style.setProperty('--mvy', '0em');
    sheet.style.setProperty('--pad', '4.8cqw');
    sheet.style.setProperty('--bw', BW.toFixed(3) + 'cqw');
    sheet.style.setProperty('--lh', lh.toFixed(4) + 'cqw');
    sheet.style.setProperty('--fs', fs.toFixed(4) + 'cqw');
    sheet.style.setProperty('--k', k.toFixed(4));
    sheet.style.setProperty('--mid', mid.toFixed(4) + 'cqw');
    sheet.style.setProperty('--rule', LRULE_Q + 'cqw');
    sheet.className = 'sheet-in lined-mode guide-mode' + (state.lguide ? '' : ' no-guide');

    var svg = lineSvg(state.line, mid);
    sheet.innerHTML = headerHtml(st)
      + '<div class="sbody">' + groupOf(rows).map(function (grp, gi) {
          return '<div class="blk">' + blockHeadHtml(gi) + grp.map(function (s) {
            return '<div class="lb">'
              + '<div class="lline mod">' + svg + '<span class="ls">' + esc(s) + '</span></div>'
              + '<div class="lline">' + svg + '</div>'
              + '</div>';
          }).join('') + '</div>';
        }).join('') + '</div>' + footerHtml(st);
  }

  /* ─────────── 조작부 ─────────── */
  function pillsHtml(step) {
    var topics = (isS3(step) ? D.sentTopics : D.topics) || [];
    var cur = state.topic[step] || '전체';
    var opts = ['전체'].concat(topics).map(function (t) {
      return '<option' + (t === cur ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('');
    var right = '';
    var lgd = '';
    if (step === 's1') {
      right = '<div class="pill"><span class="lab">보조선</span><select data-guide>'
        + ['보통', '진하게', '연하게'].map(function (g) {
            return '<option' + (state.guide === g ? ' selected' : '') + '>' + g + '</option>';
          }).join('')
        + '</select><span class="car">▼</span></div>';
    } else if (step === 's2') {
      right = '<div class="pill flat"><b>보조선 없는 칸</b></div>';
    } else {
      right = '<div class="pill"><span class="lab">줄 간격</span><select data-line>'
        + [12, 9].map(function (v) {
            return '<option value="' + v + '"' + (state.line === v ? ' selected' : '') + '>' + v + 'mm</option>';
          }).join('')
        + '</select><span class="car">▼</span></div>';
      /* 줄노트 보조선 켜기/끄기 — 예시 줄과 연습 줄 모두에 함께 적용된다 */
      lgd = '<button class="pill tgl" data-lguide aria-pressed="' + (state.lguide ? 'true' : 'false') + '"'
        + ' aria-label="가운데 보조선 ' + (state.lguide ? '끄기' : '켜기') + '">'
        + '<span class="lab">보조선</span><span class="sw" aria-hidden="true"></span>'
        + '<b>' + (state.lguide ? '켜짐' : '꺼짐') + '</b></button>';
    }
    var cnt = isS3(step) ? (S3N[state.line] || S3N[12]) : STEPS[step].bands;
    var n = cnt + (isS3(step) ? '문장' : '낱말') + ' · 3개×' + (cnt / PER) + '일';
    var countHtml = '<div class="p-count">' + n + '</div>';
    var topicHtml = '<div class="pill"><span class="lab">주제</span><select data-topic>' + opts
      + '</select><span class="car">▼</span></div>';
    /* 3단계는 컨트롤이 넷이라 둘째 줄에 보조선 스위치와 문장 수를 나란히 앉힌다 */
    if (isS3(step)) {
      return topicHtml + right + '<div class="prow">' + lgd + countHtml + '</div>';
    }
    return topicHtml + right + countHtml;
  }

  var GC = { '보통': '#D8CCB8', '진하게': '#BBAE98', '연하게': '#E6DDCC' };

  function render() {
    var step = state.step;
    sheet.setAttribute('data-step', step);
    if (isS3(step)) renderLined(); else renderGrid(step);
    Array.prototype.forEach.call(document.querySelectorAll('.ptab'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-step') === step);
    });
    sheet.style.setProperty('--w-guide', GC[state.guide] || '#D8CCB8');
    sheet.style.setProperty('--guide-a', step === 's1' ? 1 : 1);
    $('[data-pills]').innerHTML = pillsHtml(step);
    $('[data-note]').textContent = isS3(step)
      ? 'A4 210 × 297mm · ' + state.line + 'mm 줄 · 하루 3개씩'
      : 'A4 210 × 297mm · ' + STEPS[step].cell + 'mm 칸 · 하루 3개씩';
  }

  function show(step) {
    if (step) state.step = step;
    ensurePicks(state.step);
    render();
    save();
  }
  function draw() {
    drawFor(state.step);
    render();
    save();
  }

  /* ─────────── 시트 크기 맞추기 ─────────── */
  var box = document.querySelector('.paperbox'), paper = document.querySelector('.paper');
  function fit() {
    var r = box.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var w = Math.min(r.width, r.height * 210 / 297);
    paper.style.width = Math.floor(w) + 'px';
  }

  /* ─────────── 이벤트 ─────────── */
  document.addEventListener('click', function (e) {
    var tab = e.target.closest('.ptab');
    if (tab) { show(tab.getAttribute('data-step')); return; }
    if (e.target.closest('[data-lguide]')) { state.lguide = !state.lguide; render(); save(); return; }
    if (e.target.closest('[data-draw]')) { draw(); return; }
    if (e.target.closest('[data-print]')) { window.print(); return; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('[data-topic]')) {
      state.topic[state.step] = t.value;
      state.picks[state.step] = [];
      drawFor(state.step);
      render(); save();
    } else if (t.matches('[data-guide]')) {
      state.guide = t.value; render(); save();
    } else if (t.matches('[data-line]')) {
      state.line = parseInt(t.value, 10) === 9 ? 9 : 12; render(); save();
    }
  });

  /* ─────────── 시작 ─────────── */
  load();
  if (!$('[data-pills]').children.length) {
    // 첫 실행: 현재 단계·주제로 바로 한 장
  }

  window.BG = {
    show: show, draw: draw, render: render, state: state, version: VERSION,
    fit: fit, steps: STEPS
  };

  window.__ready = (async function () {
    var all = D.words.map(function (w) { return w.w; }).join('')
      + D.sent.map(function (s) { return s.s; }).join('');
    try { await document.fonts.load('400 200px "GangwonModu"', all); } catch (e) {}
    try { await document.fonts.load('700 20px "BusanDandi"', '바른글씨큰글씨로또박또박중간균형있게실전자연스럽게'); } catch (e) {}
    try { await document.fonts.load('400 14px "Barun"', all); } catch (e) {}
    try { await document.fonts.ready; } catch (e) {}
    _inkCache.clear();
    show(state.step);
    fit();
    return true;
  })();

  window.addEventListener('resize', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(box);
  window.addEventListener('beforeprint', fit);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
