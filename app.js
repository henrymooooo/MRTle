(function (root) {
  'use strict';

  const DATA =
    typeof module !== 'undefined' && module.exports
      ? require('./stations.js')
      : root.MRT_DATA;

  const { LINES, STATIONS, STATION_LIST, ADJACENCY, EDGES, ISLAND_PATHS, MAP_WIDTH, MAP_HEIGHT } = DATA;

  const EMOJI_PERFECT = '✅';
  const EMOJI_NEARPERF = '🟩';
  const EMOJI_GOOD = '🟧';
  const EMOJI_POOR = '🟥';

  const EPOCH_STR = '2026-11-29';

  /**
   * 0-1 BFS shortest path where stepping onto stations in `unlockedSet` costs 0
   * and stepping onto unguessed stations costs 1.
   */
  function shortestPath(startId, targetId, unlockedSet) {
    const unlocked = unlockedSet || new Set();
    if (!STATIONS[startId] || !STATIONS[targetId]) {
      return { path: null, guessesNeeded: null, distance: NaN };
    }
    if (startId === targetId) {
      const needed = unlocked.has(startId) ? [] : [startId];
      return { path: [startId], guessesNeeded: needed, distance: needed.length };
    }

    const dist = new Map();
    const prev = new Map();
    const startCost = unlocked.has(startId) ? 0 : 1;
    dist.set(startId, startCost);

    const deque = [startId];
    let found = false;

    while (deque.length > 0) {
      const cur = deque.shift();
      if (cur === targetId) {
        found = true;
        break;
      }
      const curDist = dist.get(cur);
      const neighbors = ADJACENCY[cur] || [];
      for (let i = 0; i < neighbors.length; i++) {
        const next = neighbors[i];
        const stepCost = unlocked.has(next) ? 0 : 1;
        const alt = curDist + stepCost;
        const prevDist = dist.get(next);
        if (prevDist === undefined || alt < prevDist) {
          dist.set(next, alt);
          prev.set(next, cur);
          if (stepCost === 0) {
            deque.unshift(next);
          } else {
            deque.push(next);
          }
        }
      }
    }

    if (!found && dist.get(targetId) === undefined) {
      return { path: null, guessesNeeded: null, distance: NaN };
    }

    const path = [];
    let u = targetId;
    while (u !== undefined) {
      path.push(u);
      if (u === startId) break;
      u = prev.get(u);
    }
    path.reverse();

    if (path[0] !== startId) {
      return { path: null, guessesNeeded: null, distance: NaN };
    }

    const guessesNeeded = path.filter((id) => !unlocked.has(id));
    return { path, guessesNeeded, distance: guessesNeeded.length };
  }

  function isSolved(a, b, unlockedSet) {
    return shortestPath(a, b, unlockedSet).distance === 0;
  }

  function possibleGuesses(minStops) {
    if (minStops <= 3) return minStops + 4;
    if (minStops <= 6) return minStops + 5;
    if (minStops <= 9) return minStops + 6;
    if (minStops <= 12) return minStops + 7;
    return minStops + 8;
  }

  function createGameState(startId, targetId, opts = {}) {
    const base = shortestPath(startId, targetId, new Set([startId, targetId]));
    const minStops = base.distance;
    return {
      mode: opts.mode || 'daily',
      puzzleIx: opts.puzzleIx || 1,
      dateKey: opts.dateKey || null,
      startId,
      targetId,
      minStops,
      optimalPath: base.path,
      maxGuesses: possibleGuesses(minStops),
      pastGuesses: [],
      guessRatings: [],
      hintsData: [],
      perfect: true,
      progress: 'ongoing'
    };
  }

  function makeGuess(state, stationId) {
    if (state.progress !== 'ongoing') return { status: 'gameover' };
    if (!STATIONS[stationId]) return { status: 'unknown' };
    if (state.pastGuesses.includes(stationId)) return { status: 'guessed' };
    if (stationId === state.startId || stationId === state.targetId) return { status: 'startend' };

    const unlockedBefore = new Set([state.startId, state.targetId, ...state.pastGuesses]);
    const beforeDist = shortestPath(state.startId, state.targetId, unlockedBefore).distance;

    state.pastGuesses.push(stationId);
    const unlockedAfter = new Set([state.startId, state.targetId, ...state.pastGuesses]);
    const afterDist = shortestPath(state.startId, state.targetId, unlockedAfter).distance;

    const delta = afterDist - beforeDist;
    const connectedToStart = isSolved(state.startId, stationId, unlockedAfter);

    let rating;
    if (delta === -1) {
      rating = connectedToStart ? EMOJI_PERFECT : EMOJI_NEARPERF;
    } else {
      const dStart = shortestPath(state.startId, stationId, unlockedAfter).distance;
      const dTarget = shortestPath(stationId, state.targetId, unlockedAfter).distance;
      const viaDist = dStart + dTarget;
      rating = !Number.isNaN(viaDist) && viaDist <= beforeDist + 1 ? EMOJI_GOOD : EMOJI_POOR;
    }

    state.guessRatings.push(rating);
    if (state.perfect && (!connectedToStart || delta !== -1)) {
      state.perfect = false;
    }

    if (afterDist === 0) {
      state.progress = 'won';
    } else if (state.pastGuesses.length >= state.maxGuesses) {
      state.progress = 'lost';
    }

    return { status: 'success', rating, afterDist };
  }

  function revealHint(state) {
    if (state.progress !== 'ongoing') return null;
    const level = state.hintsData.length;
    if (level >= 3) return null;

    if (level === 0) {
      const unlocked = new Set([state.startId, state.targetId, ...state.pastGuesses]);
      const res = shortestPath(state.startId, state.targetId, unlocked);
      if (res.guessesNeeded && res.guessesNeeded.length > 0) {
        const hintObj = { type: 'revealStation', stationId: res.guessesNeeded[0] };
        state.hintsData.push(hintObj);
        return hintObj;
      }
      return null;
    }
    if (level === 1) {
      const hintObj = { type: 'revealAll' };
      state.hintsData.push(hintObj);
      return hintObj;
    }
    const hintObj = { type: 'revealInitials' };
    state.hintsData.push(hintObj);
    return hintObj;
  }

  function formatStationInitials(stationId) {
    const st = STATIONS[stationId];
    if (!st) return '';
    const initials = st.name
      .split(/[\s-]+/)
      .map((w) => (w ? w[0].toUpperCase() + '...' : ''))
      .join(' ');
    return `${initials} (${st.lines.join(' / ')})`;
  }

  function getAwayCount(state) {
    const unlocked = new Set([state.startId, state.targetId, ...state.pastGuesses]);
    return shortestPath(state.startId, state.targetId, unlocked).distance;
  }

  function shareText(state) {
    const parts = [state.mode === 'practice' ? '#MRTle Practice' : `#MRTle #${state.puzzleIx}`];
    if (state.progress === 'won') {
      const extra = state.pastGuesses.length - state.minStops;
      parts.push(`+${extra}`);
    } else {
      const away = getAwayCount(state);
      parts.push(`(${away} ${away === 1 ? 'stop' : 'stops'} short)`);
    }
    if (state.hintsData.length > 0) {
      parts.push(`(${state.hintsData.length} ${state.hintsData.length === 1 ? 'hint' : 'hints'})`);
    } else if (state.progress === 'won' && state.perfect && state.pastGuesses.length === state.minStops) {
      parts.push('(Spot on!)');
    }
    const routeLabel = `${STATIONS[state.startId].name} to ${STATIONS[state.targetId].name}`;
    return `${parts.join(' ')}\n${state.guessRatings.join('')}\n${routeLabel}, Singapore MRT`;
  }

  let _eligiblePairs = null;
  function getEligiblePairs() {
    if (_eligiblePairs) return _eligiblePairs;
    const pairs = [];
    for (let i = 0; i < STATION_LIST.length; i++) {
      const a = STATION_LIST[i];
      for (let j = i + 1; j < STATION_LIST.length; j++) {
        const b = STATION_LIST[j];
        const sharesLine = a.lines.some((ln) => b.lines.includes(ln));
        if (sharesLine) continue;
        const res = shortestPath(a.id, b.id, new Set([a.id, b.id]));
        if (res.distance >= 4 && res.distance <= 9) {
          pairs.push([a.id, b.id, res.distance]);
        }
      }
    }
    _eligiblePairs = pairs;
    return pairs;
  }

  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getLocalDateKey(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getPuzzleIndex(dateKey) {
    const [y1, m1, d1] = EPOCH_STR.split('-').map(Number);
    const [y2, m2, d2] = dateKey.split('-').map(Number);
    const t1 = Date.UTC(y1, m1 - 1, d1);
    const t2 = Date.UTC(y2, m2 - 1, d2);
    const diff = Math.floor((t2 - t1) / 86400000);
    return Math.max(1, diff + 1);
  }

  function getDailyPuzzle(dateKey = getLocalDateKey()) {
    const pairs = getEligiblePairs();
    const rng = mulberry32(hashSeed(`mrtle-daily-${dateKey}`));
    const pick = pairs[Math.floor(rng() * pairs.length)];
    const flip = rng() < 0.5;
    return {
      dateKey,
      puzzleIx: getPuzzleIndex(dateKey),
      startId: flip ? pick[1] : pick[0],
      targetId: flip ? pick[0] : pick[1]
    };
  }

  function getRandomPuzzle(rngFn = Math.random) {
    const pairs = getEligiblePairs();
    const pick = pairs[Math.floor(rngFn() * pairs.length)];
    const flip = rngFn() < 0.5;
    return {
      startId: flip ? pick[1] : pick[0],
      targetId: flip ? pick[0] : pick[1]
    };
  }

  function normalizeQuery(str) {
    return str
      .toLowerCase()
      .replace(/[^a-z0-9]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Match station names only (no station code lookups so players cannot count numbers down)
  function searchStations(query, excludeIds = new Set()) {
    const q = normalizeQuery(query);
    if (!q) return [];
    const results = [];
    for (const st of STATION_LIST) {
      if (excludeIds.has(st.id)) continue;
      const normName = normalizeQuery(st.name);
      const nameIdx = normName.indexOf(q);
      if (nameIdx !== -1) {
        const startsWith = normName.startsWith(q);
        results.push({ station: st, score: startsWith ? 0 : 1 });
      }
    }
    results.sort((a, b) => a.score - b.score || a.station.name.localeCompare(b.station.name));
    return results.slice(0, 8).map((r) => r.station);
  }

  const MRTGame = {
    EMOJI_PERFECT,
    EMOJI_NEARPERF,
    EMOJI_GOOD,
    EMOJI_POOR,
    shortestPath,
    isSolved,
    possibleGuesses,
    createGameState,
    makeGuess,
    revealHint,
    formatStationInitials,
    getAwayCount,
    shareText,
    getEligiblePairs,
    getLocalDateKey,
    getPuzzleIndex,
    getDailyPuzzle,
    getRandomPuzzle,
    searchStations
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MRTGame;
  }
  if (root) {
    root.MRTGame = MRTGame;
  }

  if (typeof document === 'undefined') return;

  const STORAGE_DAILY = 'mrtle-daily-v1';
  const STORAGE_STATS = 'mrtle-stats-v1';
  const STORAGE_THEME = 'mrtle-theme-v1';

  const RATING_META = {
    [EMOJI_PERFECT]: { label: 'On track', cls: 'rating-perfect', color: '#16a34a' },
    [EMOJI_NEARPERF]: { label: 'Right path, not linked yet', cls: 'rating-near', color: '#22c55e' },
    [EMOJI_GOOD]: { label: 'Close', cls: 'rating-good', color: '#f59e0b' },
    [EMOJI_POOR]: { label: 'Way off', cls: 'rating-poor', color: '#ef4444' }
  };

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const MOON_ICON =
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  const SUN_ICON =
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';

  let gameState = null;
  let dailyStateCache = null;
  let showFullNetworkAfterEnd = false;
  let acIndex = -1;
  let acMatches = [];
  let toastTimer = null;

  const viewBox = { x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT };
  let isDragging = false;
  let dragStart = { clientX: 0, clientY: 0, vbX: 0, vbY: 0 };

  function $(id) {
    return document.getElementById(id);
  }

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function loadStats() {
    try {
      const raw = localStorage.getItem(STORAGE_STATS);
      if (raw) return JSON.parse(raw);
    } catch {}
    return { played: 0, won: 0, streak: 0, maxStreak: 0, lastDailyIx: null };
  }

  function saveStats(stats) {
    try {
      localStorage.setItem(STORAGE_STATS, JSON.stringify(stats));
    } catch {}
  }

  function loadDailyState(todayKey) {
    try {
      const raw = localStorage.getItem(STORAGE_DAILY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.dateKey === todayKey && STATIONS[parsed.startId] && STATIONS[parsed.targetId]) {
          return parsed;
        }
      }
    } catch {}
    const daily = getDailyPuzzle(todayKey);
    return createGameState(daily.startId, daily.targetId, {
      mode: 'daily',
      puzzleIx: daily.puzzleIx,
      dateKey: daily.dateKey
    });
  }

  function saveDailyState(state) {
    if (state.mode !== 'daily') return;
    try {
      localStorage.setItem(STORAGE_DAILY, JSON.stringify(state));
    } catch {}
  }

  function recordDailyResult(state) {
    if (state.mode !== 'daily' || state.progress === 'ongoing') return;
    const stats = loadStats();
    if (stats.lastDailyIx === state.puzzleIx) return;
    stats.played += 1;
    if (state.progress === 'won') {
      stats.won += 1;
      stats.streak = stats.lastDailyIx === state.puzzleIx - 1 ? stats.streak + 1 : 1;
      if (stats.streak > stats.maxStreak) stats.maxStreak = stats.streak;
    } else {
      stats.streak = 0;
    }
    stats.lastDailyIx = state.puzzleIx;
    saveStats(stats);
  }

  // Line pills without station numbers (used during active play)
  function renderLinePills(lines) {
    return lines
      .map((ln) => {
        const info = LINES[ln] || { color: '#64748b', text: '#fff' };
        return `<span class="line-pill" style="background:${info.color};color:${info.text}">${ln}</span>`;
      })
      .join('');
  }

  // Full station codes (used only in post-game optimal route summary)
  function renderLineBadges(codes) {
    return codes
      .map((c) => {
        const ln = c.startsWith('CG') ? 'EW' : c.slice(0, 2);
        const info = LINES[ln] || { color: '#64748b', text: '#fff' };
        return `<span class="line-pill" style="background:${info.color};color:${info.text}">${c}</span>`;
      })
      .join('');
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('visible'), 2400);
  }

  function computeFitViewBox() {
    const revealAll =
      gameState.hintsData.some((h) => h.type === 'revealAll') ||
      (gameState.progress !== 'ongoing' && showFullNetworkAfterEnd);

    if (revealAll) {
      return { x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT };
    }

    const focusIds = new Set([gameState.startId, gameState.targetId, ...gameState.pastGuesses]);
    for (const h of gameState.hintsData) {
      if (h.stationId) focusIds.add(h.stationId);
    }
    if (gameState.progress !== 'ongoing' && gameState.optimalPath) {
      for (const id of gameState.optimalPath) focusIds.add(id);
    }

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const id of focusIds) {
      const s = STATIONS[id];
      if (!s) continue;
      if (s.x < minX) minX = s.x;
      if (s.x > maxX) maxX = s.x;
      if (s.y < minY) minY = s.y;
      if (s.y > maxY) maxY = s.y;
    }

    const padX = 115;
    const padY = 85;
    minX -= padX;
    maxX += padX;
    minY -= padY;
    maxY += padY;

    let w = Math.max(320, maxX - minX);
    let h = Math.max(200, maxY - minY);
    const aspect = MAP_WIDTH / MAP_HEIGHT;
    if (w / h > aspect) {
      const targetH = w / aspect;
      minY -= (targetH - h) / 2;
      h = targetH;
    } else {
      const targetW = h * aspect;
      minX -= (targetW - w) / 2;
      w = targetW;
    }

    w = Math.min(MAP_WIDTH, w);
    h = Math.min(MAP_HEIGHT, h);
    const x = Math.max(0, Math.min(MAP_WIDTH - w, minX));
    const y = Math.max(0, Math.min(MAP_HEIGHT - h, minY));
    return { x, y, w, h };
  }

  function applyViewBox(vb) {
    viewBox.x = vb.x;
    viewBox.y = vb.y;
    viewBox.w = vb.w;
    viewBox.h = vb.h;
    $('map-svg').setAttribute('viewBox', `${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}`);
  }

  function zoomBy(factor) {
    const newW = Math.max(180, Math.min(MAP_WIDTH, viewBox.w * factor));
    const newH = (newW * MAP_HEIGHT) / MAP_WIDTH;
    const cx = viewBox.x + viewBox.w / 2;
    const cy = viewBox.y + viewBox.h / 2;
    const x = Math.max(0, Math.min(MAP_WIDTH - newW, cx - newW / 2));
    const y = Math.max(0, Math.min(MAP_HEIGHT - newH, cy - newH / 2));
    applyViewBox({ x, y, w: newW, h: newH });
  }

  const EDGE_GROUPS = (() => {
    const map = new Map();
    for (const e of EDGES) {
      if (!map.has(e.pair)) map.set(e.pair, []);
      map.get(e.pair).push(e);
    }
    return [...map.values()];
  })();

  function renderMap(shouldFit = false) {
    const svg = $('map-svg');
    svg.innerHTML = '';

    const isGameOver = gameState.progress !== 'ongoing';
    const hasHintAll = gameState.hintsData.some((h) => h.type === 'revealAll');
    const showFaintNetwork = hasHintAll || (isGameOver && showFullNetworkAfterEnd);

    const revealedSet = new Set([gameState.startId, gameState.targetId, ...gameState.pastGuesses]);
    const optimalSet = new Set(isGameOver && gameState.optimalPath ? gameState.optimalPath : []);
    const hintedEntry = gameState.hintsData.find((h) => h.type === 'revealStation');
    const hintedId = hintedEntry && !revealedSet.has(hintedEntry.stationId) ? hintedEntry.stationId : null;

    const bgGroup = svgEl('g', { class: 'map-islands' });
    for (const d of ISLAND_PATHS) {
      bgGroup.appendChild(svgEl('path', { d, class: 'island-shape' }));
    }
    svg.appendChild(bgGroup);

    if (showFaintNetwork) {
      const faintLines = svgEl('g', { class: 'faint-network' });
      for (const group of EDGE_GROUPS) {
        const a = STATIONS[group[0].from];
        const b = STATIONS[group[0].to];
        const bothRevealed = revealedSet.has(a.id) && revealedSet.has(b.id);
        if (bothRevealed) continue;
        for (let idx = 0; idx < group.length; idx++) {
          const lineInfo = LINES[group[idx].line];
          faintLines.appendChild(
            svgEl('line', {
              x1: a.x,
              y1: a.y,
              x2: b.x,
              y2: b.y,
              stroke: lineInfo.color,
              'stroke-width': 2.2,
              'stroke-opacity': 0.25,
              'stroke-linecap': 'round'
            })
          );
        }
      }
      for (const st of STATION_LIST) {
        if (revealedSet.has(st.id) || optimalSet.has(st.id) || st.id === hintedId) continue;
        faintLines.appendChild(
          svgEl('circle', {
            cx: st.x,
            cy: st.y,
            r: 2.8,
            class: 'faint-dot',
            'data-station': st.id
          })
        );
      }
      svg.appendChild(faintLines);
    }

    const activeLinesGroup = svgEl('g', { class: 'active-lines' });
    for (const group of EDGE_GROUPS) {
      const a = STATIONS[group[0].from];
      const b = STATIONS[group[0].to];
      const bothRevealed = revealedSet.has(a.id) && revealedSet.has(b.id);
      const bothOptimal = isGameOver && optimalSet.has(a.id) && optimalSet.has(b.id);
      if (!bothRevealed && !bothOptimal) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const count = group.length;

      for (let idx = 0; idx < count; idx++) {
        const offset = (idx - (count - 1) / 2) * 3.2;
        const lineInfo = LINES[group[idx].line];
        const attrs = {
          x1: (a.x + nx * offset).toFixed(1),
          y1: (a.y + ny * offset).toFixed(1),
          x2: (b.x + nx * offset).toFixed(1),
          y2: (b.y + ny * offset).toFixed(1),
          stroke: lineInfo.color,
          'stroke-width': bothRevealed ? 4.4 : 3.4,
          'stroke-linecap': 'round'
        };
        if (!bothRevealed && bothOptimal) {
          attrs['stroke-dasharray'] = '5 4';
          attrs['stroke-opacity'] = '0.85';
        }
        activeLinesGroup.appendChild(svgEl('line', attrs));
      }
    }
    svg.appendChild(activeLinesGroup);

    const nodesGroup = svgEl('g', { class: 'station-nodes' });
    const labelsGroup = svgEl('g', { class: 'station-labels' });

    const drawNode = (st, role, ratingEmoji = null) => {
      const g = svgEl('g', { class: `node node-${role}`, 'data-station': st.id });
      const primaryColor = LINES[st.lines[0]].color;

      if (role === 'start') {
        // Distinct circle + outer ring + center dot for Start
        g.appendChild(
          svgEl('circle', {
            cx: st.x,
            cy: st.y,
            r: 12,
            fill: 'none',
            stroke: '#16a34a',
            'stroke-width': 2,
            'stroke-opacity': 0.5
          })
        );
        g.appendChild(
          svgEl('circle', {
            cx: st.x,
            cy: st.y,
            r: 8.5,
            fill: '#16a34a',
            stroke: '#ffffff',
            'stroke-width': 2.5
          })
        );
        g.appendChild(
          svgEl('circle', {
            cx: st.x,
            cy: st.y,
            r: 2.8,
            fill: '#ffffff'
          })
        );
      } else if (role === 'target') {
        // Distinct diamond silhouette for Destination (colorblind-safe separation from Start)
        g.appendChild(
          svgEl('rect', {
            x: st.x - 10.5,
            y: st.y - 10.5,
            width: 21,
            height: 21,
            rx: 3,
            transform: `rotate(45 ${st.x} ${st.y})`,
            fill: 'none',
            stroke: '#dc2626',
            'stroke-width': 2,
            'stroke-opacity': 0.45
          })
        );
        g.appendChild(
          svgEl('rect', {
            x: st.x - 7.6,
            y: st.y - 7.6,
            width: 15.2,
            height: 15.2,
            rx: 2.5,
            transform: `rotate(45 ${st.x} ${st.y})`,
            fill: '#dc2626',
            stroke: '#ffffff',
            'stroke-width': 2.4
          })
        );
        g.appendChild(
          svgEl('circle', {
            cx: st.x,
            cy: st.y,
            r: 2.6,
            fill: '#ffffff'
          })
        );
      } else if (role === 'guess') {
        g.appendChild(
          svgEl('circle', {
            cx: st.x,
            cy: st.y,
            r: 6.6,
            fill: RATING_META[ratingEmoji]?.color || '#3b82f6',
            stroke: '#ffffff',
            'stroke-width': 2
          })
        );
        g.appendChild(
          svgEl('circle', {
            cx: st.x,
            cy: st.y,
            r: 2.3,
            fill: primaryColor
          })
        );
      } else if (role === 'optimal') {
        g.appendChild(
          svgEl('circle', {
            cx: st.x,
            cy: st.y,
            r: 5.8,
            fill: '#fef3c7',
            stroke: '#d97706',
            'stroke-width': 2.2,
            'stroke-dasharray': '3 2'
          })
        );
      } else if (role === 'hint') {
        g.appendChild(
          svgEl('circle', {
            cx: st.x,
            cy: st.y,
            r: 13.2,
            class: 'hint-pulse',
            fill: 'none',
            stroke: primaryColor,
            'stroke-width': 2.5
          })
        );
        g.appendChild(
          svgEl('circle', {
            cx: st.x,
            cy: st.y,
            r: 8.2,
            fill: '#4f46e5',
            stroke: '#ffffff',
            'stroke-width': 2.4
          })
        );
        const q = svgEl('text', {
          x: st.x,
          y: st.y + 3.5,
          'text-anchor': 'middle',
          class: 'hint-q'
        });
        q.textContent = '?';
        g.appendChild(q);
      }

      nodesGroup.appendChild(g);

      const labelOffset = role === 'start' || role === 'target' ? 15 : 12;
      const showLabel = role === 'start' || role === 'target' || role === 'optimal' || (isGameOver && role === 'guess');
      if (showLabel) {
        const label = svgEl('text', {
          x: st.x,
          y: st.y - labelOffset,
          'text-anchor': 'middle',
          class: `node-label node-label-${role}`
        });
        label.textContent = st.name;
        labelsGroup.appendChild(label);
      }
    };

    if (isGameOver && gameState.optimalPath) {
      for (const id of gameState.optimalPath) {
        if (!revealedSet.has(id)) drawNode(STATIONS[id], 'optimal');
      }
    }

    for (let i = 0; i < gameState.pastGuesses.length; i++) {
      const id = gameState.pastGuesses[i];
      drawNode(STATIONS[id], 'guess', gameState.guessRatings[i]);
    }

    if (hintedId) {
      drawNode(STATIONS[hintedId], 'hint');
    }

    drawNode(STATIONS[gameState.startId], 'start');
    drawNode(STATIONS[gameState.targetId], 'target');

    svg.appendChild(nodesGroup);
    svg.appendChild(labelsGroup);

    if (shouldFit) {
      applyViewBox(computeFitViewBox());
    }
  }

  function renderHeaderAndPrompt() {
    const startSt = STATIONS[gameState.startId];
    const targetSt = STATIONS[gameState.targetId];

    $('prompt-start').innerHTML = `<strong>${startSt.name}</strong> ${renderLinePills(startSt.lines)}`;
    $('prompt-target').innerHTML = `<strong>${targetSt.name}</strong> ${renderLinePills(targetSt.lines)}`;
    const stopWord = gameState.minStops === 1 ? 'stop' : 'stops';
    $('prompt-meta').textContent =
      gameState.mode === 'daily'
        ? `Daily #${gameState.puzzleIx}, ${gameState.minStops} ${stopWord} minimum`
        : `Practice, ${gameState.minStops} ${stopWord} minimum`;

    $('mode-daily-btn').classList.toggle('active', gameState.mode === 'daily');
    $('mode-practice-btn').classList.toggle('active', gameState.mode === 'practice');
    $('new-route-btn').classList.toggle('hidden', gameState.mode !== 'practice');

    const guessBtn = $('guess-btn');
    const cur = Math.min(gameState.pastGuesses.length + 1, gameState.maxGuesses);
    guessBtn.textContent =
      gameState.progress === 'ongoing'
        ? `Guess (${cur}/${gameState.maxGuesses})`
        : `${gameState.pastGuesses.length}/${gameState.maxGuesses}`;
  }

  function renderGuessesList() {
    const list = $('guesses-list');
    if (gameState.pastGuesses.length === 0) {
      list.innerHTML = `<div class="empty-guesses">Type a station name to start connecting the two stops.</div>`;
      return;
    }

    const items = [];
    for (let i = gameState.pastGuesses.length - 1; i >= 0; i--) {
      const id = gameState.pastGuesses[i];
      const st = STATIONS[id];
      const emoji = gameState.guessRatings[i];
      const meta = RATING_META[emoji] || { label: '', cls: '' };
      items.push(`
        <div class="guess-row ${meta.cls}">
          <span class="guess-emoji" aria-hidden="true">${emoji}</span>
          <span class="guess-name">${st.name}</span>
          <span class="guess-codes">${renderLinePills(st.lines)}</span>
          <span class="guess-note">${meta.label}</span>
        </div>
      `);
    }
    list.innerHTML = items.join('');
  }

  function renderHintUI() {
    const hintBtn = $('hint-btn');
    const hintBanner = $('hint-banner');
    const level = gameState.hintsData.length;

    hintBtn.disabled = gameState.progress !== 'ongoing' || level >= 3;
    hintBtn.textContent = level >= 3 ? 'Hints used (3/3)' : `Hint (${level + 1}/3)`;

    if (level === 0 || gameState.progress !== 'ongoing') {
      hintBanner.classList.add('hidden');
      hintBanner.textContent = '';
      return;
    }

    const h1 = gameState.hintsData[0];
    const parts = [];
    if (h1 && h1.stationId) {
      const st = STATIONS[h1.stationId];
      if (gameState.pastGuesses.includes(st.id)) {
        parts.push('Already guessed that hinted stop.');
      } else if (level >= 3) {
        parts.push(`Starts with <strong>${formatStationInitials(st.id)}</strong>`);
      } else {
        parts.push(`The <strong>?</strong> pin sits on a shortest route (${st.lines.join(' / ')}).`);
      }
    }
    if (level >= 2) {
      parts.push('Full map outline is on.');
    }
    hintBanner.innerHTML = parts.join(' ');
    hintBanner.classList.remove('hidden');
  }

  function renderControlsAndResults() {
    const isOver = gameState.progress !== 'ongoing';
    $('input-area').classList.toggle('hidden', isOver);
    $('toggle-network-btn').classList.toggle('hidden', !isOver);
    $('toggle-network-btn').textContent = showFullNetworkAfterEnd ? 'Hide full map' : 'Show full map';

    const panel = $('results-panel');
    if (!isOver) {
      panel.classList.add('hidden');
      return;
    }

    panel.classList.remove('hidden');
    const won = gameState.progress === 'won';
    const extra = gameState.pastGuesses.length - gameState.minStops;
    const away = getAwayCount(gameState);

    $('results-title').textContent = won
      ? extra === 0 && gameState.perfect
        ? 'Spot on!'
        : `Made it (+${extra})`
      : `Out of guesses (${away} ${away === 1 ? 'stop' : 'stops'} short)`;

    $('results-subtitle').textContent = won
      ? `Got there in ${gameState.pastGuesses.length} ${gameState.pastGuesses.length === 1 ? 'guess' : 'guesses'}. Shortest route is ${gameState.minStops}.`
      : `${away} ${away === 1 ? 'stop' : 'stops'} short of connecting the route.`;

    $('results-emojis').textContent = gameState.guessRatings.join('');

    const pathHtml = (gameState.optimalPath || [])
      .map((id, idx) => {
        const st = STATIONS[id];
        const cls =
          id === gameState.startId
            ? 'path-chip start'
            : id === gameState.targetId
            ? 'path-chip target'
            : gameState.pastGuesses.includes(id)
            ? 'path-chip guessed'
            : 'path-chip missed';
        return `<span class="${cls}">${st.name} ${renderLineBadges(st.codes)}</span>${
          idx < gameState.optimalPath.length - 1 ? '<span class="path-arrow" aria-hidden="true">→</span>' : ''
        }`;
      })
      .join('');
    $('optimal-path-list').innerHTML = pathHtml;

    const stats = loadStats();
    const winPct = stats.played ? Math.round((stats.won / stats.played) * 100) : 0;
    $('stats-row').innerHTML = `
      <div class="stat-box"><div class="stat-val">${stats.played}</div><div class="stat-lbl">Played</div></div>
      <div class="stat-box"><div class="stat-val">${winPct}%</div><div class="stat-lbl">Win rate</div></div>
      <div class="stat-box"><div class="stat-val">${stats.streak}</div><div class="stat-lbl">Streak</div></div>
      <div class="stat-box"><div class="stat-val">${stats.maxStreak}</div><div class="stat-lbl">Best</div></div>
    `;
  }

  function renderAll(fitMap = false) {
    renderHeaderAndPrompt();
    renderGuessesList();
    renderHintUI();
    renderControlsAndResults();
    renderMap(fitMap);
  }

  function submitStationGuess(stationId) {
    const res = makeGuess(gameState, stationId);
    if (res.status === 'guessed') {
      showToast(`Already guessed ${STATIONS[stationId].name}`);
      return;
    }
    if (res.status === 'startend') {
      showToast(`${STATIONS[stationId].name} is already on the route`);
      return;
    }
    if (res.status !== 'success') {
      showToast('Pick a valid MRT station');
      return;
    }

    $('station-input').value = '';
    closeAutocomplete();

    if (gameState.progress !== 'ongoing') {
      recordDailyResult(gameState);
    }
    saveDailyState(gameState);
    renderAll(true);
  }

  function closeAutocomplete() {
    acMatches = [];
    acIndex = -1;
    $('autocomplete-list').classList.add('hidden');
    $('autocomplete-list').innerHTML = '';
    $('station-input').setAttribute('aria-expanded', 'false');
  }

  function renderAutocomplete(query) {
    const exclude = new Set([gameState.startId, gameState.targetId, ...gameState.pastGuesses]);
    acMatches = searchStations(query, exclude);
    acIndex = acMatches.length > 0 ? 0 : -1;

    const ul = $('autocomplete-list');
    if (acMatches.length === 0) {
      closeAutocomplete();
      return;
    }

    // Station names only in autocomplete (no line or station codes)
    ul.innerHTML = acMatches
      .map(
        (st, idx) => `
      <li class="ac-item ${idx === acIndex ? 'active' : ''}" role="option" aria-selected="${idx === acIndex}" data-id="${st.id}">
        <span class="ac-name">${st.name}</span>
      </li>
    `
      )
      .join('');
    ul.classList.remove('hidden');
    $('station-input').setAttribute('aria-expanded', 'true');
  }

  function switchMode(mode) {
    if (mode === 'daily') {
      const todayKey = getLocalDateKey();
      gameState = dailyStateCache && dailyStateCache.dateKey === todayKey ? dailyStateCache : loadDailyState(todayKey);
      dailyStateCache = gameState;
    } else {
      const p = getRandomPuzzle();
      gameState = createGameState(p.startId, p.targetId, { mode: 'practice' });
    }
    showFullNetworkAfterEnd = false;
    $('station-input').value = '';
    closeAutocomplete();
    renderAll(true);
  }

  function startNewPractice() {
    const p = getRandomPuzzle();
    gameState = createGameState(p.startId, p.targetId, { mode: 'practice' });
    showFullNetworkAfterEnd = false;
    $('station-input').value = '';
    closeAutocomplete();
    renderAll(true);
  }

  function closeHelpModal() {
    const modal = $('help-modal');
    if (!modal.classList.contains('hidden')) {
      modal.classList.add('hidden');
      $('help-btn').focus();
    }
  }

  function bindEvents() {
    const input = $('station-input');
    const ul = $('autocomplete-list');

    input.addEventListener('input', () => {
      const val = input.value.trim();
      if (!val) {
        closeAutocomplete();
        return;
      }
      renderAutocomplete(val);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        if (acMatches.length > 0) {
          e.preventDefault();
          acIndex = (acIndex + 1) % acMatches.length;
          Array.from(ul.children).forEach((li, i) => {
            li.classList.toggle('active', i === acIndex);
            li.setAttribute('aria-selected', String(i === acIndex));
          });
        }
      } else if (e.key === 'ArrowUp') {
        if (acMatches.length > 0) {
          e.preventDefault();
          acIndex = (acIndex - 1 + acMatches.length) % acMatches.length;
          Array.from(ul.children).forEach((li, i) => {
            li.classList.toggle('active', i === acIndex);
            li.setAttribute('aria-selected', String(i === acIndex));
          });
        }
      } else if (e.key === 'Escape') {
        closeAutocomplete();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (acMatches.length > 0 && acIndex >= 0) {
          submitStationGuess(acMatches[acIndex].id);
        } else {
          const exact = searchStations(input.value, new Set())[0];
          if (exact && normalizeQuery(exact.name) === normalizeQuery(input.value)) {
            submitStationGuess(exact.id);
          } else {
            showToast('No station matches that name');
          }
        }
      }
    });

    ul.addEventListener('mousedown', (e) => {
      const item = e.target.closest('.ac-item');
      if (item) {
        e.preventDefault();
        submitStationGuess(item.dataset.id);
      }
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-wrap')) {
        closeAutocomplete();
      }
    });

    $('guess-btn').addEventListener('click', () => {
      if (acMatches.length > 0) {
        const pick = acIndex >= 0 ? acMatches[acIndex] : acMatches[0];
        submitStationGuess(pick.id);
      } else {
        const exact = searchStations(input.value, new Set())[0];
        if (exact && normalizeQuery(exact.name) === normalizeQuery(input.value)) {
          submitStationGuess(exact.id);
        } else {
          showToast(input.value.trim() ? 'No station matches that name' : 'Type a station name first');
          input.focus();
        }
      }
    });

    $('hint-btn').addEventListener('click', () => {
      const h = revealHint(gameState);
      if (h) {
        saveDailyState(gameState);
        renderAll(h.type === 'revealAll');
      }
    });

    $('mode-daily-btn').addEventListener('click', () => switchMode('daily'));
    $('mode-practice-btn').addEventListener('click', () => switchMode('practice'));
    $('new-route-btn').addEventListener('click', startNewPractice);
    $('play-practice-btn').addEventListener('click', () => switchMode('practice'));

    $('toggle-network-btn').addEventListener('click', () => {
      showFullNetworkAfterEnd = !showFullNetworkAfterEnd;
      renderMap(true);
      renderControlsAndResults();
    });

    $('share-btn').addEventListener('click', async () => {
      const txt = shareText(gameState);
      try {
        await navigator.clipboard.writeText(txt);
        showToast('Copied to clipboard');
      } catch {
        showToast("Couldn't copy to clipboard");
      }
    });

    $('zoom-in-btn').addEventListener('click', () => zoomBy(0.75));
    $('zoom-out-btn').addEventListener('click', () => zoomBy(1.33));
    $('zoom-reset-btn').addEventListener('click', () => applyViewBox(computeFitViewBox()));

    const svg = $('map-svg');
    const tooltip = $('map-tooltip');

    svg.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        zoomBy(e.deltaY > 0 ? 1.15 : 0.87);
      },
      { passive: false }
    );

    svg.addEventListener('pointerdown', (e) => {
      isDragging = true;
      dragStart = { clientX: e.clientX, clientY: e.clientY, vbX: viewBox.x, vbY: viewBox.y };
      svg.setPointerCapture(e.pointerId);
    });

    svg.addEventListener('pointermove', (e) => {
      if (isDragging) {
        const rect = svg.getBoundingClientRect();
        const dxPx = e.clientX - dragStart.clientX;
        const dyPx = e.clientY - dragStart.clientY;
        const scaleX = viewBox.w / rect.width;
        const scaleY = viewBox.h / rect.height;
        const nx = Math.max(0, Math.min(MAP_WIDTH - viewBox.w, dragStart.vbX - dxPx * scaleX));
        const ny = Math.max(0, Math.min(MAP_HEIGHT - viewBox.h, dragStart.vbY - dyPx * scaleY));
        applyViewBox({ x: nx, y: ny, w: viewBox.w, h: viewBox.h });
        tooltip.classList.add('hidden');
        return;
      }

      const node = e.target.closest('[data-station]');
      if (node) {
        const st = STATIONS[node.getAttribute('data-station')];
        const revealed =
          st.id === gameState.startId ||
          st.id === gameState.targetId ||
          gameState.pastGuesses.includes(st.id) ||
          gameState.progress !== 'ongoing';
        if (revealed) {
          const rect = svg.parentElement.getBoundingClientRect();
          const lineInfo = gameState.progress !== 'ongoing' ? st.codes.join(' / ') : st.lines.join(' / ');
          tooltip.innerHTML = `<strong>${st.name}</strong> <span class="tt-codes">${lineInfo}</span>`;
          tooltip.style.left = `${e.clientX - rect.left + 12}px`;
          tooltip.style.top = `${e.clientY - rect.top - 28}px`;
          tooltip.classList.remove('hidden');
          return;
        }
      }
      tooltip.classList.add('hidden');
    });

    svg.addEventListener('pointerup', () => {
      isDragging = false;
    });

    svg.addEventListener('pointerleave', () => {
      isDragging = false;
      tooltip.classList.add('hidden');
    });

    $('help-btn').addEventListener('click', () => {
      $('help-modal').classList.remove('hidden');
      $('help-close-btn').focus();
    });
    $('help-close-btn').addEventListener('click', closeHelpModal);
    $('help-modal').addEventListener('click', (e) => {
      if (e.target === $('help-modal')) closeHelpModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeHelpModal();
      }
    });

    $('theme-btn').addEventListener('click', () => {
      const dark = document.documentElement.classList.toggle('dark');
      localStorage.setItem(STORAGE_THEME, dark ? 'dark' : 'light');
      $('theme-btn').innerHTML = dark ? SUN_ICON : MOON_ICON;
      $('theme-btn').setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    });
  }

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_THEME);
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const useDark = saved ? saved === 'dark' : prefersDark;
    document.documentElement.classList.toggle('dark', useDark);
    $('theme-btn').innerHTML = useDark ? SUN_ICON : MOON_ICON;
    $('theme-btn').setAttribute('aria-label', useDark ? 'Switch to light theme' : 'Switch to dark theme');
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    const todayKey = getLocalDateKey();
    gameState = loadDailyState(todayKey);
    dailyStateCache = gameState;
    bindEvents();
    renderAll(true);
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
