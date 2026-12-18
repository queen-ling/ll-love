/* 文澜 · 中国文学书目检索
 * 数据：../../data/raw/chinese_works.json（书目元数据，不含全文）
 * 封面：页面根据书名/作者生成的文字封面，不使用外部图片。
 */
(() => {
  'use strict';

  const DATA_URL = new URL('../../data/raw/chinese_works.json', window.location.href).href;
  const COVER_PAIRS = [
    ['#123d33', '#2b6a54'],
    ['#3d2f25', '#8a5a37'],
    ['#243b4a', '#3d6674'],
    ['#4a2e2a', '#8a4e3c'],
    ['#2f3b2a', '#5b744d'],
    ['#3d3345', '#6b506b'],
    ['#2b3a46', '#486a7f'],
    ['#49392f', '#7b5a45'],
  ];

  const state = {
    items: [],
    filtered: [],
    search: '',
    author: '',
    category: '',
    year: '',
    lastFocus: null,
  };

  const $ = (id) => document.getElementById(id);

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function hashString(value) {
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) {
      hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
    }
    return hash;
  }

  function coverStyle(item) {
    const pair = COVER_PAIRS[hashString(`${item.author}|${item.title}`) % COVER_PAIRS.length];
    return `--cover-a:${pair[0]};--cover-b:${pair[1]}`;
  }

  function formatNumber(value) {
    return Number(value || 0).toLocaleString('zh-CN');
  }

  function countBy(items, keyFn) {
    const map = new Map();
    for (const item of items) {
      const key = keyFn(item);
      map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  }

  function normalize(raw) {
    const id = Number(raw.id);
    if (!Number.isFinite(id)) return null;
    return {
      id,
      title: raw.title || `作品 #${id}`,
      author: raw.author || '佚名',
      year: raw.year ? String(raw.year) : '',
      category: raw.category || '其他',
      publisher: raw.publisher || '',
      isbn: raw.isbn || '',
      source: raw.source || '',
      sourceUrl: raw.source_url || 'https://github.com/stellarissss/Chinese-BookTitleLibrary',
      license: raw.license || 'Apache-2.0',
      intro: raw.intro || `《${raw.title || ''}》的书目条目。`,
    };
  }

  function renderStats() {
    const authors = new Set(state.items.map((item) => item.author));
    const categories = new Set(state.items.map((item) => item.category));
    const years = state.items.map((item) => Number(item.year)).filter((year) => Number.isFinite(year));
    $('totalWorks').textContent = formatNumber(state.items.length);
    $('totalAuthors').textContent = formatNumber(authors.size);
    $('totalTypes').textContent = formatNumber(categories.size);
    $('yearRange').textContent = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : '—';
    $('topWorkCount').textContent = `${state.items.length} 部作品`;
  }

  function addOption(select, value, label) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    select.appendChild(option);
  }

  function populateFilters() {
    const authorCounts = countBy(state.items, (item) => item.author);
    const categoryCounts = countBy(state.items, (item) => item.category);
    const yearCounts = countBy(state.items, (item) => item.year);

    const authorSelect = $('authorFilter');
    authorSelect.replaceChildren();
    addOption(authorSelect, '', '全部作者');
    [...authorCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
      .forEach(([author, count]) => addOption(authorSelect, author, `${author}（${count}）`));

    const categorySelect = $('categoryFilter');
    categorySelect.replaceChildren();
    addOption(categorySelect, '', '全部类型');
    [...categoryCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
      .forEach(([category, count]) => addOption(categorySelect, category, `${category}（${count}）`));

    const yearSelect = $('yearFilter');
    yearSelect.replaceChildren();
    addOption(yearSelect, '', '全部年份');
    [...yearCounts.entries()]
      .filter(([year]) => year)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .forEach(([year, count]) => addOption(yearSelect, year, `${year}（${count}）`));
  }

  function setActiveAuthorChip() {
    document.querySelectorAll('.quick-authors button').forEach((button) => {
      button.classList.toggle('active', button.dataset.author === state.author);
    });
  }

  function renderCards() {
    const grid = $('cardsGrid');
    const empty = $('emptyState');
    const summary = $('resultSummary');
    const total = state.items.length;
    const count = state.filtered.length;
    summary.textContent =
      count === total ? `共 ${formatNumber(total)} 部作品` : `筛选结果 ${formatNumber(count)} / ${formatNumber(total)} 部`;
    empty.hidden = count > 0;
    grid.hidden = count === 0;

    if (!count) {
      grid.replaceChildren();
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const item of state.filtered) {
      const article = document.createElement('article');
      article.className = 'work-card chinese-card';
      article.tabIndex = 0;
      article.dataset.id = String(item.id);
      article.setAttribute('role', 'button');
      article.setAttribute('aria-label', `查看 ${item.title} 书目详情`);
      article.innerHTML = `
        <div class="book-cover" style="${coverStyle(item)}">
          <span class="book-category">${escapeHtml(item.category)}</span>
          <span class="book-kicker">中国文学</span>
          <strong class="book-title">${escapeHtml(item.title)}</strong>
          <span class="book-author">${escapeHtml(item.author)}</span>
        </div>
        <div class="card-body">
          <h3 title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</h3>
          <p class="card-author" title="${escapeHtml(item.author)}">${escapeHtml(item.author)}</p>
          <div class="card-meta">
            <span>${item.year ? `${escapeHtml(item.year)} 版本` : '年份未知'}</span>
            <span>·</span>
            <span>${escapeHtml(item.category)}</span>
          </div>
          <p class="card-intro generated-card-intro" title="${escapeHtml(item.intro)}">${escapeHtml(item.intro)}</p>
        </div>
      `;
      article.addEventListener('click', () => openDetail(item.id, article));
      article.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openDetail(item.id, article);
        }
      });
      fragment.appendChild(article);
    }
    grid.replaceChildren(fragment);
  }

  function applyFilters() {
    const keyword = state.search.trim().toLowerCase();
    state.filtered = state.items.filter((item) => {
      if (keyword) {
        const haystack = `${item.title} ${item.author}`.toLowerCase();
        if (!haystack.includes(keyword)) return false;
      }
      if (state.author && item.author !== state.author) return false;
      if (state.category && item.category !== state.category) return false;
      if (state.year && item.year !== state.year) return false;
      return true;
    });
    setActiveAuthorChip();
    renderCards();
  }

  function fillModalCover(item, target, kicker, title, author) {
    target.setAttribute('style', coverStyle(item));
    $(kicker).textContent = `中国文学 · ${item.category}`;
    $(title).textContent = item.title;
    $(author).textContent = item.author;
  }

  function openDetail(id, trigger) {
    const item = state.items.find((entry) => entry.id === id);
    if (!item) return;
    state.lastFocus = trigger || document.activeElement;
    $('modalId').textContent = `CHINESE WORK #${item.id}`;
    $('modalTitle').textContent = item.title;
    $('modalAuthor').textContent = item.author;
    $('modalType').textContent = item.category;
    $('modalYear').textContent = item.year || '年份未知';
    $('modalCategory').textContent = item.category;
    $('modalPublisher').textContent = item.publisher || '未记录';
    $('modalIntro').textContent = '公开书目元数据 · 不含全文';
    $('modalDescription').textContent = item.intro;
    $('modalIsbn').textContent = item.isbn || '未记录';
    $('modalSourceInfo').textContent = `来源：${item.source || 'Chinese-BookTitleLibrary'}；许可：${item.license}；仅书目信息，不含全文。`;
    $('modalSource').href = item.sourceUrl;
    fillModalCover(item, $('modalCover'), 'modalCoverKicker', 'modalCoverTitle', 'modalCoverAuthor');

    $('detailModal').hidden = false;
    document.body.classList.add('modal-open');
    document.querySelector('.modal-scroll').scrollTop = 0;
    $('modalClose').focus();
  }

  function closeDetail() {
    const modal = $('detailModal');
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (state.lastFocus && typeof state.lastFocus.focus === 'function') {
      state.lastFocus.focus();
    }
    state.lastFocus = null;
  }

  function resetFilters() {
    state.search = '';
    state.author = '';
    state.category = '';
    state.year = '';
    $('searchInput').value = '';
    $('authorFilter').value = '';
    $('categoryFilter').value = '';
    $('yearFilter').value = '';
    applyFilters();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showError(error) {
    $('errorPanel').hidden = false;
    $('loading').hidden = true;
    const message = error?.message || '未知错误';
    const localHint =
      window.location.protocol === 'file:'
        ? '当前是 file:// 打开，浏览器会拦截本地 JSON 请求。'
        : '';
    $('errorMessage').textContent = `${localHint}${message}`.trim();
  }

  async function loadData() {
    $('errorPanel').hidden = true;
    $('loading').hidden = false;
    try {
      const response = await fetch(DATA_URL, { cache: 'no-store' });
      if (!response.ok) throw new Error(`chinese_works.json 请求失败（HTTP ${response.status}）`);
      const raw = await response.json();
      if (!Array.isArray(raw)) throw new Error('chinese_works.json 根节点不是数组');
      state.items = raw.map(normalize).filter(Boolean);
      if (!state.items.length) throw new Error('chinese_works.json 中没有可用书目记录');
      renderStats();
      populateFilters();
      applyFilters();
      $('loading').hidden = true;
    } catch (error) {
      showError(error);
    }
  }

  let filterFrame = 0;
  function scheduleFilter() {
    if (filterFrame) cancelAnimationFrame(filterFrame);
    filterFrame = requestAnimationFrame(() => {
      filterFrame = 0;
      applyFilters();
    });
  }

  function bindEvents() {
    $('searchInput').addEventListener('input', (event) => {
      state.search = event.target.value;
      scheduleFilter();
    });
    $('authorFilter').addEventListener('change', (event) => {
      state.author = event.target.value;
      applyFilters();
    });
    $('categoryFilter').addEventListener('change', (event) => {
      state.category = event.target.value;
      applyFilters();
    });
    $('yearFilter').addEventListener('change', (event) => {
      state.year = event.target.value;
      applyFilters();
    });
    $('resetFilters').addEventListener('click', resetFilters);
    $('retryLoad').addEventListener('click', () => loadData());
    document.querySelectorAll('.quick-authors button').forEach((button) => {
      button.addEventListener('click', () => {
        state.author = button.dataset.author || '';
        $('authorFilter').value = state.author;
        state.search = '';
        $('searchInput').value = '';
        applyFilters();
      });
    });
    $('detailModal').addEventListener('click', (event) => {
      if (event.target instanceof HTMLElement && event.target.dataset.close === 'true') {
        closeDetail();
      }
    });
    $('modalClose').addEventListener('click', closeDetail);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeDetail();
    });
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || window.location.protocol === 'file:') return;
    const register = () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    };
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
  }

  function boot() {
    try {
      bindEvents();
      loadData();
      registerServiceWorker();
    } catch (error) {
      showError(error);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
