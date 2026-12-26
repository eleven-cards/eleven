(() => {
  const STORAGE_KEY = 'eleven_portfolio_items_v1';
  const GH_CONFIG_KEY = 'eleven_github_sync_v1';
  const DEFAULT_JSON = 'assets/data/portfolio.json';
  const DATA_FILE = 'assets/data/portfolio.json';
  const IMAGES_DIR = 'assets/images/portfolio';
  const API = 'https://api.github.com';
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
  const ghRepoEl = document.getElementById('gh-repo');
  const ghBranchEl = document.getElementById('gh-branch');
  const ghTokenEl = document.getElementById('gh-token');
  const ghSaveBtn = document.getElementById('gh-save');
  const ghDisconnectBtn = document.getElementById('gh-disconnect');
  const ghPushBtn = document.getElementById('gh-push');
  const syncStatusEl = document.getElementById('sync-status');

  let items = [];
  let pendingImageData = '';
  let pendingImageFile = null;
  let syncChain = Promise.resolve();

  const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const setStatus = (msg, type) => {
    statusEl.textContent = msg || '';
    statusEl.className = 'form-status' + (type ? ' is-' + type : '');
  };

  const setSyncStatus = (msg, type) => {
    syncStatusEl.textContent = msg || '';
    syncStatusEl.className = 'form-status' + (type ? ' is-' + type : '');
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

  const fileToBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('read failed'));
    reader.readAsDataURL(file);
  });

  const utf8ToBase64 = (str) => {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  };

  /* ---------- GitHub auto-publish ---------- */
  const parseRepo = (raw) => {
    const s = String(raw || '').trim().replace(/\.git$/i, '').replace(/\/+$/, '');
    const m = s.match(/^(?:https?:\/\/github\.com\/)?([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)(?:\/(?:tree|blob)\/[^/]+.*)?$/i);
    return m ? { owner: m[1], repo: m[2] } : null;
  };

  const getConfig = () => {
    try {
      const cfg = JSON.parse(localStorage.getItem(GH_CONFIG_KEY) || 'null');
      if (!cfg || !cfg.owner || !cfg.repo || !cfg.branch || !cfg.token) return null;
      return cfg;
    } catch { return null; }
  };

  const saveConfig = (cfg) => localStorage.setItem(GH_CONFIG_KEY, JSON.stringify(cfg));

  const ghFetch = async (cfg, path, opts = {}) => {
    const headers = {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + cfg.token,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(opts.headers || {})
    };
    const res = await fetch(API + path, { ...opts, headers });
    let body = {};
    try { body = await res.json(); } catch {}
    if (!res.ok) {
      const msg = body.message || ('HTTP ' + res.status);
      throw new Error(msg + (res.status === 401 ? ' — تحقق من المفتاح (Token)' : ''));
    }
    return body;
  };

  const getFileSha = async (cfg, filePath) => {
    const path = `/repos/${cfg.owner}/${cfg.repo}/contents/${filePath}?ref=${encodeURIComponent(cfg.branch)}`;
    try {
      const data = await ghFetch(cfg, path);
      return Array.isArray(data) ? null : data.sha;
    } catch (e) {
      if (/Not Found/i.test(e.message)) return null;
      throw e;
    }
  };

  const putFile = async (cfg, filePath, contentBase64, message, retries = 1) => {
    const sha = await getFileSha(cfg, filePath);
    const payload = { message, content: contentBase64, branch: cfg.branch };
    if (sha) payload.sha = sha;
    try {
      return await ghFetch(cfg, `/repos/${cfg.owner}/${cfg.repo}/contents/${filePath}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (e) {
      if (retries > 0 && /409|conflict|sha/i.test(e.message)) {
        return putFile(cfg, filePath, contentBase64, message, retries - 1);
      }
      throw e;
    }
  };

  const publishImage = async (cfg, file, itemId) => {
    const ext = ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg' })[file.type] ||
      (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const name = `${itemId}.${ext}`;
    const filePath = `${IMAGES_DIR}/${name}`;
    const data = await fileToBase64(file);
    await putFile(cfg, filePath, data, `Add portfolio image: ${name}`);
    return `${IMAGES_DIR}/${name}`;
  };

  const publishPortfolio = async (cfg, message) => {
    const json = JSON.stringify({ items }, null, 2);
    await putFile(cfg, DATA_FILE, utf8ToBase64(json), message || 'Update portfolio.json (admin)');
  };

  const enqueueSync = (message) => {
    const cfg = getConfig();
    if (!cfg) return Promise.resolve(false);
    syncChain = syncChain.then(async () => {
      await publishPortfolio(cfg, message);
      setSyncStatus('تم النشر تلقائيًا على ' + cfg.owner + '/' + cfg.repo + ' ✓', 'success');
      return true;
    }).catch((e) => {
      setSyncStatus('تعذّر النشر على GitHub: ' + e.message, 'error');
      throw e;
    });
    return syncChain;
  };

  const applySyncConfig = () => {
    const cfg = getConfig();
    ghRepoEl.value = cfg ? `${cfg.owner}/${cfg.repo}` : '';
    ghBranchEl.value = cfg ? cfg.branch : 'main';
    ghTokenEl.value = '';
    if (cfg) setSyncStatus('مربوط بـ ' + cfg.owner + '/' + cfg.repo + ' (' + cfg.branch + ') — التعديلات تُنشر تلقائيًا ✓', 'success');
    else setSyncStatus('غير مربوط بـ GitHub — التعديلات تُحفظ محليًا فقط.', '');
  };

  /* ---------- Form & image preview ---------- */
  const setPreview = (src) => {
    if (!src) {
      preview.innerHTML = '<span class="image-preview-empty">لم يتم اختيار صورة بعد</span>';
      return;
    }
    preview.innerHTML = `<img src="${esc(src)}" alt="معاينة الصورة">`;
  };

  imageEl.addEventListener('change', async () => {
    const file = imageEl.files && imageEl.files[0];
    if (!file) { pendingImageData = ''; pendingImageFile = null; setPreview(''); return; }
    if (!file.type.startsWith('image/')) {
      setStatus('الرجاء اختيار ملف صورة صالح.', 'error');
      imageEl.value = '';
      return;
    }
    try {
      pendingImageData = await readFileAsDataURL(file);
      pendingImageFile = file;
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

    if (!pendingImageData && imageEl.files && imageEl.files[0]) {
      try { image = await readFileAsDataURL(imageEl.files[0]); pendingImageFile = imageEl.files[0]; } catch {}
    }

    const newItem = {
      id: uid(),
      title,
      category,
      categoryLabel: categoryLabels[category] || category,
      description,
      image
    };

    const cfg = getConfig();
    const before = items.slice();
    if (cfg) {
      setStatus('جارٍ رفع الصورة ونشر التعديل تلقائيًا...', '');
      try {
        if (pendingImageFile) {
          newItem.image = await publishImage(cfg, pendingImageFile, newItem.id);
        }
        items.unshift(newItem);
        saveLocal();
        render();
        await enqueueSync(`Add portfolio item: ${title}`);
        setStatus('تمت الإضافة ونُشرت تلقائيًا على الموقع ✓', 'success');
      } catch (err) {
        items = before;
        saveLocal();
        render();
        setStatus('تعذّر النشر على GitHub، لم يُحفظ العمل: ' + err.message, 'error');
        return;
      }
    } else {
      items.unshift(newItem);
      saveLocal();
      render();
      setStatus('تمت إضافة العمل محليًا. اربط اللوحة بـ GitHub للنشر التلقائي، أو صدّر portfolio.json يدويًا.', 'success');
    }

    form.reset();
    pendingImageData = '';
    pendingImageFile = null;
    setPreview('');
  });

  resetBtn.addEventListener('click', () => {
    form.reset();
    pendingImageData = '';
    pendingImageFile = null;
    setPreview('');
    setStatus('', '');
  });

  listEl.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-delete]');
    if (!btn) return;
    const id = btn.getAttribute('data-delete');
    const item = items.find((x) => x.id === id);
    if (!item) return;
    const ok = confirm('حذف "' + item.title + '" من المعرض؟');
    if (!ok) return;
    const before = items.slice();
    items = items.filter((x) => x.id !== id);
    saveLocal();
    render();
    const cfg = getConfig();
    if (cfg) {
      setStatus('جارٍ حذف العمل ونشر التعديل تلقائيًا...', '');
      try {
        await enqueueSync(`Remove portfolio item: ${item.title}`);
        setStatus('تم الحذف ونُشر التعديل تلقائيًا على الموقع ✓', 'success');
      } catch (err) {
        items = before;
        saveLocal();
        render();
        setStatus('تعذّر النشر على GitHub، أُعيد العمل: ' + err.message, 'error');
      }
    } else {
      setStatus('تم حذف العمل محليًا.', 'success');
    }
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
      const cfg = getConfig();
      if (cfg) await enqueueSync('Import portfolio.json (admin)');
    } catch {
      setStatus('تعذر استيراد الملف. تأكد أنه JSON صالح.', 'error');
    } finally {
      importEl.value = '';
    }
  });

  /* ---------- GitHub connection UI ---------- */
  ghSaveBtn.addEventListener('click', async () => {
    const parsed = parseRepo(ghRepoEl.value);
    const branch = ghBranchEl.value.trim() || 'main';
    const token = ghTokenEl.value.trim();
    if (!parsed || !token) {
      setSyncStatus('أدخل رابط المستودع الصحيح والمفتاح (Token).', 'error');
      return;
    }
    const cfg = { ...parsed, branch, token };
    setSyncStatus('جارٍ اختبار الاتصال بـ GitHub...', '');
    try {
      const info = await ghFetch(cfg, `/repos/${cfg.owner}/${cfg.repo}`);
      const p = info.permissions || {};
      const canWrite = ['write', 'admin', 'maintain'].includes(p.contents) || p.push === true;
      if (!canWrite) {
        throw new Error('المفتاح لا يملك صلاحية الكتابة (Contents: Read and write)');
      }
      saveConfig(cfg);
      ghTokenEl.value = '';
      setSyncStatus('تم الربط بـ ' + cfg.owner + '/' + cfg.repo + ' ✓ — جارٍ مزامنة الأعمال الحالية...', 'success');
      await enqueueSync('Connect admin auto-publish');
    } catch (err) {
      setSyncStatus('فشل الربط: ' + err.message, 'error');
    }
  });

  ghDisconnectBtn.addEventListener('click', () => {
    localStorage.removeItem(GH_CONFIG_KEY);
    applySyncConfig();
  });

  ghPushBtn.addEventListener('click', async () => {
    if (!getConfig()) { setSyncStatus('اربط اللوحة بـ GitHub أولًا.', 'error'); return; }
    setSyncStatus('جارٍ المزامنة...', '');
    try { await enqueueSync('Manual portfolio sync (admin)'); }
    catch (err) { setSyncStatus('تعذّرت المزامنة: ' + err.message, 'error'); }
  });

  (async () => {
    applySyncConfig();
    const local = (loadLocal() || []).map(normalizeItem);
    const published = await loadDefaults();
    if (published.length) {
      // Published portfolio.json is the source of truth; keep only
      // local additions that were never published (unknown ids).
      const publishedIds = new Set(published.map((it) => it.id));
      const localOnly = local.filter((it) => !publishedIds.has(it.id));
      items = [...published, ...localOnly];
      saveLocal();
    } else {
      items = local;
    }
    render();
  })();
})();
