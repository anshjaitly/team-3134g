// home-live.js — Live tournament panel on the homepage
// Shows when 3134G is actively competing at an event.
// Pattern from reference-audit.md §5 (RobotEvents API Integration)
// Token/config loaded from re-config.js (must come before this script)

(async () => {
  const TOKEN = typeof RE_TOKEN !== 'undefined' ? RE_TOKEN : '';
  const TN    = typeof RE_TEAM  !== 'undefined' ? RE_TEAM  : '3134G';
  const PROG  = typeof RE_PROG  !== 'undefined' ? RE_PROG  : 1;

  const liveSection = document.getElementById('home-live');
  if (!liveSection) return;

  // No token → keep panel hidden
  if (!TOKEN || TOKEN === 'YOUR_ROBOTEVENTS_API_TOKEN_HERE') return;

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

  // Live event = started and not yet ended (+ 12-hour buffer after end)
  async function findLiveEvent(teamId) {
    const now    = new Date();
    const events = await fetchAll(`/teams/${teamId}/events`);
    return events.find(ev => {
      const start = new Date(ev.start);
      const end   = new Date(ev.end || ev.start);
      end.setHours(end.getHours() + 12);
      return start <= now && now <= end;
    }) ?? null;
  }

  async function loadLiveData() {
    try {
      // Resolve team number → internal ID
      const teamRes = await apiFetch('/teams', { number: [TN], program: [PROG] });
      const team    = teamRes.data[0];
      if (!team) return;
      const TID = team.id;

      const liveEv = await findLiveEvent(TID);
      if (!liveEv) {
        liveSection.style.display = 'none';
        return;
      }

      liveSection.style.display = 'block';

      // Event header
      document.getElementById('live-event-name').textContent = liveEv.name;
      const loc = [liveEv.location?.city, liveEv.location?.region].filter(Boolean).join(', ');
      document.getElementById('live-event-meta').textContent = loc || '';

      // Parallel: ranking + matches + skills
      const [rankRes, matches, skills] = await Promise.all([
        apiFetch(`/events/${liveEv.id}/rankings`, { team: [TID] }),
        fetchAll(`/events/${liveEv.id}/matches`,  { team: [TID] }),
        fetchAll(`/teams/${TID}/skills`,           { season: [liveEv.season?.id] })
      ]);

      const ranking = rankRes.data[0] ?? null;

      // Ranking strip
      if (ranking) {
        document.getElementById('live-rank').textContent   = `#${ranking.rank}`;
        document.getElementById('live-record').textContent = `${ranking.wins}–${ranking.losses}–${ranking.ties}`;
        document.getElementById('live-wp').textContent     = ranking.wp ?? '—';
        document.getElementById('live-rank-strip').style.display = 'flex';
      }

      // Skills
      let autoScore = 0, driverScore = 0;
      skills.forEach(s => {
        if (s.type === 'programming') autoScore   = Math.max(autoScore,   s.score);
        if (s.type === 'driver')      driverScore = Math.max(driverScore, s.score);
      });
      const hasSkills = skills.length > 0;
      document.getElementById('live-skill-auto').textContent     = hasSkills ? autoScore    : '—';
      document.getElementById('live-skill-driver').textContent   = hasSkills ? driverScore  : '—';
      document.getElementById('live-skill-combined').textContent = hasSkills ? autoScore + driverScore : '—';
      document.getElementById('live-skill-runs').textContent     = skills.length || '—';

      // Match table
      const sorted = [...matches].sort((a, b) => (a.round - b.round) || (a.matchnum - b.matchnum));
      const tbody  = document.getElementById('live-matches-body');

      if (!sorted.length) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:1.5rem;">No matches yet — check back once the event starts.</td></tr>`;
      } else {
        tbody.innerHTML = sorted.map(m => {
          const myAl  = m.alliances.find(a => a.teams.some(t => t.team?.id === TID));
          const oppAl = m.alliances.find(a => a !== myAl);

          const myScore  = myAl?.score  ?? null;
          const oppScore = oppAl?.score ?? null;
          const played   = myScore !== null && oppScore !== null;

          const myTeams  = (myAl?.teams  ?? []).map(t => t.team?.name ?? '?').join(' + ') || '—';
          const oppTeams = (oppAl?.teams ?? []).map(t => t.team?.name ?? '?').join(' + ') || '—';

          let result = '—', resCls = '';
          if (played) {
            if      (myScore > oppScore) { result = 'W'; resCls = 'result-w'; }
            else if (myScore < oppScore) { result = 'L'; resCls = 'result-l'; }
            else                         { result = 'T'; resCls = 'result-t'; }
          }

          const scoreStr = played ? `${myScore} – ${oppScore}` : '— – —';
          const awpVal   = myAl?.awp ?? myAl?.autonomous_wp ?? myAl?.auto_wp ?? null;
          const awpCell  = awpVal === true  ? '<span style="color:#4ade80;font-weight:700;">✓</span>'
                         : awpVal === false ? '<span style="color:var(--text-muted);">✗</span>'
                         : '—';
          const myColor  = myAl?.color ?? '';
          const colorDot = myColor === 'red'  ? '<span class="alliance-dot alliance-red"></span>'
                         : myColor === 'blue' ? '<span class="alliance-dot alliance-blue"></span>'
                         : '';

          return `<tr>
            <td class="match-name-cell">${esc(m.name)}</td>
            <td>${colorDot}${esc(myTeams)}</td>
            <td>${esc(oppTeams)}</td>
            <td><span class="match-score">${esc(scoreStr)}</span></td>
            <td>${awpCell}</td>
            <td><span class="match-result ${resCls}">${result}</span></td>
          </tr>`;
        }).join('');
      }

      // Timestamp
      const upd = document.getElementById('live-updated');
      if (upd) upd.textContent = `Updated ${new Date().toLocaleTimeString()}`;

    } catch (err) {
      console.warn('[home-live] API error:', err.message);
      liveSection.style.display = 'none';
    }
  }

  // Expose refresh for the button
  window.homeLiveRefresh = loadLiveData;

  // Initial load
  await loadLiveData();

  // Re-poll every 2 minutes
  setInterval(loadLiveData, 2 * 60 * 1000);
})();
