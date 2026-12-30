<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <meta name="theme-color" content="#1e1b4b">
  <link rel="manifest" href="/manifest.json">
  <title>Слова LIVE</title>
  <script src="/socket.io/socket.io.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: sans-serif; -webkit-tap-highlight-color: transparent; }
    html, body { background: radial-gradient(circle at top, #1e1b4b 0%, #090d16 100%); color: #fff; height: 100%; overflow: hidden; touch-action: manipulation; }
    body { display: flex; flex-direction: column; padding: 12px 14px 23vh 14px; }
    .bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; z-index: 50; }
    .badge { padding: 6px 10px; border-radius: 20px; background: rgba(255,255,255,0.1); font-size: 12px; font-weight: 700; display: flex; align-items: center; gap: 6px; }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: #ef4444; }
    .dot.on { background: #22c55e; box-shadow: 0 0 8px #22c55e; }
    .btn { background: rgba(255,255,255,0.18); border: 1px solid rgba(255,255,255,0.3); color: #fff; padding: 8px 11px; border-radius: 10px; font-size: 13px; font-weight: 700; cursor: pointer; }
    .btn:active { background: rgba(255,255,255,0.35); transform: scale(0.96); }
    #menu { display: none; background: #1e293b; border: 1px solid #475569; border-radius: 12px; padding: 10px; margin-bottom: 8px; gap: 8px; flex-wrap: wrap; z-index: 60; }
    #menu.open { display: flex; }
    #menu input { flex: 1 1 130px; padding: 8px; border-radius: 8px; border: 1px solid #475569; background: #0f172a; color: #fff; font-size: 14px; }
    .top-box { background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); border-radius: 12px; padding: 8px 10px; margin-bottom: 8px; }
    .top-head { font-size: 11px; color: #fbbf24; font-weight: 800; display: flex; justify-content: space-between; margin-bottom: 4px; }
    .top-row { display: flex; justify-content: space-between; align-items: center; font-size: 13px; padding: 3px 6px; background: rgba(0,0,0,0.3); border-radius: 6px; margin-top: 3px; }
    .top-user { display: flex; align-items: center; gap: 6px; overflow: hidden; white-space: nowrap; }
    .ava { width: 18px; height: 18px; border-radius: 50%; background: #4f46e5; object-fit: cover; flex-shrink: 0; }
    .grid { flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 7px; }
    .row { display: flex; align-items: center; gap: 5px; }
    .cell { width: 34px; height: 34px; border-radius: 8px; background: rgba(255,255,255,0.08); border: 1.5px solid rgba(255,255,255,0.25); display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 800; transition: all 0.25s ease; }
    .cell.ok { background: linear-gradient(135deg, #22c55e, #16a34a); border-color: #86efac; box-shadow: 0 0 10px rgba(34,197,94,0.5); }
    .cell.hint { background: rgba(251,191,36,0.25); border-color: #fbbf24; color: #fde047; }
    .tag { font-size: 11px; background: rgba(34,197,94,0.2); border: 1px solid rgba(34,197,94,0.4); padding: 2px 6px; border-radius: 8px; color: #bbf7d0; max-width: 85px; overflow: hidden; white-space: nowrap; }
    .info { text-align: center; font-size: 12px; background: rgba(99,102,241,0.2); border: 1px solid rgba(99,102,241,0.45); padding: 5px 10px; border-radius: 20px; margin: 6px auto; }
    .info b { color: #fbbf24; }
    .wheel { position: relative; width: 160px; height: 160px; margin: 4px auto 0 auto; border-radius: 50%; background: radial-gradient(circle, rgba(99,102,241,0.25) 0%, rgba(15,23,42,0.8) 100%); border: 2px solid #6366f1; flex-shrink: 0; }
.let { position: absolute; width: 40px; height: 40px; border-radius: 50%; background: linear-gradient(135deg, #4f46e5, #7c3aed); border: 2px solid #c7d2fe; display: flex; align-items: center; justify-content: center; font-size: 19px; font-weight: 900; transform: translate(-50%, -50%); transition: left 0.6s ease, top 0.6s ease; }
    #giftCard { position: fixed; top: 44%; left: 50%; transform: translate(-50%, -50%) scale(0.9); background: linear-gradient(135deg, rgba(30,27,75,0.97), rgba(15,23,42,0.97)); border: 2px solid #fbbf24; box-shadow: 0 0 28px rgba(251,191,36,0.5); padding: 14px 22px; border-radius: 18px; display: none; flex-direction: column; align-items: center; gap: 8px; z-index: 100; text-align: center; min-width: 210px; }
    #giftCard.show { display: flex; transform: translate(-50%, -50%) scale(1); }
    .gift-ava { width: 54px; height: 54px; border-radius: 50%; border: 2px solid #fbbf24; object-fit: cover; background: #4f46e5; }
    .gift-name { font-size: 16px; font-weight: 800; color: #fbbf24; max-width: 190px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    .gift-desc { font-size: 14px; font-weight: 700; color: #fff; }
  </style>
</head>
<body>
  <div class="bar">
    <div class="badge"><div class="dot" id="dot"></div><span id="st">Запуск...</span></div>
    <div style="display:flex; align-items:center; gap:6px;">
      <span id="lvl" style="font-size:12px; font-weight:700;">1/50</span>
      <button type="button" class="btn" id="bMusic">Музика</button>
      <button type="button" class="btn" id="bMenu">Меню</button>
    </div>
  </div>
  <div id="menu">
    <input type="text" id="inp" value="gift_power">
    <button type="button" class="btn" id="bConn" style="background:#16a34a;">Підключити</button>
    <button type="button" class="btn" id="bHint">+1 Літера</button>
    <button type="button" class="btn" id="bSkip">Далі</button>
    <button type="button" class="btn" id="bReset" style="background:#dc2626;">Заново</button>
  </div>
  <div class="top-box">
    <div class="top-head"><span>ТОП-5 ГРАВЦІВ</span><span>СЛІВ</span></div>
    <div id="topList"><div style="font-size:12px; color:#94a3b8; text-align:center;">Пиши слова у чат!</div></div>
  </div>
  <div class="grid" id="grid"></div>
  <div class="info">Пиши слова в чат! | <b>1 монета = 1 літера</b></div>
  <div class="wheel" id="wheel"></div>

  <div id="giftCard">
    <img id="giftAva" class="gift-ava" src="" alt="">
    <div id="giftName" class="gift-name"></div>
    <div id="giftDesc" class="gift-desc"></div>
  </div>

  <script>
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(function(){});
    var s = io();
    var g = function(id) { return document.getElementById(id); };

    var audioCtx = null;
    var musicOn = false;
    var bgTimer = null;
    var stepIdx = 0;
    var lastSolvedCount = 0;
    var lastLevel = 1;
    var currentLetters = [];
    var giftTimer = null;
function initAudio() {
      if (!audioCtx) {
        var AC = window.AudioContext ? window.AudioContext : window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
    }

    function playTone(freq, duration, vol, type, delay) {
      if (!musicOn || !audioCtx) return;
      var t = audioCtx.currentTime + (delay ? delay : 0);
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type ? type : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.05);
    }

    function startBgLoop() {
      if (bgTimer) clearInterval(bgTimer);
      var notes = [261.63, 329.63, 392.00, 493.88, 392.00, 329.63, 293.66, 349.23, 440.00, 523.25, 440.00, 349.23];
      bgTimer = setInterval(function() {
        if (!musicOn) return;
        var f = notes[stepIdx % notes.length];
        playTone(f, 0.9, 0.045, 'sine', 0);
        if (stepIdx % 4 === 0) {
          playTone(f / 2, 1.4, 0.04, 'triangle', 0);
        }
        stepIdx++;
      }, 650);
    }

    function playWordSound() {
      playTone(523.25, 0.25, 0.12, 'triangle', 0);
      playTone(659.25, 0.25, 0.12, 'triangle', 0.08);
      playTone(783.99, 0.4, 0.14, 'triangle', 0.16);
    }

    function playGiftSound() {
      playTone(587.33, 0.2, 0.12, 'sine', 0);
      playTone(739.99, 0.2, 0.12, 'sine', 0.07);
      playTone(880.00, 0.2, 0.12, 'sine', 0.14);
      playTone(1174.66, 0.45, 0.15, 'sine', 0.21);
    }

    function playLevelWinSound() {
      playTone(523.25, 0.2, 0.14, 'triangle', 0);
      playTone(659.25, 0.2, 0.14, 'triangle', 0.12);
      playTone(783.99, 0.2, 0.14, 'triangle', 0.24);
      playTone(1046.50, 0.6, 0.18, 'triangle', 0.36);
    }

    g('bMusic').onclick = function() {
      initAudio();
      musicOn = !musicOn;
      g('bMusic').style.background = musicOn ? '#16a34a' : 'rgba(255,255,255,0.18)';
      if (musicOn) {
        startBgLoop();
        playTone(523.25, 0.3, 0.1, 'sine', 0);
      } else if (bgTimer) {
        clearInterval(bgTimer);
      }
    };

    g('bMenu').onclick = function() { g('menu').classList.toggle('open'); };
    g('bConn').onclick = function() { s.emit('connect_tt', g('inp').value); g('menu').classList.remove('open'); };
    g('bHint').onclick = function() { s.emit('hint'); };
    g('bSkip').onclick = function() { s.emit('skip'); };
    g('bReset').onclick = function() { s.emit('reset'); };
function renderWheel(letters) {
      var wh = g('wheel');
      wh.innerHTML = '';
      letters.forEach(function(l, i) {
        var a = (i / letters.length) * Math.PI * 2 - Math.PI / 2;
        var d = document.createElement('div');
        d.className = 'let';
        d.style.left = (80 + 54 * Math.cos(a)) + 'px';
        d.style.top = (80 + 54 * Math.sin(a)) + 'px';
        d.innerText = l;
        wh.appendChild(d);
      });
    }

    setInterval(function() {
      if (currentLetters.length > 1) {
        var copy = currentLetters.slice();
        copy.sort(function() { return Math.random() - 0.5; });
        renderWheel(copy);
      }
    }, 45000);

    s.on('status', function(d) {
      g('dot').className = d.ok ? 'dot on' : 'dot';
      g('st').innerText = d.text;
    });

    s.on('gift_toast', function(data) {
      playGiftSound();
      var card = g('giftCard');
      var ava = g('giftAva');
      if (data.avatar) {
        ava.src = data.avatar;
        ava.style.display = 'block';
      } else {
        ava.style.display = 'none';
      }
      g('giftName').innerText = data.donor;
      g('giftDesc').innerText = 'Відкрив(ла) ' + data.opened + ' літер!';
      card.classList.add('show');
      clearTimeout(giftTimer);
      giftTimer = setTimeout(function() {
        card.classList.remove('show');
      }, 2600);
    });

    s.on('state', function(st) {
      g('lvl').innerText = st.level + '/' + st.total;
      if (st.connected) {
        g('dot').className = 'dot on';
        g('st').innerText = '@' + st.username;
      }

      var solvedNow = st.words.filter(function(w) { return w.solved; }).length;
      if (st.level !== lastLevel) {
        if (st.level > lastLevel) playLevelWinSound();
        lastLevel = st.level;
        lastSolvedCount = solvedNow;
      } else if (solvedNow > lastSolvedCount) {
        playWordSound();
        lastSolvedCount = solvedNow;
      }

      if (st.top5.length > 0) {
        g('topList').innerHTML = st.top5.map(function(u, i) {
          var img = u.avatar ? '<img class="ava" src="' + u.avatar + '">' : '<div class="ava"></div>';
          return '<div class="top-row"><div class="top-user"><b>' + (i + 1) + '.</b>' + img + '<span>' + u.nick + '</span></div><b>' + u.score + '</b></div>';
        }).join('');
      } else {
        g('topList').innerHTML = '<div style="font-size:12px; color:#94a3b8; text-align:center;">Пиши слова у чат!</div>';
      }

      g('grid').innerHTML = st.words.map(function(w) {
        var cells = w.word.split('').map(function(c, i) {
          if (w.solved) return '<div class="cell ok">' + c + '</div>';
          if (w.hints.indexOf(i) !== -1) return '<div class="cell hint">' + c + '</div>';
          return '<div class="cell"></div>';
        }).join('');
        var tag = w.solved ? '<div class="tag">' + w.solver + '</div>' : '';
        return '<div class="row">' + cells + tag + '</div>';
      }).join('');

      if (JSON.stringify(currentLetters) !== JSON.stringify(st.letters)) {
        currentLetters = st.letters.slice();
        renderWheel(currentLetters);
      }
    });
  </script>
</body>
</html>
