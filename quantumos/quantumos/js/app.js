(() => {
  const $ = id => document.getElementById(id);
  const KEY = 'quantumos.v1', f2 = n => (Number.isFinite(n) ? n.toFixed(2) : '—');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SAMPLE = [['File Compilation', 0, 8, 3], ['Database Query', 1, 4, 1], ['Program Execution', 2, 9, 4],
    ['File Processing', 3, 5, 2], ['System Maintenance', 6, 3, 5]];
  let nextId = 1, editing = null;

  const save = () => localStorage.setItem(KEY, JSON.stringify({ procs: Sim.procs, nextId, algo: Sim.algo, quantum: Sim.quantum }));
  const add = (name, arrival, burst, priority) => { Sim.procs.push({ id: nextId, pid: 'P' + nextId, name, arrival, burst, priority }); nextId++; };
  const loadSample = () => { Sim.procs = []; nextId = 1; SAMPLE.forEach(s => add(...s)); };
  const changed = () => { try { save(); } catch (_) {} Sim.reset(); };

  const TITLES = { dashboard: 'Dashboard', processes: 'Process Management', simulator: 'CPU Scheduling Simulator',
    statistics: 'Process Statistics', logs: 'System Event Log', learn: 'Learn' };
  function route() {
    const v = TITLES[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard';
    document.querySelectorAll('.view').forEach(s => s.hidden = s.id !== 'v-' + v);
    document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('on', a.dataset.v === v));
    $('title').textContent = TITLES[v]; render();
  }
  const chips = list => list.length ? list.map(p => `<span class="chip" style="background:${Viz.color(p)}">${p}</span>`).join('') : '<span class="muted">Ready queue is empty.</span>';

  function render() {
    const S = Sim, done = S.procs.filter(p => S.info(p).state === 'Terminated');
    const cur = S.current(), rdy = S.ready();
    const dres = S.started ? S.sched.results.filter(r => r.ct <= S.pos) : [];
    const av = k => dres.length ? dres.reduce((s, r) => s + r[k], 0) / dres.length : NaN;
    const busy = S.started ? S.sched.timeline.slice(0, S.pos).filter(Boolean).length : 0;
    const util = S.pos ? busy / S.pos * 100 : 0;

    $('cpuBadge').textContent = cur ? `CPU · Running ${cur}` : 'CPU · Idle';
    $('cpuBadge').className = 'badge' + (cur ? ' live' : '');
    $('mTime').textContent = 't = ' + S.pos;
    $('mCpu').textContent = cur ? 'Running (' + cur + ')' : 'Idle';
    $('mAlgo').textContent = Scheduler.NAMES[S.algo] + (S.algo === 'rr' ? `, q=${S.quantum}` : '');
    $('mTotal').textContent = S.procs.length; $('mDone').textContent = done.length;
    $('mWait').textContent = rdy.length; $('mAWT').textContent = f2(av('wt')); $('mATAT').textContent = f2(av('tat'));
    $('mUtil').textContent = f2(util) + '%'; Viz.ring($('ring'), util);
    Viz.strip($('strip')); $('dashQueue').innerHTML = chips(rdy);

    $('ptable').innerHTML = S.procs.length ? S.procs.map(p => {
      const i = S.info(p);
      return `<tr><td><b style="color:${Viz.color(p.pid)}">${p.pid}</b></td><td>${esc(p.name)}</td><td>${p.arrival}</td><td>${p.burst}</td><td>${i.rem}</td><td>${p.priority}</td>
      <td><span class="st ${i.state}">${i.state}</span></td><td class="act"><button data-e="${p.id}">Edit</button><button data-d="${p.id}" class="danger">Delete</button></td></tr>`;
    }).join('') : '<tr><td colspan="8" class="muted">No processes yet. Add one above or load the sample laboratory workload.</td></tr>';

    $('quantumRow').hidden = S.algo !== 'rr';
    $('bStart').disabled = S.running || !S.procs.length; $('bPause').disabled = !S.running;
    $('bResume').disabled = S.running || !S.started || S.finished; $('bStep').disabled = S.running || S.finished || !S.procs.length;
    $('bAll').disabled = S.finished || !S.procs.length;
    $('simStatus').textContent = S.finished ? 'Simulation complete. See the Statistics page for results.' : S.running ? 'Running…' : S.started ? 'Paused.' : 'Ready.';
    $('simQueue').innerHTML = chips(rdy); Viz.gantt($('gantt'));

    const fin = S.finished, sm = fin && S.sched.summary;
    $('statEmpty').hidden = fin; $('statBody').hidden = !fin;
    if (fin) {
      $('statCards').innerHTML = [['Avg waiting time', f2(sm.avgWT)], ['Avg turnaround time', f2(sm.avgTAT)], ['Avg response time', f2(sm.avgRT)],
        ['CPU utilization', f2(sm.util) + '%'], ['Throughput', f2(sm.throughput) + ' proc/unit'], ['Total time', S.sched.total]]
        .map(([k, v]) => `<div class="card"><span>${k}</span><b>${v}</b></div>`).join('');
      $('rtable').innerHTML = S.sched.results.map(r => `<tr><td><b style="color:${Viz.color(r.pid)}">${r.pid}</b></td><td>${esc(r.name)}</td><td>${r.arrival}</td><td>${r.burst}</td><td>${r.ct}</td><td>${r.tat}</td><td>${r.wt}</td><td>${r.rt}</td></tr>`).join('');
    }
    const lg = $('log'); lg.innerHTML = S.log.map(e => `<li class="${e.type}"><time>T=${e.time}</time>${esc(e.msg)}</li>`).join(''); lg.scrollTop = lg.scrollHeight;
  }
  Sim.onChange = render;

  function resetForm() { editing = null; $('pform').reset(); $('pfSubmit').textContent = 'Add process'; $('pfCancel').hidden = true; $('pfErr').textContent = ''; }
  $('pform').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('fName').value.trim(), a = Number($('fAt').value), b = Number($('fBt').value), pr = Number($('fPr').value);
    const ok = Number.isInteger(a) && a >= 0 && Number.isInteger(b) && b >= 1 && Number.isInteger(pr) && pr >= 1;
    if (!name || !ok) { $('pfErr').textContent = 'Enter a name, arrival ≥ 0, burst ≥ 1 and priority ≥ 1 (whole numbers).'; return; }
    if (editing) Object.assign(Sim.procs.find(p => p.id === editing), { name, arrival: a, burst: b, priority: pr });
    else add(name, a, b, pr);
    resetForm(); changed();
  });
  $('pfCancel').onclick = resetForm;
  $('ptable').addEventListener('click', e => {
    const d = e.target.dataset;
    if (d.d) { Sim.procs = Sim.procs.filter(p => p.id !== +d.d); if (editing === +d.d) resetForm(); changed(); }
    if (d.e) {
      const p = Sim.procs.find(x => x.id === +d.e); editing = p.id;
      $('fName').value = p.name; $('fAt').value = p.arrival; $('fBt').value = p.burst; $('fPr').value = p.priority;
      $('pfSubmit').textContent = 'Save ' + p.pid; $('pfCancel').hidden = false; $('fName').focus();
    }
  });
  $('bSample').onclick = () => { resetForm(); loadSample(); changed(); };
  $('bClear').onclick = () => { if (confirm('Remove all processes?')) { resetForm(); Sim.procs = []; nextId = 1; changed(); } };

  $('algo').onchange = e => { Sim.algo = e.target.value; changed(); };
  $('quantum').onchange = e => { Sim.quantum = Math.max(1, parseInt(e.target.value, 10) || 1); e.target.value = Sim.quantum; changed(); };
  $('speed').oninput = e => Sim.setSpeed(+e.target.value);
  $('bStart').onclick = () => Sim.start(); $('bPause').onclick = () => Sim.pause(); $('bResume').onclick = () => Sim.resume();
  $('bStep').onclick = () => Sim.step(); $('bReset').onclick = () => Sim.reset(); $('bAll').onclick = () => Sim.runAll();

  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.procs)) { Sim.procs = d.procs; nextId = d.nextId || 1; Sim.algo = Scheduler.NAMES[d.algo] ? d.algo : 'fcfs'; Sim.quantum = d.quantum || 2; }
    else loadSample();
  } catch (_) { loadSample(); }
  $('algo').innerHTML = Object.entries(Scheduler.NAMES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  $('algo').value = Sim.algo; $('quantum').value = Sim.quantum;
  Sim.log = [{ time: 0, type: 'reset', msg: 'QuantumOS initialized' }];
  window.addEventListener('hashchange', route); route();
})();
