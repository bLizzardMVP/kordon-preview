/* Общие данные и механика: экран карты, переходы, степпер, бегущие цифры */
window.PB = (() => {
  const MAPS = [
    { id: 'armory', name: 'Арсенал', sub: 'Буря · событие', price: 2699, goal: 6000000, img: 'img/armory.webp', th: 'img/armory-s.webp', real: true },
    { id: 'tv', name: 'Телецентр', sub: 'Ценные комнаты и сейфы', price: 1990, goal: 3500000, img: 'img/tv.webp', th: 'img/tv-s.webp' },
    { id: 'north', name: 'Нортридж', sub: 'Город и высокий риск', price: 2290, goal: 4500000, img: 'img/north.webp', th: 'img/north-s.webp' },
    { id: 'valley', name: 'Долина', sub: 'Лут, ключи и кейсы', price: 1490, goal: 2500000, img: 'img/valley.webp', th: 'img/valley-s.webp' },
    { id: 'farm', name: 'Ферма', sub: 'Спокойный фарм', price: 990, goal: 1500000, img: 'img/farm.webp', th: 'img/farm-s.webp' }
  ];
  const fmt = n => new Intl.NumberFormat('ru-RU').format(n);
  const short = n => n >= 1e6 ? (n / 1e6).toLocaleString('ru-RU') + ' млн' : fmt(n);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EO = 'cubic-bezier(.23,1,.32,1)', ED = 'cubic-bezier(.32,.72,0,1)';
  const ic = {
    x: '<path d="M6 6l12 12M18 6L6 18"/>', down: '<path d="M6 9l6 6 6-6"/>', back: '<path d="M15 5l-7 7 7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    team: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.8-3.2 3.2-5 6-5s5.2 1.8 6 5"/><path d="M16 4.5a3 3 0 010 6M18 14c1.6.6 2.6 2.4 3 5"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="3"/><path d="M8 10V7.5a4 4 0 018 0V10"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    list: '<rect x="5" y="3.5" width="14" height="17" rx="3"/><path d="M9 9h6M9 13h6M9 17h3"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'
  };
  const svg = (n, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic[n]}</svg>`;
  const tg = () => `<div class="tg" aria-hidden="true">${svg('x')}<span class="t">Kordon</span>${svg('down')}<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></div>`;
  const tabs = (glass) => `<nav class="tabs${glass ? ' glass' : ''}" aria-label="Разделы"><button aria-current="page">${svg('home', 1.8)}Главная</button><button>${svg('grid', 1.8)}Каталог</button><button>${svg('list', 1.8)}Заказы</button><button>${svg('user', 1.8)}Профиль</button></nav>`;
  const tick = (el, to, suf = '', ms = 600) => {
    if (reduce) { el.textContent = fmt(to) + suf; return; }
    const from = +(el.dataset.v || 0), t0 = performance.now(); el.dataset.v = to;
    const f = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 4); el.textContent = fmt(Math.round(from + (to - from) * e)) + suf; if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  };
  let app, dt, cur, n = 1, src = null, mode = 'expand', opts = {};
  const detailHTML = () => `<section class="dt" id="dt" role="dialog" aria-modal="true" aria-labelledby="dtt">
    <div class="dt-scroll"><div class="dt-art"><img alt="" id="dti"></div>
    <div class="dt-body"><h2 class="dt-title" id="dtt"></h2><p class="dt-sub" id="dts"></p>
    <div class="dt-price"><span class="big num" id="dtp"></span><small>за рейд</small></div>
    <ul class="dt-facts"><li>${svg('target', 1.8)}<span id="dtg"></span></li><li>${svg('team', 1.8)}<span>Отряд из 3 опытных игроков идёт с тобой. Ты ждёшь в безопасной точке.</span></li><li>${svg('lock', 1.8)}<span>Деньги заморожены, пока ты не подтвердишь вынос. Аккаунт и пароль не нужны.</span></li></ul>
    <div class="dt-row"><span>Рейдов</span><div class="step"><button id="dm" aria-label="Меньше">${svg('minus')}</button><div class="v num" id="dv" aria-live="polite"><span>1</span></div><button id="dpl" aria-label="Больше">${svg('plus')}</button></div></div>
    <p class="dt-note">Цены, кроме «Арсенал: Буря», — примеры для макета. Кадры локаций из игры.</p></div></div>
    <button class="dt-back" id="dtb" aria-label="Назад">${svg('back', 2.2)}</button>
    <div class="dt-bar"><button class="dt-cta" id="dtc"></button></div></section>`;
  const setCTA = () => { document.getElementById('dtc').textContent = `Заказать за ${fmt(cur.price * n)} ₽`; tick(document.getElementById('dtp'), cur.price * n, ' ₽', 380); };
  const setN = (v, dir) => {
    n = Math.max(1, Math.min(5, v)); const box = document.getElementById('dv'); const old = box.firstElementChild; const nu = document.createElement('span'); nu.textContent = n; box.appendChild(nu);
    if (!reduce && old) { old.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${dir > 0 ? -70 : 70}%)`, opacity: 0 }], { duration: 220, easing: EO, fill: 'forwards' }).onfinish = () => old.remove(); nu.animate([{ transform: `translateY(${dir > 0 ? 70 : -70}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: EO }); } else if (old) old.remove();
    document.getElementById('dm').disabled = n <= 1; document.getElementById('dpl').disabled = n >= 5; setCTA();
  };
  const rel = el => { const a = dt.getBoundingClientRect(), r = el.getBoundingClientRect(); return { t: r.top - a.top, l: r.left - a.left, w: r.width, h: r.height, r: a, b: a.height - (r.bottom - a.top), rt: a.width - (r.right - a.left) }; };
  const parts = () => [dt.querySelector('.dt-body'), dt.querySelector('.dt-bar'), dt.querySelector('.dt-back')];
  const ANIM = {
    expand(open) { // карточка раскрывается в экран (App Store)
      const r = rel(src), rad = getComputedStyle(src).borderRadius || '24px';
      const a = `inset(${r.t}px ${r.rt}px ${r.b}px ${r.l}px round ${rad})`, b = 'inset(0px 0px 0px 0px round 0px)';
      const img = dt.querySelector('.dt-art img');
      const k = [{ clipPath: a }, { clipPath: b }]; const d = open ? 560 : 460;
      const an = dt.animate(open ? k : k.reverse(), { duration: d, easing: ED, fill: 'forwards' });
      img.animate(open ? [{ transform: 'scale(1.12)' }, { transform: 'none' }] : [{ transform: 'none' }, { transform: 'scale(1.12)' }], { duration: d, easing: ED, fill: 'forwards' });
      parts().forEach((p, i) => p.animate(open ? [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 1 }, { opacity: 0 }], { duration: open ? 420 : 160, delay: open ? 140 + i * 40 : 0, easing: EO, fill: 'both' }));
      return an;
    },
    colorize(open) { const an = ANIM.expand(open); const img = dt.querySelector('.dt-art img'); img.animate(open ? [{ filter: 'grayscale(1) brightness(.8)' }, { filter: 'none' }] : [{ filter: 'none' }, { filter: 'grayscale(1) brightness(.8)' }], { duration: open ? 900 : 300, delay: open ? 120 : 0, easing: EO, fill: 'forwards' }); return an; },
    zoom(open) { // арт перелетает из миниатюры в шапку
      const r = rel(src), art = dt.querySelector('.dt-art'); const ar = art.getBoundingClientRect(); const sx = r.w / ar.width, sy = r.h / ar.height;
      const from = { transform: `translate(${r.l}px,${r.t}px) scale(${sx},${sy})`, borderRadius: (opts.rad || 18) / Math.min(sx, sy) + 'px' }, to = { transform: 'none', borderRadius: '0px' };
      art.style.transformOrigin = '0 0';
      dt.animate(open ? [{ background: 'rgba(0,0,0,0)' }, { background: '#000' }] : [{ background: '#000' }, { background: 'rgba(0,0,0,0)' }], { duration: open ? 400 : 300, easing: EO, fill: 'forwards' });
      parts().forEach((p, i) => p.animate(open ? [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 1 }, { opacity: 0 }], { duration: open ? 460 : 150, delay: open ? 180 + i * 50 : 0, easing: EO, fill: 'both' }));
      return art.animate(open ? [from, to] : [to, from], { duration: open ? 600 : 480, easing: ED, fill: 'forwards' });
    },
    push(open) { // экран въезжает справа, каталог уходит в глубину
      const home = app.querySelector('.home');
      home.animate(open ? [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-28%)', opacity: .35 }] : [{ transform: 'translateX(-28%)', opacity: .35 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: ED, fill: 'forwards' });
      return dt.animate(open ? [{ transform: 'translateX(100%)' }, { transform: 'none' }] : [{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: open ? 520 : 420, easing: ED, fill: 'forwards' });
    },
    circle(open) { // раскрытие кругом от точки касания
      const r = rel(src); const x = r.l + r.w / 2, y = r.t + r.h / 2;
      const k = [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(150% at ${x}px ${y}px)` }];
      if (open) parts().forEach((p, i) => p.animate([{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 220 + i * 40, easing: EO, fill: 'both' }));
      return dt.animate(open ? k : k.reverse(), { duration: open ? 700 : 480, easing: ED, fill: 'forwards' });
    },
    sheet(open) { // шторка поднимается, арт проявляется
      const art = dt.querySelector('.dt-art'), body = dt.querySelector('.dt-body');
      art.animate(open ? [{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 1 }, { opacity: 0 }], { duration: open ? 700 : 300, easing: EO, fill: 'forwards' });
      [body, dt.querySelector('.dt-bar')].forEach(p => p.animate(open ? [{ transform: 'translateY(70vh)' }, { transform: 'none' }] : [{ transform: 'none' }, { transform: 'translateY(70vh)' }], { duration: open ? 560 : 420, easing: ED, fill: 'forwards' }));
      return dt.animate(open ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], { duration: open ? 260 : 380, easing: EO, fill: 'forwards' });
    }
  };
  const open = (id, el, m) => {
    cur = MAPS.find(x => x.id === id); src = el; mode = m || mode; n = 1;
    document.getElementById('dti').src = cur.img; document.getElementById('dtt').textContent = cur.real ? 'Арсенал: Буря' : cur.name;
    document.getElementById('dts').textContent = cur.real ? 'Событие · вынос от 6 млн коэнов и весь лут карты' : cur.sub;
    document.getElementById('dtg').textContent = `Цель на рейд: от ${short(cur.goal)} коэнов и весь лут с карты`;
    document.getElementById('dv').innerHTML = '<span>1</span>'; document.getElementById('dm').disabled = true; document.getElementById('dpl').disabled = false;
    const p = document.getElementById('dtp'); p.dataset.v = cur.price; p.textContent = fmt(cur.price) + ' ₽'; document.getElementById('dtc').textContent = `Заказать за ${fmt(cur.price)} ₽`;
    dt.querySelector('.dt-scroll').scrollTop = 0; dt.classList.add('on'); if (opts.hideSrc && el) el.style.visibility = 'hidden';
    if (reduce) { dt.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1 }); return; }
    ANIM[mode](true); setTimeout(() => document.getElementById('dtb').focus({ preventScroll: true }), 600);
  };
  const close = () => {
    const done = () => { dt.classList.remove('on'); dt.getAnimations({ subtree: true }).forEach(a => a.cancel()); app.querySelector('.home').getAnimations().forEach(a => a.cancel()); if (src) src.style.visibility = ''; };
    if (reduce) return done();
    dt.getAnimations({ subtree: true }).forEach(a => a.cancel());
    const an = ANIM[mode](false); an.onfinish = done;
  };
  const init = (o = {}) => {
    opts = o; app = document.getElementById('app'); app.insertAdjacentHTML('afterbegin', tg()); app.insertAdjacentHTML('beforeend', tabs(o.glass) + detailHTML()); dt = document.getElementById('dt');
    document.getElementById('dtb').addEventListener('click', close);
    document.getElementById('dm').addEventListener('click', () => setN(n - 1, -1)); document.getElementById('dpl').addEventListener('click', () => setN(n + 1, 1));
    app.addEventListener('click', e => { const b = e.target.closest('[data-map]'); if (b) open(b.dataset.map, b.querySelector('[data-src]') || b.closest('[data-src]') || b, b.dataset.mode || o.mode); });
    document.querySelectorAll('[data-tick]').forEach((el, i) => setTimeout(() => tick(el, +el.dataset.tick, el.dataset.suf || '', 700), 200 + i * 80));
  };
  return { MAPS, fmt, short, svg, tick, init, open, close, reduce };
})();
