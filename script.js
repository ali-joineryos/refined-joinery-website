/* Refined Joinery — interactions, v2 */

(() => {
  'use strict';

  const docEl = document.documentElement;
  docEl.classList.remove('no-js');
  docEl.classList.add('js');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  // Smooth-scroll + pinned gallery only on capable desktop setups
  const enhanced = !reduced && finePointer && innerWidth > 900;
  if (enhanced) docEl.classList.add('enhanced');

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  /* ---------- footer year + Sydney clock ---------- */
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const sydTime = document.getElementById('sydTime');
  if (sydTime) {
    const fmt = new Intl.DateTimeFormat('en-AU', {
      timeZone: 'Australia/Sydney', hour: '2-digit', minute: '2-digit', hour12: false
    });
    const tick = () => { sydTime.textContent = fmt.format(new Date()) + ' AEST'; };
    tick();
    setInterval(tick, 30000);
  }

  /* ---------- text splitting ---------- */
  // hero chars
  document.querySelectorAll('[data-chars]').forEach((el) => {
    const text = el.textContent;
    el.textContent = '';
    [...text].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.style.setProperty('--ci', i);
      s.textContent = c;
      el.appendChild(s);
    });
  });

  // manifesto words (preserves <em> tints)
  function splitWords(el) {
    [...el.childNodes].forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const s = document.createElement('span');
          s.className = 'w';
          s.textContent = part;
          frag.appendChild(s);
        });
        el.replaceChild(frag, node);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        splitWords(node);
      }
    });
  }
  const manifesto = document.getElementById('manifesto');
  let maniWords = [];
  if (manifesto && !reduced) {
    splitWords(manifesto);
    maniWords = [...manifesto.querySelectorAll('.w')];
  }

  /* ---------- preloader ---------- */
  const loader = document.getElementById('loader');
  const veil = document.getElementById('veil');
  const loaderNum = document.getElementById('loaderNum');
  const loaderBar = document.getElementById('loaderBar');

  const finishLoad = () => {
    if (docEl.classList.contains('is-loaded')) return;
    docEl.classList.add('is-loaded');
    setTimeout(() => { loader && loader.remove(); veil && veil.remove(); }, 1400);
  };

  if (reduced || !loader) {
    finishLoad();
  } else {
    const D = 1500;
    const t0 = performance.now();
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const step = (now) => {
      const p = clamp((now - t0) / D, 0, 1);
      const v = Math.round(easeOut(p) * 100);
      if (loaderNum) loaderNum.textContent = v;
      if (loaderBar) loaderBar.style.width = v + '%';
      if (p < 1) requestAnimationFrame(step);
      else setTimeout(finishLoad, 180);
    };
    requestAnimationFrame(step);
    setTimeout(finishLoad, 5000); // safety net
  }

  /* ---------- smooth scroll core ---------- */
  const scroller = document.getElementById('scroller');
  const S = { cur: window.scrollY, tgt: window.scrollY, vel: 0 };
  const getScroll = () => (enhanced ? S.cur : window.scrollY);

  if (enhanced && scroller) {
    const setBodyHeight = () => {
      document.body.style.height = scroller.scrollHeight + 'px';
    };
    new ResizeObserver(setBodyHeight).observe(scroller);
    setBodyHeight();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(setBodyHeight);
  }

  /* ---------- nav state ---------- */
  const nav = document.getElementById('nav');

  /* ---------- hero parallax ---------- */
  const heroInner = document.getElementById('heroInner');

  /* ---------- marquee velocity skew ---------- */
  const marquee = document.getElementById('marquee');
  let skew = 0;

  /* ---------- work: pinned horizontal gallery ---------- */
  const work = document.getElementById('work');
  const workPin = document.getElementById('workPin');
  const workTrack = document.getElementById('workTrack');
  const panels = [...document.querySelectorAll('.panel')];
  const tones = panels.map((p) => p.querySelector('.panel__tone')).filter(Boolean);
  let workDist = 0;

  const sizeWork = () => {
    if (!enhanced || !work || !workTrack) return;
    workDist = Math.max(0, workTrack.scrollWidth - innerWidth);
    work.style.height = innerHeight + workDist + 'px';
  };
  sizeWork();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeWork);

  let resizeT;
  addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(sizeWork, 150);
  });

  /* ---------- cursor ---------- */
  const dot = document.getElementById('cursorDot');
  const ring = document.getElementById('cursorRing');
  const cur = { x: -100, y: -100, dx: -100, dy: -100, rx: -100, ry: -100 };
  const cursorActive = finePointer && dot && ring;

  if (cursorActive) {
    document.addEventListener('mousemove', (e) => {
      cur.x = e.clientX; cur.y = e.clientY;
      document.body.classList.add('cursor-on');
    });
    document.addEventListener('mouseleave', () => document.body.classList.remove('cursor-on'));
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest('a, button, .panel')) ring.classList.add('grow');
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest('a, button, .panel')) ring.classList.remove('grow');
    });
  }

  /* ---------- hover plate (craft rows) ---------- */
  const plate = document.getElementById('plate');
  const plateLabel = document.getElementById('plateLabel');
  const craftList = document.getElementById('craftList');
  const plt = { x: 0, y: 0, tx: 0, ty: 0 };

  if (enhanced && plate && craftList) {
    craftList.addEventListener('mousemove', (e) => { plt.tx = e.clientX; plt.ty = e.clientY; });
    craftList.querySelectorAll('.craft__row').forEach((row) => {
      row.addEventListener('mouseenter', () => {
        plate.dataset.tone = row.dataset.tone || 'a';
        plate.querySelector('.plate__tone').className = 'plate__tone';
        plate.setAttribute('data-tone', row.dataset.tone || 'a');
        if (plateLabel) plateLabel.textContent = row.dataset.plate || '';
        plate.classList.add('show');
      });
    });
    craftList.addEventListener('mouseleave', () => plate.classList.remove('show'));
  }

  /* ---------- the single rAF loop ---------- */
  const raf = () => {
    S.tgt = window.scrollY;
    const prev = S.cur;
    S.cur = enhanced ? lerp(S.cur, S.tgt, 0.085) : S.tgt;
    if (Math.abs(S.cur - S.tgt) < 0.05) S.cur = S.tgt;
    S.vel = S.cur - prev;

    if (enhanced && scroller) {
      scroller.style.transform = `translate3d(0, ${-S.cur}px, 0)`;
    }

    // nav
    if (nav) nav.classList.toggle('scrolled', getScroll() > 60);

    // hero parallax + fade
    if (enhanced && heroInner) {
      const sc = S.cur;
      if (sc < innerHeight * 1.2) {
        heroInner.style.transform = `translate3d(0, ${sc * 0.28}px, 0)`;
        heroInner.style.opacity = clamp(1 - sc / (innerHeight * 0.9), 0, 1);
      }
    }

    // marquee skew with scroll velocity
    if (marquee) {
      skew = lerp(skew, clamp(S.vel * 0.12, -5, 5), 0.12);
      marquee.style.transform = `skewX(${skew.toFixed(3)}deg)`;
    }

    // manifesto word fill
    if (maniWords.length) {
      const r = manifesto.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) {
        const p = clamp((innerHeight * 0.85 - r.top) / (innerHeight * 0.55 + r.height * 0.35), 0, 1);
        const n = maniWords.length;
        maniWords.forEach((w, i) => {
          w.style.opacity = (0.14 + 0.86 * clamp(p * n - i, 0, 1)).toFixed(3);
        });
      }
    }

    // pinned horizontal work gallery
    if (enhanced && work && workPin && workTrack && workDist > 0) {
      const r = work.getBoundingClientRect();
      const ty = clamp(-r.top, 0, workDist);
      workPin.style.transform = `translate3d(0, ${ty}px, 0)`;
      workTrack.style.transform = `translate3d(${-ty}px, 0, 0)`;
      // subtle parallax inside each panel
      tones.forEach((tone) => {
        const pr = tone.parentElement.getBoundingClientRect();
        if (pr.right < 0 || pr.left > innerWidth) return;
        tone.style.transform = `translate3d(${((pr.left + pr.width / 2) - innerWidth / 2) * -0.05}px, 0, 0)`;
      });
    }

    // cursor
    if (cursorActive) {
      cur.dx = lerp(cur.dx, cur.x, 0.55);
      cur.dy = lerp(cur.dy, cur.y, 0.55);
      cur.rx = lerp(cur.rx, cur.x, 0.16);
      cur.ry = lerp(cur.ry, cur.y, 0.16);
      dot.style.transform = `translate(${cur.dx - 3}px, ${cur.dy - 3}px)`;
      ring.style.transform = `translate(${cur.rx - ring.offsetWidth / 2}px, ${cur.ry - ring.offsetHeight / 2}px)`;
    }

    // plate follow
    if (enhanced && plate && plate.classList.contains('show')) {
      plt.x = lerp(plt.x, plt.tx, 0.14);
      plt.y = lerp(plt.y, plt.ty, 0.14);
      plate.style.left = plt.x + 'px';
      plate.style.top = plt.y + 'px';
      plate.style.transform = `translate(-50%, -50%) scale(1) rotate(${clamp((plt.tx - plt.x) * 0.05, -6, 6)}deg)`;
    }

    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));

  /* ---------- stat counters ---------- */
  const counters = document.querySelectorAll('.stat__num[data-count]');
  const cio = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      cio.unobserve(entry.target);
      const el = entry.target;
      const target = parseInt(el.dataset.count, 10);
      if (reduced) { el.textContent = target; return; }
      const t0 = performance.now();
      const D = 1600;
      const step = (now) => {
        const p = clamp((now - t0) / D, 0, 1);
        el.textContent = Math.round((1 - Math.pow(1 - p, 3)) * target);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.5 });
  counters.forEach((el) => cio.observe(el));

  /* ---------- quotes rotator ---------- */
  const quotes = [...document.querySelectorAll('.quote')];
  const dotsWrap = document.getElementById('quoteDots');
  if (quotes.length > 1 && dotsWrap) {
    let qi = 0, qTimer;
    const dots = quotes.map((_, i) => {
      const b = document.createElement('button');
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', `Testimonial ${i + 1}`);
      b.addEventListener('click', () => { show(i); restart(); });
      dotsWrap.appendChild(b);
      return b;
    });
    const show = (i) => {
      qi = i;
      quotes.forEach((q, j) => q.classList.toggle('is-active', j === i));
      dots.forEach((d, j) => d.classList.toggle('on', j === i));
    };
    const restart = () => {
      clearInterval(qTimer);
      if (!reduced) qTimer = setInterval(() => show((qi + 1) % quotes.length), 7000);
    };
    show(0);
    restart();
  }

  /* ---------- mobile menu ---------- */
  const burger = document.getElementById('burger');
  const menu = document.getElementById('menu');
  const setMenu = (open) => {
    docEl.classList.toggle('menu-open', open);
    if (burger) {
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    if (menu) menu.setAttribute('aria-hidden', String(!open));
  };
  if (burger) burger.addEventListener('click', () => setMenu(!docEl.classList.contains('menu-open')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- anchor scrolling ---------- */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      setMenu(false);
      const top = Math.max(0, target.getBoundingClientRect().top + getScroll() - (id === '#top' ? 0 : 70));
      window.scrollTo({ top, behavior: enhanced ? 'auto' : 'smooth' });
    });
  });

  /* ---------- magnetic buttons ---------- */
  if (finePointer && !reduced) {
    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        btn.style.transform = `translate(${x * 0.22}px, ${y * 0.35}px)`;
      });
      btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
    });
  }
})();


