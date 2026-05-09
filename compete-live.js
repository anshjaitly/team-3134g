// compete-live.js — Full season stats for the Compete page
// Pulls all events, matches, rankings, awards, and skills for team 3134G.
// Pattern from reference-audit.md §5 (RobotEvents API Integration)
// Token/config loaded from re-config.js (must come before this script)

(async () => {
  const TOKEN = typeof RE_TOKEN !== 'undefined' ? RE_TOKEN : '';
  const TN    = typeof RE_TEAM  !== 'undefined' ? RE_TEAM  : '3134G';
  const PROG  = typeof RE_PROG  !== 'undefined' ? RE_PROG  : 1;

  const updateBar = document.getElementById('re-update-bar');
  const errEl     = document.querySelector('.re-error');

  function setStatus(msg) { if (updateBar) updateBar.textContent = msg; }
  function setError(msg)  { if (errEl) errEl.textContent = msg; }

  // No token configured → show placeholder, exit
  if (!TOKEN || TOKEN === 'YOUR_ROBOTEVENTS_API_TOKEN_HERE') {
    setStatus('Configure RE_TOKEN in re-config.js to load live data.');
    return;
  }

  const BASE = 'https://www.robotevents.com/api/v2';
  const H    = { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json' };
  const esc  = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

  async function apiFetch(path, params = {}) {
    const url = new URL(BASE + path);
    for (const [k, v] of Object.entries(params)) {
      (Array.isArray(v) ? v : [v]).forEach(x => url.searchParams.append(`${k}[]`, x));
    }
    const r = await fetch(url, { headers: H });
    if (!r.ok) throw new Error(`${r.status} ${path}`);
    return r.json();
  }

  async function fetchAll(path, params = {}) {
    const out = [];
    let pg = 1;
    for (;;) {
      const d = await apiFetch(path, { ...params, page: pg, per_page: 250 });
      out.push(...d.data);
      if (pg >= (d.meta?.last_page ?? 1)) break;
      pg++;
    }
    return out;
  }

  try {
    setStatus('Loading season data from RobotEvents…');

    // Step 1: Resolve team ID
    const teamRes = await apiFetch('/teams', { number: [TN], program: [PROG] });
    const team    = teamRes.data[0];
    if (!team) { setError('Team 3134G not found on RobotEvents. Check RE_TEAM in re-config.js.'); return; }
    const TID = team.id;

    setStatus('Fetching events…');

    // Step 2: Get all events + skills in parallel
    const [allEvents, allSkills] = await Promise.all([
      fetchAll(`/teams/${TID}/events`),
      fetchAll(`/teams/${TID}/skills`)
    ]);

    // Detect current season from the first upcoming/recent event
    const now = new Date();
    const currentSeason = allEvents.find(ev => new Date(ev.end) >= new Date(now.getFullYear() - 1, 0, 1))?.season;
    const seasonId = currentSeason?.id;

    // Filter events by current season if we have one
    const seasonEvents = seasonId
      ? allEvents.filter(ev => ev.season?.id === seasonId).sort((a, b) => new Date(a.start) - new Date(b.start))
      : [...allEvents].sort((a, b) => new Date(a.start) - new Date(b.start));

    // Step 3: For each event, fetch rankings + matches + awards
    setStatus(`Loading ${seasonEvents.length} event(s)…`);

    const eventDetails = await Promise.all(seasonEvents.map(async ev => {
      try {
        const [rankRes, matches, awards] = await Promise.all([
          apiFetch(`/events/${ev.id}/rankings`, { team: [TID] }),
          fetchAll(`/events/${ev.id}/matches`,  { team: [TID] }),
          fetchAll(`/events/${ev.id}/awards`,   { team: [TID] })
        ]);
        return { ev, ranking: rankRes.data[0] ?? null, matches, awards };
      } catch {
        return { ev, ranking: null, matches: [], awards: [] };
      }
    }));

    // Step 4: Calculate season-wide totals
    let totalW = 0, totalL = 0, totalT = 0;
    eventDetails.forEach(({ ranking }) => {
      if (!ranking) return;
      totalW += ranking.wins   || 0;
      totalL += ranking.losses || 0;
      totalT += ranking.ties   || 0;
    });

    // Step 5: Update record summary
    const wEl = document.querySelector('.record-num.record-w');
    const lEl = document.querySelector('.record-num.record-l');
    const tEl = document.querySelector('.record-num.record-t');
    if (wEl) wEl.textContent = totalW;
    if (lEl) lEl.textContent = totalL;
    if (tEl) tEl.textContent = totalT;

    // Step 6: Skills chart
    const seasonSkills = seasonId ? allSkills.filter(s => s.season?.id === seasonId) : allSkills;
    let autoScore = 0, driverScore = 0;
    seasonSkills.forEach(s => {
      if (s.type === 'programming') autoScore   = Math.max(autoScore,   s.score);
      if (s.type === 'driver')      driverScore = Math.max(driverScore, s.score);
    });
    const combined = autoScore + driverScore;
    const maxRef   = 400; // adjust as needed for bar scaling

    const autoBar   = document.getElementById('bar-auto');
    const driverBar = document.getElementById('bar-driver');
    const combBar   = document.getElementById('bar-combined');
    const autoVal   = document.getElementById('val-auto');
    const driverVal = document.getElementById('val-driver');
    const combVal   = document.getElementById('val-combined');

    requestAnimationFrame(() => {
      if (autoBar)   autoBar.style.width   = `${Math.min(100, (autoScore / maxRef) * 100)}%`;
      if (driverBar) driverBar.style.width = `${Math.min(100, (driverScore / maxRef) * 100)}%`;
      if (combBar)   combBar.style.width   = `${Math.min(100, (combined / (maxRef * 1.5)) * 100)}%`;
      if (autoVal)   autoVal.textContent   = autoScore   || '—';
      if (driverVal) driverVal.textContent = driverScore || '—';
      if (combVal)   combVal.textContent   = combined    || '—';
    });

    // Step 7: Event-by-event breakdown table
    const tbody = document.getElementById('season-events-body');
    if (tbody) {
      if (!eventDetails.length) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:1.5rem;">No events yet this season.</td></tr>`;
      } else {
        tbody.innerHTML = eventDetails.map(({ ev, ranking, awards }) => {
          const date  = ev.start ? new Date(ev.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
          const loc   = [ev.location?.city, ev.location?.region].filter(Boolean).join(', ') || '—';
          const rank  = ranking ? `#${ranking.rank}` : '—';
          const rec   = ranking ? `${ranking.wins}–${ranking.losses}–${ranking.ties}` : '—';
          const awardNames = awards.map(a => esc(a.title)).join(', ') || '—';
          const past  = new Date(ev.end) < now;
          const badge = past
            ? `<span class="match-result result-t" style="font-size:0.72rem;">Done</span>`
            : `<span class="match-result" style="background:rgba(74,222,128,0.1);color:#4ade80;font-size:0.72rem;">Upcoming</span>`;

          return `<tr>
            <td><strong>${esc(ev.name)}</strong><br><span style="font-size:0.78rem;color:var(--text-muted);">${loc}</span></td>
            <td>${date}</td>
            <td>${rank}</td>
            <td>${rec}</td>
            <td style="font-size:0.82rem;">${awardNames}</td>
            <td>${badge}</td>
          </tr>`;
        }).join('');
      }
    }

    setStatus(`Last updated ${new Date().toLocaleTimeString()} · ${seasonEvents.length} event(s) · ${totalW}W–${totalL}L–${totalT}T`);

  } catch (err) {
    console.warn('[compete-live] API error:', err.message);
    setError(`Could not load live data: ${err.message}. Showing placeholder data.`);
    setStatus('');
  }
})();
