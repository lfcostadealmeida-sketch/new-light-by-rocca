/* =============================================
   NEW LIGHT by ROCCA — Main JS
   ============================================= */

// NAV SCROLL EFFECT
const nav = document.querySelector('.nav');
if (nav) {
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 40);
  });
}

// NAV MOBILE TOGGLE
const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');
if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => {
    navLinks.classList.toggle('open');
    const isOpen = navLinks.classList.contains('open');
    navToggle.setAttribute('aria-expanded', isOpen);
  });

  document.addEventListener('click', (e) => {
    if (!nav.contains(e.target)) navLinks.classList.remove('open');
  });
}

// INTERSECTION OBSERVER — REVEAL ANIMATIONS
const reveals = document.querySelectorAll('.reveal');
if (reveals.length) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  reveals.forEach(el => observer.observe(el));
}

// CAROUSEL
class Carousel {
  constructor(sectionEl) {
    this.section = sectionEl;
    this.track = sectionEl.querySelector('.carousel-track');
    this.cards = sectionEl.querySelectorAll('.product-card');
    this.dotsContainer = sectionEl.querySelector('.carousel-dots');
    this.prevBtn = sectionEl.querySelector('.carousel-prev');
    this.nextBtn = sectionEl.querySelector('.carousel-next');
    this.current = 0;
    this.perView = this.getPerView();
    this.total = Math.ceil(this.cards.length / this.perView);

    this.buildDots();
    this.bindEvents();
    this.update();
    this.startAutoPlay();

    window.addEventListener('resize', () => {
      this.perView = this.getPerView();
      this.total = Math.ceil(this.cards.length / this.perView);
      this.current = 0;
      this.buildDots();
      this.update();
    });

    // Touch / swipe
    let startX = 0;
    this.track.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    this.track.addEventListener('touchend', e => {
      const diff = startX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) diff > 0 ? this.next() : this.prev();
    });
  }

  getPerView() {
    if (window.innerWidth < 640) return 1;
    if (window.innerWidth < 1024) return 2;
    return 3;
  }

  buildDots() {
    if (!this.dotsContainer) return;
    this.dotsContainer.innerHTML = '';
    for (let i = 0; i < this.total; i++) {
      const dot = document.createElement('button');
      dot.className = 'carousel-dot';
      dot.setAttribute('aria-label', `Slide ${i + 1}`);
      dot.addEventListener('click', () => { this.current = i; this.update(); });
      this.dotsContainer.appendChild(dot);
    }
  }

  update() {
    const cards = Array.from(this.cards);
    const targetIndex = Math.min(this.current * this.perView, cards.length - 1);
    const targetCard = cards[targetIndex];

    let offset;
    if (this.perView === 1) {
      // mobile: use offsetLeft so gap/padding are read from actual layout
      const wrapperWidth = this.track.parentElement.offsetWidth;
      const cardWidth = targetCard.offsetWidth;
      const cardLeft = targetCard.offsetLeft;
      // center the card in the wrapper; clamp so we never go negative
      offset = Math.max(0, cardLeft - (wrapperWidth - cardWidth) / 2);
    } else {
      const cardWidth = cards[0].getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(this.track).columnGap) || 24;
      offset = this.current * this.perView * (cardWidth + gap);
    }

    this.track.style.transform = `translateX(-${offset}px)`;

    const dots = this.dotsContainer?.querySelectorAll('.carousel-dot');
    dots?.forEach((d, i) => d.classList.toggle('active', i === this.current));

    // 3D depth effect — center card elevated, side cards dimmed
    if (this.perView >= 3) {
      const start = this.current * this.perView;
      const mid   = start + 1;
      this.cards.forEach((card, i) => {
        card.classList.remove('card-center', 'card-side');
        if (i === mid) card.classList.add('card-center');
        else if (i >= start && i < start + this.perView) card.classList.add('card-side');
      });
    } else {
      this.cards.forEach(card => card.classList.remove('card-center', 'card-side'));
    }
  }

  next() { this.current = (this.current + 1) % this.total; this.update(); }
  prev() { this.current = (this.current - 1 + this.total) % this.total; this.update(); }

  startAutoPlay(interval = 2400) {
    const allCards = Array.from(this.cards);
    let hovering = false;

    const applyHighlight = (index) => {
      allCards.forEach((c, i) => {
        c.classList.remove('card-center', 'card-side');
        if (i === index) c.classList.add('card-center');
        else c.classList.add('card-side');
      });
    };

    // desktop: start with middle card highlighted
    this._highlightIdx = 1;
    applyHighlight(1);

    // bounce direction for mobile ping-pong
    this._bounceDir = 1;

    const tick = () => {
      if (hovering) return;
      if (this.perView === 1) {
        // mobile: ping-pong — flip direction at each end
        const next = this.current + this._bounceDir;
        if (next >= this.total || next < 0) {
          this._bounceDir *= -1;
        }
        this.current += this._bounceDir;
        this.update();
      } else {
        // desktop: cycle highlight without moving track
        this._highlightIdx = (this._highlightIdx + 1) % allCards.length;
        applyHighlight(this._highlightIdx);
      }
    };

    this.autoTimer = setInterval(tick, interval);

    allCards.forEach((card, i) => {
      card.addEventListener('mouseenter', () => {
        hovering = true;
        applyHighlight(i);
      });
    });

    this.section.addEventListener('mouseleave', () => {
      hovering = false;
    });
  }

  bindEvents() {
    this.nextBtn?.addEventListener('click', () => { clearInterval(this.autoTimer); this.next(); });
    this.prevBtn?.addEventListener('click', () => { clearInterval(this.autoTimer); this.prev(); });
  }
}

