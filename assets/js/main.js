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
    const items = Array.from(document.querySelectorAll('.portfolio-item[data-category]'));
    const applyFilter = (filter) => {
      items.forEach((item) => {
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

  /* Reveal on scroll */
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
})();

