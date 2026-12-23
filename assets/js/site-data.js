(() => {
  const PORTFOLIO_KEY = 'eleven_portfolio_items_v1';
  const REVIEWS_KEY = 'eleven_reviews_v1';
  const DEFAULT_PORTFOLIO = 'assets/data/portfolio.json';

  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  /* ---------- Portfolio (load from admin/localStorage/JSON) ---------- */
  const categoryLabels = {
    digital: 'دعوات إلكترونية',
    men: 'كروت رجالية',
    women: 'كروت نسائية',
    identity: 'هويات وتفاصيل'
  };

  const normalizePortfolioItem = (it, i) => {
    const cat = ['digital','men','women','identity'].includes(it.category) ? it.category : 'identity';
    return {
      id: it.id || ('p' + (i + 1)),
      title: it.title || 'عمل',
      category: cat,
      categoryLabel: it.categoryLabel || categoryLabels[cat],
      description: it.description || '',
      image: it.image || ''
    };
  };

  async function loadPortfolio() {
    // Prefer localStorage (admin edits)
    try {
      const raw = localStorage.getItem(PORTFOLIO_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed.map(normalizePortfolioItem);
      }
    } catch {}
    // Fallback to JSON file
    try {
      const res = await fetch(DEFAULT_PORTFOLIO, { cache: 'no-store' });
      if (!res.ok) throw new Error();
      const data = await res.json();
      const arr = Array.isArray(data) ? data : (Array.isArray(data.items) ? data.items : []);
      if (arr.length) return arr.map(normalizePortfolioItem);
    } catch {}
    return null; // keep hardcoded HTML
  }

  function renderPortfolio(items) {
    const grid = document.getElementById('portfolio-grid');
    if (!grid || !items || !items.length) return;
    grid.innerHTML = items.map((it) => `
      <article class="portfolio-item reveal is-visible" data-category="${esc(it.category)}">
        <figure class="portfolio-figure">
          <div class="portfolio-image-wrap">
            <img src="${esc(it.image)}" alt="${esc(it.title)}" class="portfolio-image" loading="lazy" decoding="async" width="900" height="1200">
          </div>
          <figcaption class="portfolio-meta">
            <span class="portfolio-category">${esc(it.categoryLabel || categoryLabels[it.category] || '')}</span>
            <h3 class="portfolio-title">${esc(it.title)}</h3>
            <p class="portfolio-desc">${esc(it.description)}</p>
          </figcaption>
        </figure>
      </article>
    `).join('');

    // Re-bind filter to new items
    bindPortfolioFilter();
  }

  function bindPortfolioFilter() {
    if (typeof window.bindPortfolioFilter === 'function') {
      window.bindPortfolioFilter();
    }
  }

  /* ---------- Reviews ---------- */
  const defaultReviews = [
    { id: 'r1', name: 'نورة', rating: 5, text: 'الدعوة طلعت أجمل مما توقعت، والتنسيق مع ثيم القاعة كان دقيق جدًا. شكرًا إليفن.', date: '2026-05-12' },
    { id: 'r2', name: 'أبو فيصل', rating: 5, text: 'كروت رجالية فخمة وتعامل راقٍ وسرعة في التنفيذ. أنصح فيهم.', date: '2026-06-03' },
    { id: 'r3', name: 'ريم', rating: 5, text: 'الهوية كانت متكاملة وكل التفاصيل متناسقة. حسّيت فعلاً بفرق الاهتمام.', date: '2026-06-20' }
  ];

  function loadReviews() {
    try {
      const raw = localStorage.getItem(REVIEWS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    localStorage.setItem(REVIEWS_KEY, JSON.stringify(defaultReviews));
    return defaultReviews.slice();
  }

  function saveReviews(reviews) {
    localStorage.setItem(REVIEWS_KEY, JSON.stringify(reviews));
  }

  function formatDate(iso) {
    try {
      const d = new Date(iso + 'T00:00:00');
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch { return iso || ''; }
  }

  function stars(n) {
    const full = Math.max(0, Math.min(5, Math.round(n)));
    return '★'.repeat(full) + '☆'.repeat(5 - full);
  }

  function renderReviews() {
    const list = document.getElementById('reviews-list');
    const avgEl = document.getElementById('reviews-avg');
    const avgStarsEl = document.getElementById('reviews-avg-stars');
    const countEl = document.getElementById('reviews-count');
    if (!list) return;

    const reviews = loadReviews();
    if (avgEl && avgStarsEl && countEl) {
      const avg = reviews.length ? (reviews.reduce((s, r) => s + (Number(r.rating) || 0), 0) / reviews.length) : 5;
      avgEl.textContent = avg.toFixed(1);
      avgStarsEl.textContent = stars(avg);
      countEl.textContent = reviews.length ? ('بناءً على ' + reviews.length + ' ' + (reviews.length === 1 ? 'تجربة' : (reviews.length === 2 ? 'تجربتين' : (reviews.length <= 10 ? 'تجارب' : 'تجربة')))) : 'بناءً على تجارب عملائنا';
    }

    if (!reviews.length) {
      list.innerHTML = '<p class="reviews-empty">لا توجد تقييمات بعد. كن أول من يشارك تجربته.</p>';
      return;
    }

    list.innerHTML = reviews.map((r) => `
      <article class="review-card">
        <div class="review-card-stars" aria-label="تقييم ${esc(r.rating)} من 5">${stars(r.rating)}</div>
        <p class="review-card-text">${esc(r.text)}</p>
        <div class="review-card-meta">
          <span class="review-card-name">${esc(r.name)}</span>
          <span class="review-card-dot" aria-hidden="true"></span>
          <time class="review-card-date" datetime="${esc(r.date || '')}" dir="ltr">${esc(formatDate(r.date) || '')}</time>
        </div>
      </article>
    `).join('');
  }

  function bindReviewForm() {
    const form = document.getElementById('review-form');
    const ratingInput = document.getElementById('rating-value');
    const starBtns = Array.from(document.querySelectorAll('.star-btn[data-rating]'));
    const status = document.getElementById('review-status');
    if (!form) return;

    let currentRating = 0;
    const paintStars = (n) => {
      starBtns.forEach((btn) => {
        const v = Number(btn.getAttribute('data-rating'));
        btn.classList.toggle('is-active', v <= n);
        btn.setAttribute('aria-pressed', String(v === n));
      });
    };
    starBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        currentRating = Number(btn.getAttribute('data-rating'));
        ratingInput.value = String(currentRating);
        paintStars(currentRating);
      });
      btn.addEventListener('mouseenter', () => paintStars(Number(btn.getAttribute('data-rating'))));
      btn.addEventListener('mouseleave', () => paintStars(currentRating));
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (document.getElementById('review-name').value || '').trim();
      const text = (document.getElementById('review-text').value || '').trim();
      const rating = Number(ratingInput.value || 0);

      if (!rating) { status.textContent = 'يرجى اختيار التقييم.'; status.className = 'form-status is-error'; return; }
      if (!name) { status.textContent = 'يرجى كتابة الاسم.'; status.className = 'form-status is-error'; return; }
      if (text.length < 6) { status.textContent = 'يرجى كتابة تعليق أوضح (على الأقل بضع كلمات).'; status.className = 'form-status is-error'; return; }

      const reviews = loadReviews();
      reviews.unshift({
        id: 'r' + Date.now().toString(36),
        name,
        rating,
        text,
        date: new Date().toISOString().slice(0, 10)
      });
      saveReviews(reviews);
      renderReviews();
      form.reset();
      currentRating = 0;
      ratingInput.value = '0';
      paintStars(0);
      status.textContent = 'شكرًا لك. تم نشر تقييمك بنجاح.';
      status.className = 'form-status is-success';
    });
  }

  async function init() {
    bindReviewForm();
    renderReviews();
    const portfolio = await loadPortfolio();
    if (portfolio) renderPortfolio(portfolio);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