// ---------- Enquiry form submission ----------
(() => {
  const form = document.getElementById('enquiryForm');
  if (!form) return;
  const statusEl = document.getElementById('enquiryStatus');
  const submitBtn = form.querySelector('button[type="submit"]');
  const btnText = submitBtn ? submitBtn.querySelector('span') : null;
  const origLabel = btnText ? btnText.textContent : 'Send enquiry';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!statusEl || !submitBtn) return;
    statusEl.textContent = '';
    statusEl.className = 'enquiry-form__status';
    submitBtn.disabled = true;
    if (btnText) btnText.textContent = 'Sending...';

    const fd = new FormData(form);
    const payload = {
      name: (fd.get('name') || '').toString().trim(),
      email: (fd.get('email') || '').toString().trim(),
      phone: (fd.get('phone') || '').toString().trim(),
      role: (fd.get('role') || '').toString().trim(),
      suburb: (fd.get('suburb') || '').toString().trim(),
      brief: (fd.get('brief') || '').toString().trim(),
      company_website: (fd.get('company_website') || '').toString().trim()
    };

    try {
      const resp = await fetch('https://rj-enquiries.sites.tab.bot/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Could not send enquiry right now.');
      }
      form.reset();
      statusEl.textContent = "Thank you. Your enquiry is in — our studio will be in touch shortly.";
      statusEl.classList.add('enquiry-form__status--ok');
    } catch (err) {
      statusEl.textContent = (err && err.message) ? err.message : 'Could not send right now. Please email hello@refinedjoinery.com.au directly.';
      statusEl.classList.add('enquiry-form__status--err');
    } finally {
      submitBtn.disabled = false;
      if (btnText) btnText.textContent = origLabel;
    }
  });
})();