document.querySelectorAll('.carousel-section').forEach(section => {
  new Carousel(section);
});

// GOOEY TEXT MORPHING — hero tagline (ported from gooey-text-morphing.tsx)
(function () {
  const TEXTS = ['ALL', 'IS', 'LIGHT'];
  const MORPH_TIME    = 1.0;   // seconds to morph between words
  const COOLDOWN_TIME = 0.25;  // seconds to hold each word

  const t1 = document.querySelector('.gooey-text1');
  const t2 = document.querySelector('.gooey-text2');
  if (!t1 || !t2) return;

  let textIndex = TEXTS.length - 1;
  let prevTime  = performance.now();
  let morph     = 0;
  let cooldown  = COOLDOWN_TIME;

  t1.textContent = TEXTS[textIndex % TEXTS.length];
  t2.textContent = TEXTS[(textIndex + 1) % TEXTS.length];

  function setMorph(f) {
    t2.style.filter  = `blur(${Math.min(8 / f - 8, 100)}px)`;
    t2.style.opacity = `${Math.pow(f, 0.4) * 100}%`;
    f = 1 - f;
    t1.style.filter  = `blur(${Math.min(8 / f - 8, 100)}px)`;
    t1.style.opacity = `${Math.pow(f, 0.4) * 100}%`;
  }

  function doCooldown() {
    morph = 0;
    t2.style.filter = ''; t2.style.opacity = '100%';
    t1.style.filter = ''; t1.style.opacity = '0%';
  }

  function doMorph() {
    morph -= cooldown;
    cooldown = 0;
    let f = morph / MORPH_TIME;
    if (f > 1) { cooldown = COOLDOWN_TIME; f = 1; }
    setMorph(f);
  }

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = (now - prevTime) / 1000;
    prevTime = now;
    const shouldIncrement = cooldown > 0;
    cooldown -= dt;
    if (cooldown <= 0) {
      if (shouldIncrement) {
        textIndex = (textIndex + 1) % TEXTS.length;
        t1.textContent = TEXTS[textIndex % TEXTS.length];
        t2.textContent = TEXTS[(textIndex + 1) % TEXTS.length];
      }
      doMorph();
    } else {
      doCooldown();
    }
  }

  requestAnimationFrame(animate);
})();

// LIQUID GLASS BUTTONS — inject SVG filter + glass structure (ported from liquid-glass-button.tsx)
(function () {
  // Inject the GlassFilter SVG once into the DOM
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'liquid-glass-filter');
  svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs>
    <filter id="lg-glass-filter" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.05 0.05" numOctaves="1" seed="1" result="turbulence"/>
      <feGaussianBlur in="turbulence" stdDeviation="2" result="blurredNoise"/>
      <feDisplacementMap in="SourceGraphic" in2="blurredNoise" scale="70" xChannelSelector="R" yChannelSelector="B" result="displaced"/>
      <feGaussianBlur in="displaced" stdDeviation="4" result="finalBlur"/>
      <feComposite in="finalBlur" in2="finalBlur" operator="over"/>
    </filter>
  </defs>`;
  document.body.insertBefore(svg, document.body.firstChild);

  function injectGlass(el) {
    if (el.querySelector('.lg-bg')) return; // already done

    const shadow = document.createElement('div');
    shadow.className = 'lg-shadow';

    const bg = document.createElement('div');
    bg.className = 'lg-bg';

    const text = document.createElement('span');
    text.className = 'lg-text';
    // Move all existing children into lg-text
    while (el.firstChild) text.appendChild(el.firstChild);

    el.appendChild(shadow);
    el.appendChild(bg);
    el.appendChild(text);
  }

  document.querySelectorAll(
    '.btn, .btn-nav, .btn-card, .btn-heart, .form-submit'
  ).forEach(injectGlass);
})();

// SPOTLIGHT CARD — pointer tracking (ported from spotlight-card.tsx)
(function () {
  function updateCards(e) {
    document.querySelectorAll('.product-card').forEach(card => {
      card.style.setProperty('--x',  e.clientX.toFixed(2));
      card.style.setProperty('--xp', (e.clientX / window.innerWidth).toFixed(4));
      card.style.setProperty('--y',  e.clientY.toFixed(2));
      card.style.setProperty('--yp', (e.clientY / window.innerHeight).toFixed(4));
    });
  }
  document.addEventListener('pointermove', updateCards);
})();

// LAMP BACKGROUND — trigger animation when contact section enters view
(function () {
  const lamp = document.getElementById('contact-lamp');
  if (!lamp) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        lamp.classList.add('lamp-visible');
        io.unobserve(lamp);
      }
    });
  }, { threshold: 0.15 });
  io.observe(lamp);
})();

// CONTACT FORM
const form = document.querySelector('.contact-form-el');
if (form) {
  form.addEventListener('submit', e => {
    e.preventDefault();
    const btn = form.querySelector('.form-submit');
    const orig = btn.textContent;
    btn.textContent = 'Mensagem enviada!';
    btn.disabled = true;
    btn.style.opacity = '0.7';
    setTimeout(() => {
      btn.textContent = orig;
      btn.disabled = false;
      btn.style.opacity = '';
      form.reset();
    }, 3000);
  });
}
