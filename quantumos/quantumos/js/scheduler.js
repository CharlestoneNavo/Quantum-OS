/* Pure scheduling engine: simulates the CPU one time unit at a time. */
const Scheduler = (() => {
  const NAMES = { fcfs: 'FCFS', sjf: 'SJF (Non-preemptive)', srtf: 'SRTF (Preemptive)',
    prio: 'Priority (Non-preemptive)', priop: 'Priority (Preemptive)', rr: 'Round Robin' };

  // Lower number = higher priority. Ties break on arrival, then creation order.
  const KEY = {
    fcfs: p => [p.arrival], sjf: p => [p.burst, p.arrival], srtf: p => [p.rem, p.arrival],
    prio: p => [p.priority, p.arrival], priop: p => [p.priority, p.arrival], rr: () => [0]
  };
  const cmp = (algo) => (a, b) => {
    const x = KEY[algo](a), y = KEY[algo](b);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return a.id - b.id;
  };

  function run(procs, algo, quantum) {
    const q = Math.max(1, quantum | 0);
    const P = procs.map(p => ({ ...p, rem: p.burst, start: null, ct: null }));
    const order = cmp(algo), events = [], timeline = [], snaps = [];
    const ev = (time, type, msg) => events.push({ time, type, msg });
    let t = 0, done = 0, cur = null, used = 0, prev = null, idle = false;
    const queue = [], seen = new Set();
    const pick = () => algo === 'rr' ? queue[0] : [...queue].sort(order)[0];
    const take = p => queue.splice(queue.indexOf(p), 1);

    P.forEach(p => ev(0, 'create', `PCB created for ${p.pid} (${p.name}) — AT=${p.arrival}, BT=${p.burst}, Prio=${p.priority}`));
    while (done < P.length) {
      P.filter(p => p.arrival <= t && !seen.has(p.pid)).sort((a, b) => a.arrival - b.arrival || a.id - b.id)
        .forEach(p => { seen.add(p.pid); queue.push(p); ev(t, 'ready', `${p.pid} entered the ready queue`); });

      if (cur && queue.length) {
        const best = pick();
        const preempt = (algo === 'rr' && used >= q) ||
          (algo === 'srtf' && best.rem < cur.rem) || (algo === 'priop' && best.priority < cur.priority);
        if (preempt) {
          ev(t, 'preempt', algo === 'rr' ? `${cur.pid} used its ${q}-unit quantum and was preempted`
            : `${cur.pid} preempted by ${best.pid}`);
          queue.push(cur); cur = null;
        }
      } else if (cur && algo === 'rr' && used >= q) used = 0; // alone: keep running

      if (!cur && queue.length) {
        cur = pick(); take(cur); used = 0; idle = false;
        if (prev && prev !== cur.pid) ev(t, 'switch', `Context switch ${prev} → ${cur.pid}`);
        ev(t, 'cpu', `CPU allocated to ${cur.pid} (remaining ${cur.rem})`);
        if (cur.start === null) cur.start = t;
      }
      snaps.push(queue.map(p => p.pid));
      if (cur) {
        timeline.push(cur.pid); prev = cur.pid; cur.rem--; used++; t++;
        if (cur.rem === 0) { cur.ct = t; done++; ev(t, 'done', `${cur.pid} completed`); cur = null; }
      } else {
        if (!idle) ev(t, 'idle', 'CPU idle — no process ready');
        idle = true; prev = null; timeline.push(null); t++;
      }
    }
    ev(t, 'end', 'All processes completed');

    const segments = [];
    timeline.forEach((pid, i) => {
      const s = segments[segments.length - 1];
      if (s && s.pid === pid) s.end = i + 1; else segments.push({ pid, start: i, end: i + 1 });
    });
    const results = P.map(p => ({ pid: p.pid, name: p.name, arrival: p.arrival, burst: p.burst,
      ct: p.ct, tat: p.ct - p.arrival, wt: p.ct - p.arrival - p.burst, rt: p.start - p.arrival }));
    const avg = k => results.reduce((s, r) => s + r[k], 0) / results.length;
    const busy = timeline.filter(x => x).length;
    return { algo, timeline, snaps, events, segments, results, total: t,
      summary: { avgWT: avg('wt'), avgTAT: avg('tat'), avgRT: avg('rt'), util: busy / t * 100, throughput: results.length / t } };
  }
  return { run, NAMES };
})();
if (typeof module !== 'undefined') module.exports = Scheduler;
