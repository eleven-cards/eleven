/**
 * ELÉVEN — Interactions
 * - Sticky header state
 * - Mobile navigation
 * - Portfolio filtering
 * - Scroll reveal
 * - Smooth in-page anchor handling (with header offset)
 */
(() => {
  const header = document.getElementById('site-header');
  const toggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('site-nav');

  /* Header scroll state */
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 10);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Mobile nav */
  const closeNav = () => {
    if (!toggle || !nav) return;
    toggle.classList.remove('is-open');
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'فتح القائمة');
    document.body.classList.remove('nav-open');
  };

  const openNav = () => {
    if (!toggle || !nav) return;
    toggle.classList.add('is-open');
    nav.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'إغلاق القائمة');
    document.body.classList.add('nav-open');
  };

  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const isOpen = toggle.classList.contains('is-open');
      if (isOpen) closeNav(); else openNav();
    });

    // Close when clicking a nav link
    nav.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', closeNav);
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeNav();
    });

    // Reset on resize to desktop
    let resizeTimer;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (window.innerWidth > 700) {
          closeNav();
          document.body.classList.remove('nav-open');
        }
      }, 100);
    });
  }

  /* Smooth anchor scroll with header offset */
  const headerOffset = () => (header ? header.offsetHeight + 20 : 80);
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - headerOffset();
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: Math.max(top, 0), behavior: prefersReduced ? 'auto' : 'smooth' });
      // update hash without jump
      history.pushState(null, '', id);
    });
  });

  /* Portfolio filter (supports dynamic re-render) */
  function bindPortfolioFilter() {
    const filterButtons = Array.from(document.querySelectorAll('.filter-btn[data-filter]'));
    const applyFilter = (filter) => {
      // Query live: site-data.js re-renders the grid after this first bind.
      document.querySelectorAll('.portfolio-item[data-category]').forEach((item) => {
        const cat = item.getAttribute('data-category');
        const match = filter === 'all' || cat === filter;
        item.classList.toggle('is-hidden', !match);
      });
    };
    filterButtons.forEach((btn) => {
      if (btn.dataset.bound === '1') return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-filter') || 'all';
        filterButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        applyFilter(filter);
      });
    });
  }
  bindPortfolioFilter();
  window.bindPortfolioFilter = bindPortfolioFilter;

  /* Reveal on scroll (with gentle stagger among siblings) */
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  revealEls.forEach((el) => {
    const siblings = el.parentElement
      ? Array.from(el.parentElement.children).filter((c) => c.classList.contains('reveal'))
      : [];
    const idx = siblings.indexOf(el);
    if (idx > 0) el.style.setProperty('--reveal-delay', Math.min(idx, 5) * 0.09 + 's');
  });

  if (prefersReduced || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealEls.forEach((el) => observer.observe(el));
  }

  /* Active nav link follows the section in view */
  const navLinks = Array.from(document.querySelectorAll('.nav-link[href^="#"]'));
  if ('IntersectionObserver' in window && navLinks.length) {
    const byId = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle('is-active', a === byId.get(entry.target.id)));
      });
    }, { rootMargin: '-38% 0px -55% 0px' });
    byId.forEach((_, id) => {
      const section = document.getElementById(id);
      if (section) spy.observe(section);
    });
  }

  /* Subtle parallax on marked images */
  const parallaxEls = Array.from(document.querySelectorAll('[data-parallax]'));
  if (!prefersReduced && parallaxEls.length) {
    let ticking = false;
    const update = () => {
      ticking = false;
      parallaxEls.forEach((el) => {
        const rect = el.parentElement.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;
        const progress = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
        const shift = progress * parseFloat(el.dataset.parallax || 0) * rect.height;
        el.style.transform = 'scale(1.12) translateY(' + shift.toFixed(1) + 'px)';
      });
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }
})();

