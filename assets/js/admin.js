(() => {
  const STORAGE_KEY = 'eleven_portfolio_items_v1';
  const DEFAULT_JSON = 'assets/data/portfolio.json';
  const categoryLabels = {
    digital: 'دعوات إلكترونية',
    men: 'كروت رجالية',
    women: 'كروت نسائية',
    identity: 'هويات وتفاصيل'
  };

  const form = document.getElementById('work-form');
  const titleEl = document.getElementById('work-title');
  const catEl = document.getElementById('work-category');
  const descEl = document.getElementById('work-desc');
  const imageEl = document.getElementById('work-image');
  const imageUrlEl = document.getElementById('work-image-url');
  const preview = document.getElementById('image-preview');
  const statusEl = document.getElementById('form-status');
  const listEl = document.getElementById('admin-list');
  const resetBtn = document.getElementById('reset-form');
  const exportBtn = document.getElementById('export-json');
  const importEl = document.getElementById('import-json');

  let items = [];
  let pendingImageData = '';

  const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const setStatus = (msg, type) => {
    statusEl.textContent = msg || '';
    statusEl.className = 'form-status' + (type ? ' is-' + type : '');
  };

  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const saveLocal = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  };

  const loadLocal = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch { return null; }
  };

  const normalizeItem = (it, i) => {
    const cat = ['digital','men','women','identity'].includes(it.category) ? it.category : 'identity';
    return {
      id: it.id || ('p' + (i + 1)),
      title: String(it.title || 'عمل بدون عنوان'),
      category: cat,
      categoryLabel: categoryLabels[cat],
      description: String(it.description || ''),
      image: String(it.image || '')
    };
  };

  const loadDefaults = async () => {
    try {
      const res = await fetch(DEFAULT_JSON, { cache: 'no-store' });
      if (!res.ok) throw new Error('no');
      const data = await res.json();
      const arr = Array.isArray(data) ? data : (Array.isArray(data.items) ? data.items : []);
      return arr.map(normalizeItem);
    } catch {
      return [];
    }
  };

  const render = () => {
    if (!items.length) {
      listEl.innerHTML = '<p class="admin-note" style="margin:0;">لا توجد أعمال حالياً. أضف أول عمل من النموذج.</p>';
      return;
    }
    listEl.innerHTML = items.map((it) => `
      <article class="admin-item" data-id="${esc(it.id)}">
        <div class="admin-item-thumb">
          ${it.image ? `<img src="${esc(it.image)}" alt="${esc(it.title)}" loading="lazy">` : ''}
        </div>
        <div class="admin-item-body">
          <span class="admin-item-cat">${esc(it.categoryLabel || categoryLabels[it.category] || '')}</span>
          <h3 class="admin-item-title">${esc(it.title)}</h3>
          <p class="admin-item-desc">${esc(it.description)}</p>
        </div>
        <div class="admin-item-actions">
          <button type="button" class="admin-delete" data-delete="${esc(it.id)}">حذف</button>
        </div>
      </article>
    `).join('');
  };

  const readFileAsDataURL = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('read failed'));
    reader.readAsDataURL(file);
  });

  const setPreview = (src) => {
    if (!src) {
      preview.innerHTML = '<span class="image-preview-empty">لم يتم اختيار صورة بعد</span>';
      return;
    }
    preview.innerHTML = `<img src="${esc(src)}" alt="معاينة الصورة">`;
  };

  imageEl.addEventListener('change', async () => {
    const file = imageEl.files && imageEl.files[0];
    if (!file) { pendingImageData = ''; setPreview(''); return; }
    if (!file.type.startsWith('image/')) {
      setStatus('الرجاء اختيار ملف صورة صالح.', 'error');
      imageEl.value = '';
      return;
    }
    try {
      pendingImageData = await readFileAsDataURL(file);
      setPreview(pendingImageData);
      setStatus('', '');
    } catch {
      setStatus('تعذر قراءة الصورة.', 'error');
    }
  });

  imageUrlEl.addEventListener('input', () => {
    if (imageUrlEl.value.trim() && !pendingImageData) setPreview(imageUrlEl.value.trim());
    if (!imageUrlEl.value.trim() && !pendingImageData) setPreview('');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = titleEl.value.trim();
    const category = catEl.value;
    const description = descEl.value.trim();
    let image = pendingImageData || imageUrlEl.value.trim();

    if (!title || !description) { setStatus('يرجى تعبئة العنوان والوصف.', 'error'); return; }
    if (!image) { setStatus('يرجى إضافة صورة (ملف أو رابط).', 'error'); return; }

    // If a file was selected but not read for some reason
    if (!pendingImageData && imageEl.files && imageEl.files[0]) {
      try { image = await readFileAsDataURL(imageEl.files[0]); } catch {}
    }

    items.unshift({
      id: uid(),
      title,
      category,
      categoryLabel: categoryLabels[category] || category,
      description,
      image
    });
    saveLocal();
    render();
    form.reset();
    pendingImageData = '';
    setPreview('');
    setStatus('تمت إضافة العمل. لا تنسَ تصدير portfolio.json لتحديث الموقع.', 'success');
  });

  resetBtn.addEventListener('click', () => {
    form.reset();
    pendingImageData = '';
    setPreview('');
    setStatus('', '');
  });

  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-delete]');
    if (!btn) return;
    const id = btn.getAttribute('data-delete');
    const item = items.find((x) => x.id === id);
    if (!item) return;
    const ok = confirm('حذف "' + item.title + '" من المعرض؟');
    if (!ok) return;
    items = items.filter((x) => x.id !== id);
    saveLocal();
    render();
    setStatus('تم حذف العمل.', 'success');
  });

  exportBtn.addEventListener('click', () => {
    const data = { items };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portfolio.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatus('تم تصدير portfolio.json. استبدل به الملف داخل assets/data/ على موقعك.', 'success');
  });

  importEl.addEventListener('change', async () => {
    const file = importEl.files && importEl.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const arr = Array.isArray(data) ? data : (Array.isArray(data.items) ? data.items : null);
      if (!arr) throw new Error('bad');
      items = arr.map(normalizeItem);
      saveLocal();
      render();
      setStatus('تم استيراد الأعمال بنجاح.', 'success');
    } catch {
      setStatus('تعذر استيراد الملف. تأكد أنه JSON صالح.', 'error');
    } finally {
      importEl.value = '';
    }
  });

  (async () => {
    const local = loadLocal();
    if (local && local.length) {
      items = local.map(normalizeItem);
    } else {
      items = await loadDefaults();
      if (items.length) saveLocal();
    }
    render();
  })();
})();
