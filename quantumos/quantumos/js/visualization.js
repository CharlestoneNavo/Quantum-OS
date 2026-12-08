/* Gantt chart, CPU activity strip, utilization ring. */
const Viz = {
  COLORS: ['#8b5cf6', '#22d3ee', '#f472b6', '#fbbf24', '#34d399', '#60a5fa', '#fb7185', '#a3e635', '#f97316', '#c084fc'],
  color(pid) { return pid ? this.COLORS[(parseInt(pid.slice(1), 10) - 1) % this.COLORS.length] : null; },
  gantt(el) {
    if (!Sim.started) { el.innerHTML = '<p class="muted">The timeline is empty. Press Start or Step to run the schedule.</p>'; return; }
    const U = 38; let h = '<div class="gantt">';
    for (const s of Sim.sched.segments) {
      if (s.start >= Sim.pos) break;
      const e = Math.min(s.end, Sim.pos), c = this.color(s.pid);
      h += `<div class="seg"><div class="blk${s.pid ? '' : ' idle'}" style="width:${(e - s.start) * U}px;${c ? `background:${c}` : ''}">${s.pid || 'IDLE'}</div><small>${s.start}–${e}</small></div>`;
    }
    el.innerHTML = h + '</div>'; el.scrollLeft = el.scrollWidth;
  },
  strip(el) {
    if (!Sim.started) { el.innerHTML = '<span class="muted">No CPU activity yet.</span>'; return; }
    const from = Math.max(0, Sim.pos - 40); let h = '';
    for (let i = from; i < Sim.pos; i++) {
      const pid = Sim.sched.timeline[i];
      h += `<i title="t=${i}: ${pid || 'idle'}" style="height:${pid ? 100 : 12}%;background:${this.color(pid) || '#3b4270'}"></i>`;
    }
    el.innerHTML = h || '<span class="muted">No CPU activity yet.</span>';
  },
  ring(el, pct) { el.style.background = `conic-gradient(var(--cyan) ${pct * 3.6}deg, #1b2250 0)`; el.dataset.v = pct.toFixed(0) + '%'; }
};
