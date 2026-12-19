// KelasMU — komponen Sakuga untuk LMS SMK Mamba'ul Ulum.
// Dimuat setelah core.js (window.SakugaFX). Kontrol tetap tombol/sakelar biasa; efek hanya menghias.
(() => {
const fx = window.SakugaFX;
if (!fx) return;
const { Spring, at, squashy, burst, ticks, puff, sfx, hollow, later, kira, shards, wob, P } = fx;

// Palet sekolah: tinta logo + oranye bintang + abu perisai.
Object.assign(P, { fill: '#ffffff', shade: '#d1d3d4', shadeDeep: '#a7a9ac', line: '#231f20', accent: '#f7941d', ink: '#231f20', sfx: ['#231f20', '#ffffff'] });
const r = document.documentElement.style;
for (const [k, v] of Object.entries({ '--sk-ink': '#231f20', '--sk-soft': '#bcbec0', '--sk-pri': '#f7941d', '--sk-acc': '#f7941d', '--sk-dim': '#7a7778', '--sk-track': '#d1d3d4', '--sk-bw': '2.5px', '--sk-r': '12px' })) r.setProperty(k, v);

const WORDS = new Set(['don', 'pon', 'kachi', 'shu']);

// <sk-submit word="don" variant="primary|green|light" busy> Label </sk-submit>
// Tombol kirim yang ikut form (form-associated). Ketukan: tekan → hit (burst + kata) → asap → settle.
class SkSubmit extends fx.Base {
  static delegates = true;
  static formAssociated = true;
  static get observedAttributes() { return ['busy']; }
  static css = `
    :host{display:inline-block}
    button{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:10px 20px;border:2.5px solid var(--sk-ink);border-radius:12px;background:#f7941d;color:#231f20;font-weight:800;font-size:15px;letter-spacing:.01em;box-shadow:3px 3px 0 var(--sk-ink);cursor:pointer;transform-origin:50% 100%;width:100%}
    :host([variant=green]) button{background:#00a651;color:#fff}
    :host([variant=light]) button{background:#fff}
    :host([block]){display:block}
    /* Lapisan belakang selebar layar (bukan +200px di tiap sisi) agar tombol dekat tepi tidak membuat halaman melebar */
    canvas.back{position:fixed;left:0;top:0;width:100vw;height:100vh}
    button:active{box-shadow:0 0 0 var(--sk-ink)}
    button[disabled]{cursor:progress;opacity:.75}
    .spin{display:none;width:14px;height:14px;border:2.5px solid currentColor;border-right-color:transparent;border-radius:50%;animation:s .7s linear infinite}
    button[disabled] .spin{display:inline-block}
    @keyframes s{to{transform:rotate(1turn)}}
    @media (prefers-reduced-motion: reduce){.spin{animation:none}}`;
  render() { return '<button type="button" part="button"><span class="spin" aria-hidden="true"></span><slot></slot></button>'; }
  setup() {
    const b = this.b = this.$('button');
    this.press = squashy(b, { low: 0.82, wide: 0.4 });
    this.back = this.backLayer();
    b.addEventListener('click', () => this.fire());
    // Enter di kolom isian tetap mengirim form (form-associated element bukan tombol submit bawaan).
    this.onKey = (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      const t = e.target;
      if (t.tagName === 'INPUT' && !['checkbox', 'radio', 'file', 'button', 'submit'].includes(t.type)) { e.preventDefault(); this.fire(); }
    };
    this.internals.form?.addEventListener('keydown', this.onKey);
    this.sync();
  }
  attributeChangedCallback() { this.sync(); }
  sync() { if (this.b) { const busy = this.hasAttribute('busy'); this.b.disabled = busy; this.b.setAttribute('aria-busy', String(busy)); } }
  fire() {
    const form = this.internals.form;
    if (!form || this.hasAttribute('busy')) return;
    const c = at(this.b);
    if (!form.checkValidity()) {
      form.reportValidity();
      this.press.tilt.v = 900;                                  // geleng: tidak bisa
      wob(c.x + c.w / 2 + 14, c.y - 8, { life: 0.4 });
      return;
    }
    const w = WORDS.has(this.getAttribute('word')) ? this.getAttribute('word') : 'don';
    this.press.pop.x = 1.12;                                    // hit
    burst(c.x, c.y, { r: Math.min(70, c.w * 0.55), life: 0.34, layer: this.back });
    ticks(c.x, c.y - c.h * 0.4, { dir: -Math.PI / 2, n: 6, r: c.h * 0.6, len: 14, fan: 0.9, life: 0.45 });
    // Kata efek di sisi yang lapang (kanan tombol bila muat), agar tidak menutupi isian form.
    const right = innerWidth - (c.x - scrollX + c.w / 2) > 150;
    sfx(w, right ? c.x + c.w / 2 + 70 : c.x + c.w * 0.3, right ? c.y - c.h * 0.35 : c.y - c.h * 1.1, { size: 80, ...hollow() });
    later(110, () => puff(c.x - c.w * 0.4, c.y + c.h * 0.2, { size: 7, n: 3, vx: -14, vy: -10 }));  // follow-through
    form.requestSubmit();                                       // status nyata berubah sekarang juga
  }
  frame(dt) { this.press.step(dt); }
}
fx.define('sk-submit', SkSubmit);

// <sk-check checked label="Tandai selesai"> — sakelar yang mengirim form-nya saat diubah.
class SkCheck extends fx.Base {
  static delegates = true;
  static formAssociated = true;
  static css = `
    button{display:inline-flex;align-items:center;gap:10px;min-height:40px;padding:6px 14px 6px 6px;border:2.5px solid var(--sk-ink);border-radius:999px;background:#fff;font-weight:700;cursor:pointer;box-shadow:3px 3px 0 var(--sk-soft)}
    .box{display:grid;place-items:center;width:28px;height:28px;border:2.5px solid var(--sk-ink);border-radius:50%;background:#fff;transform:scale(var(--s,1))}
    svg{width:16px;height:16px;fill:none;stroke:#fff;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round;opacity:0}
    button[aria-checked=true] .box{background:#00a651}
    button[aria-checked=true] svg{opacity:1}`;
  render() {
    const label = fx.esc(this.getAttribute('label') || 'Tandai selesai');
    return `<button type="button" role="switch" aria-checked="false"><span class="box"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span>${label}</span></button>`;
  }
  setup() {
    const b = this.b = this.$('button');
    this.press = squashy(b, { low: 0.88, wide: 0.25 });
    this.pop = new Spring(1, 520, 12);
    b.setAttribute('aria-checked', String(this.hasAttribute('checked')));
    this.internals.setFormValue(this.hasAttribute('checked') ? 'on' : 'off');
    b.addEventListener('click', () => {
      const on = b.getAttribute('aria-checked') !== 'true';
      b.setAttribute('aria-checked', String(on));
      this.internals.setFormValue(on ? 'on' : 'off');
      const box = this.$('.box'), c = at(box);
      if (on) {
        this.pop.x = 0.4;
        kira(c.x + 14, c.y - 14, { r: 11 });
        shards(c.x, c.y - 6, { n: 5, size: 4, speed: 140, life: 0.4, arc: Math.PI * 0.6 });
        const bb = at(b);
        sfx('kachi', bb.x + bb.w / 2 + 56, bb.y - 6, { size: 58, ...hollow() });
      } else {
        puff(c.x, c.y, { size: 6, n: 3, life: 0.35 });                       // membatalkan itu tenang
      }
      this.dispatchEvent(new Event('change', { bubbles: true }));
      this.internals.form?.requestSubmit();
    });
  }
  frame(dt) { this.press.step(dt); this.$('.box').style.setProperty('--s', Math.max(0, this.pop.step(dt)).toFixed(3)); }
}
fx.define('sk-check', SkCheck);
})();
