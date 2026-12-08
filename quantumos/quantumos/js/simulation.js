/* Simulation state + controls. Steps through the precomputed schedule one time unit at a time. */
const Sim = {
  procs: [], algo: 'fcfs', quantum: 2, speed: 3, sched: null, pos: 0, started: false,
  timer: null, log: [], logIdx: 0, onChange() {},
  get finished() { return this.started && this.pos >= this.sched.total; },
  get running() { return this.timer !== null; },
  begin() {
    if (!this.procs.length) return false;
    if (!this.started) { this.sched = Scheduler.run(this.procs, this.algo, this.quantum); this.started = true; this.flush(); }
    return true;
  },
  flush() {
    const ev = this.sched.events;
    while (this.logIdx < ev.length && ev[this.logIdx].time <= this.pos) this.log.push(ev[this.logIdx++]);
  },
  start() { if (this.finished) this.reset(); if (this.begin()) { this.resume(); this.onChange(); } },
  resume() {
    if (!this.started || this.finished || this.running) return;
    this.timer = setInterval(() => this.step(), 1050 - this.speed * 200); this.onChange();
  },
  pause() { clearInterval(this.timer); this.timer = null; this.onChange(); },
  step() {
    if (!this.begin()) return;
    if (this.pos < this.sched.total) { this.pos++; this.flush(); }
    if (this.finished) { clearInterval(this.timer); this.timer = null; }
    this.onChange();
  },
  runAll() {
    if (!this.begin()) return;
    clearInterval(this.timer); this.timer = null;
    this.pos = this.sched.total; this.flush(); this.onChange();
  },
  setSpeed(v) { this.speed = v; if (this.running) { clearInterval(this.timer); this.timer = null; this.resume(); } },
  reset() {
    clearInterval(this.timer); this.timer = null;
    Object.assign(this, { pos: 0, started: false, sched: null, logIdx: 0,
      log: [{ time: 0, type: 'reset', msg: 'Simulation reset to initial state' }] });
    this.onChange();
  },
  info(p) {
    if (!this.started) return { state: 'New', rem: p.burst };
    const tl = this.sched.timeline; let ex = 0;
    for (let i = 0; i < this.pos; i++) if (tl[i] === p.pid) ex++;
    const rem = p.burst - ex;
    const state = rem === 0 ? 'Terminated' : (this.pos < tl.length && tl[this.pos] === p.pid) ? 'Running'
      : p.arrival <= this.pos ? 'Ready' : 'New';
    return { state, rem };
  },
  current() { return this.started && this.pos < this.sched.total ? this.sched.timeline[this.pos] : null; },
  ready() { return this.started && this.pos < this.sched.total ? this.sched.snaps[this.pos] : []; }
};
