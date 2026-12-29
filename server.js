const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { TikTokLiveConnection, WebcastEvent } = require('tiktok-live-connector');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const MANIFEST = {
  name: "Слова LIVE",
  short_name: "Слова LIVE",
  start_url: "/",
  display: "standalone",
  orientation: "portrait",
  background_color: "#090d16",
  theme_color: "#1e1b4b",
  icons: [
    {
      src: "data:image/svg+xml,%3Csvg xmlns='http://w3.org' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='22' fill='%234f46e5'/%3E%3Ctext x='50' y='68' font-size='55' font-family='sans-serif' font-weight='bold' fill='white' text-anchor='middle'%3EС%3C/text%3E%3C/svg%3E",
      sizes: "512x512",
      type: "image/svg+xml",
      purpose: "any maskable"
    }
  ]
};

app.get('/manifest.json', function(req, res) {
  res.json(MANIFEST);
});

app.get('/sw.js', function(req, res) {
  res.type('application/javascript');
  res.send("self.addEventListener('install', function(e) { self.skipWaiting(); }); self.addEventListener('activate', function(e) { e.waitUntil(clients.claim()); }); self.addEventListener('fetch', function(e) { e.respondWith(fetch(e.request)); });");
});

app.get('/', function(req, res) {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const LEVELS = [
  { letters: ['С', 'Л', 'О', 'В', 'О'], words: ['СЛОВО', 'СОЛО', 'ВОЛ'] },
  { letters: ['М', 'О', 'Р', 'Е', 'К'], words: ['МОРЕ', 'КРЕМ', 'РОК', 'КОМ'] },
  { letters: ['С', 'О', 'Н', 'Ц', 'Е'], words: ['СОНЦЕ', 'СОН', 'НОС'] },
  { letters: ['К', 'Р', 'А', 'Ї', 'Н', 'А'], words: ['КРАЇНА', 'КРАН', 'РАНА', 'РАК', 'АРКА'] },
  { letters: ['З', 'І', 'Р', 'К', 'А'], words: ['ЗІРКА', 'РІКА', 'ЗІР', 'РАК'] },
  { letters: ['В', 'І', 'Т', 'Е', 'Р'], words: ['ВІТЕР', 'ТВІР', 'ВІР', 'РІВ'] },
  { letters: ['К', 'Н', 'И', 'Г', 'А'], words: ['КНИГА', 'ГИН', 'ГАК'] },
  { letters: ['М', 'І', 'С', 'Т', 'О'], words: ['МІСТО', 'МІСТ', 'СІМ', 'ТОМ'] },
  { letters: ['В', 'Е', 'С', 'Н', 'А'], words: ['ВЕСНА', 'СЕНА', 'САН', 'СВАН'] },
  { letters: ['П', 'О', 'Л', 'Е', 'Т'], words: ['ПОЛЕТ', 'ПОЛЕ', 'ПЛОТ', 'ЛОТ'] }
];

let lvlIdx = 0;
let solvedWords = {};
let hintLetters = {};
let topPlayers = {};
let tiktok = null;
let username = 'gift_power';
let connected = false;

function getState() {
  const lvl = LEVELS[lvlIdx];
  const top5 = Object.values(topPlayers).sort(function(a, b) {
    return b.score - a.score;
  }).slice(0, 5);

  return {
    level: lvlIdx + 1,
    total: LEVELS.length,
    letters: lvl.letters,
    words: lvl.words.map(function(w) {
      return {
        word: w,
        solved: Boolean(solvedWords[w]),
        solver: solvedWords[w] ? solvedWords[w] : '',
        hints: hintLetters[w] ? hintLetters[w] : []
      };
    }),
    top5: top5,
    username: username,
    connected: connected
  };
}

function nextLevel() {
  lvlIdx = (lvlIdx + 1) % LEVELS.length;
  solvedWords = {};
  hintLetters = {};
  io.emit('state', getState());
}

function openHints(count, donor) {
  const lvl = LEVELS[lvlIdx];
  let opened = 0;

  for (let i = 0; i < count; i++) {
    const pool = [];
    for (let j = 0; j < lvl.words.length; j++) {
      const w = lvl.words[j];
      if (solvedWords[w]) continue;
      const h = hintLetters[w] ? hintLetters[w] : [];
      for (let idx = 0; idx < w.length; idx++) {
        if (h.indexOf(idx) === -1) {
          pool.push({ w: w, idx: idx });
        }
      }
    }
    if (pool.length === 0) break;

    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (!hintLetters[pick.w]) {
      hintLetters[pick.w] = [];
    }
    hintLetters[pick.w].push(pick.idx);
    opened++;

    if (hintLetters[pick.w].length === pick.w.length) {
      solvedWords[pick.w] = donor;
    }
  }
  if (opened > 0) {
    io.emit('toast', donor + ' відкрив(ла) ' + opened + ' літер!');
    io.emit('state', getState());
    const allSolved = lvl.words.every(function(w) {
      return Boolean(solvedWords[w]);
    });
    if (allSolved) {
      setTimeout(nextLevel, 3000);
    }
  }
}

function checkWord(text, user) {
  if (!text) return;
  const clean = text.trim().toUpperCase().replace(/[^А-ЯІЇЄҐ]/g, '');
  const lvl = LEVELS[lvlIdx];

  if (lvl.words.indexOf(clean) !== -1 && !solvedWords[clean]) {
    const uid = user.uniqueId ? user.uniqueId : 'user';
    const nick = user.nickname ? user.nickname : uid;
    solvedWords[clean] = nick;

    if (!topPlayers[uid]) {
      topPlayers[uid] = {
        nick: nick,
        avatar: user.profilePictureUrl ? user.profilePictureUrl : '',
        score: 0
      };
    }
    topPlayers[uid].score += 1;
    topPlayers[uid].nick = nick;
    if (user.profilePictureUrl) {
      topPlayers[uid].avatar = user.profilePictureUrl;
    }

    io.emit('state', getState());
    const allSolved = lvl.words.every(function(w) {
      return Boolean(solvedWords[w]);
    });
    if (allSolved) {
      setTimeout(nextLevel, 3000);
    }
  }
}

function connectTikTok(name) {
  if (tiktok) {
    try {
      tiktok.disconnect();
    } catch (e) {}
  }

  const cleanName = name ? String(name) : 'gift_power';
  username = cleanName.replace('@', '').trim();
  connected = false;
  io.emit('status', { ok: false, text: 'Підключення...' });

  tiktok = new TikTokLiveConnection(username, { processInitialData: false });
  tiktok.connect()
    .then(function() {
      connected = true;
      io.emit('status', { ok: true, text: '@' + username });
      io.emit('state', getState());
    })
    .catch(function() {
      connected = false;
      io.emit('status', { ok: false, text: 'Офлайн (@' + username + ')' });
      io.emit('state', getState());
    });

  tiktok.on(WebcastEvent.CHAT, function(d) {
    const u = d.user ? d.user : d;
    checkWord(d.comment, u);
  });

  tiktok.on(WebcastEvent.GIFT, function(d) {
    if (d.giftType === 1 && !d.repeatEnd) return;
    const u = d.user ? d.user : d;
    const g = d.giftDetails ? d.giftDetails : d;

    let diamond = 1;
    if (g && g.diamondCount) {
      diamond = g.diamondCount;
    } else if (d && d.diamondCount) {
      diamond = d.diamondCount;
    }

    let repeat = 1;
    if (d && d.repeatCount) {
      repeat = d.repeatCount;
    }

    const coins = diamond * repeat;
    let donorName = 'Глядач';
    if (u && u.nickname) {
      donorName = u.nickname;
    } else if (u && u.uniqueId) {
      donorName = u.uniqueId;
    }

    openHints(coins, donorName);
  });

  tiktok.on(WebcastEvent.DISCONNECTED, function() {
    connected = false;
    io.emit('status', { ok: false, text: 'Відключено' });
  });
}

io.on('connection', function(s) {
  s.emit('state', getState());
  s.on('connect_tt', function(n) {
    connectTikTok(n);
  });
  s.on('hint', function() {
    openHints(1, 'Підказка');
  });
  s.on('skip', function() {
    nextLevel();
  });
  s.on('reset', function() {
    topPlayers = {};
    io.emit('state', getState());
  });
});

connectTikTok(username);
const PORT = process.env.PORT ? process.env.PORT : 3000;
server.listen(PORT, function() {
  console.log('Server started on port ' + PORT);
});
