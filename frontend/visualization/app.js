/* 文澜 · 文学作品数据可视化
 * 数据直接读取 ../../data/raw/selected.json；
 * 封面使用 ../../data/raw/covers/{id}.jpg；
 * 不重新爬取，也不修改原始数据。
 */
(() => {
  'use strict';

  const DATA_URL = new URL('../../data/raw/selected.json', window.location.href).href;
  const COVER_BASE = new URL('../../data/raw/', window.location.href).href;

  const LANGUAGE_LABELS = {
    en: '英语',
    de: '德语',
    fr: '法语',
    es: '西班牙语',
    pt: '葡萄牙语',
    la: '拉丁语',
    it: '意大利语',
    nl: '荷兰语',
    ru: '俄语',
    zh: '中文',
  };

  const TYPE_LABELS = {
    小说: '小说',
    诗歌: '诗歌',
    戏剧: '戏剧',
    短篇小说: '短篇小说',
    散文随笔: '散文随笔',
    童话寓言: '童话寓言',
    传记: '传记',
    其他: '其他 / 思想',
  };

  const GENRE_RULES = [
    ['戏剧', ['plays/films/dramas', 'drama', 'plays']],
    ['诗歌', ['poetry', 'poems']],
    ['短篇小说', ['short stories', 'short story']],
    ['传记', ['biographies', 'biography', 'autobiography']],
    ['散文随笔', ['essays, letters & speeches', 'essays', 'letters', 'travel writing', 'humour']],
    [
      '童话寓言',
      [
        'children & young adult reading',
        "children's literature",
        'mythology, legends & folklore',
        'fairy tales',
        'folklore',
        'juvenile',
      ],
    ],
    [
      '小说',
      [
        'novels',
        'historical novels',
        'crime, thrillers and mystery',
        'science fiction & fantasy',
        'romance',
        'adventure',
        'fiction',
      ],
    ],
  ];

  const PALETTE = [
    '#1d5a48',
    '#c28b4e',
    '#b65a3e',
    '#798d71',
    '#416c77',
    '#d2ae7b',
    '#8c6b7d',
    '#a5a18b',
  ];

  const TYPE_COLORS = {
    小说: '#1d5a48',
    诗歌: '#c28b4e',
    戏剧: '#b65a3e',
    短篇小说: '#416c77',
    散文随笔: '#798d71',
    童话寓言: '#d2ae7b',
    传记: '#8c6b7d',
    其他: '#a5a18b',
  };

  const state = {
    items: [],
    filtered: [],
    search: '',
    type: '',
    year: '',
    language: '',
    charts: {},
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

  function cleanTitle(value) {
    return String(value || '')
      .replace(/\$b/g, '')
      .replace(/\$c/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function cleanShelf(value) {
    return String(value || '')
      .replace(/^Category:\s*/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function matchRule(texts, rules) {
    const haystack = (texts || []).join(' ').toLowerCase();
    for (const [label, keywords] of rules) {
      if (keywords.some((keyword) => haystack.includes(keyword))) {
        return label;
      }
    }
    return '其他';
  }

  function resolveType(item) {
    const shelf = matchRule(item.bookshelves || [], GENRE_RULES);
    if (shelf !== '其他') return shelf;
    return matchRule(item.subjects || [], GENRE_RULES);
  }

  function typeLabel(value) {
    return TYPE_LABELS[value] || value || '其他';
  }

  function languageKey(item) {
    return (item.languages || []).join('+') || 'unknown';
  }

  function languageLabel(item) {
    const languages = item.languages || [];
    if (!languages.length) return '未知';
    return languages.map((key) => LANGUAGE_LABELS[key] || key).join(' / ');
  }

  function shortYear(item) {
    const releaseDate = item?.opds?.release_date || '';
    const year = String(releaseDate).slice(0, 4);
    return /^\d{4}$/.test(year) ? year : '';
  }

  function coverUrl(item) {
    const path = item?.cover?.path || `covers/${item.id}.jpg`;
    return new URL(path, COVER_BASE).href;
  }

  function buildIntro(item) {
    const shelves = (item.bookshelves || [])
      .map(cleanShelf)
      .filter(Boolean)
      .slice(0, 2);
    const subjects = (item.subjects || []).slice(0, 3);
    const parts = [];
    if (shelves.length) parts.push(`归类于${shelves.join('、')}`);
    if (subjects.length) parts.push(`主题涉及${subjects.join('、')}`);
    return parts.length ? `${parts.join('；')}。` : '暂无主题词记录。';
  }

  function normalize(raw) {
    const authors = (raw.authors || [])
      .map((author) => ({
        name: author.name || '',
        birth: author.birth_year || '',
        death: author.death_year || '',
      }))
      .filter((author) => author.name);
    const id = Number(raw.id);
    if (!Number.isFinite(id)) return null;
    return {
      id,
      raw,
      title: cleanTitle(raw.title) || `作品 #${id}`,
      authors,
      authorNames: authors.map((author) => author.name).join('；') || '佚名',
      type: resolveType(raw),
      year: shortYear(raw),
      languageKey: languageKey(raw),
      languageLabel: languageLabel(raw),
      subjects: raw.subjects || [],
      shelves: (raw.bookshelves || []).map(cleanShelf).filter(Boolean),
      lcc: raw?.opds?.lcc_codes || [],
      rights: raw?.opds?.rights || 'Public domain in the USA.',
      downloads: Number(raw.download_count || 0),
      sourceUrl: raw?.opds?.source_url || `https://www.gutenberg.org/ebooks/${id}`,
      coverUrl: coverUrl(raw),
      hasCover: raw?.cover?.download_ok !== false && Boolean(raw?.cover?.path),
      intro: buildIntro(raw),
    };
  }

  function formatNumber(value) {
    return Number(value || 0).toLocaleString('zh-CN');
  }

  function formatCompact(value) {
    const number = Number(value || 0);
    if (number >= 1000000) return `${(number / 1000000).toFixed(1)}M`;
    if (number >= 10000) return `${(number / 10000).toFixed(1)}万`;
    return formatNumber(number);
  }

  function countBy(items, keyFn) {
    const map = new Map();
    for (const item of items) {
      const key = keyFn(item);
      map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  }

  function initCharts() {
    if (!window.echarts) {
      throw new Error('ECharts 未加载，请检查 vendor/echarts.min.js 是否存在。');
    }
    state.charts.type = window.echarts.init($('typeChart'), null, { renderer: 'canvas' });
    state.charts.language = window.echarts.init($('languageChart'), null, { renderer: 'canvas' });
    state.charts.year = window.echarts.init($('yearChart'), null, { renderer: 'canvas' });
  }

  function resizeCharts() {
    Object.values(state.charts).forEach((chart) => chart?.resize());
  }

  function baseTooltip() {
    return {
      trigger: 'item',
      backgroundColor: 'rgba(22, 40, 34, 0.96)',
      borderColor: 'rgba(200, 155, 92, 0.5)',
      borderWidth: 1,
      textStyle: { color: '#f8f3e8', fontSize: 12 },
      extraCssText: 'border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.18);',
    };
  }

  function emptyGraphic(text) {
    return {
      type: 'text',
      left: 'center',
      top: 'middle',
      style: {
        text,
        fill: '#8a8375',
        fontSize: 14,
        fontFamily: 'Songti SC, serif',
      },
    };
  }

  function renderTypeChart(items) {
    const counts = countBy(items, (item) => item.type);
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const names = rows.map(([name]) => typeLabel(name));
    const values = rows.map(([, value]) => value);
    const max = Math.max(1, ...values);
    const option = {
      animationDuration: 500,
      tooltip: {
        ...baseTooltip(),
        formatter: (params) => `${escapeHtml(params.name)}<br/><b>${params.value}</b> 部作品`,
      },
      grid: { left: 12, right: 42, top: 10, bottom: 10, containLabel: true },
      xAxis: { type: 'value', show: false, max },
      yAxis: {
        type: 'category',
        inverse: true,
        data: names,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#4f5d54', fontSize: 11 },
      },
      series: [
        {
          name: '作品类型',
          type: 'bar',
          barWidth: 14,
          showBackground: true,
          backgroundStyle: { color: '#ece5d8', borderRadius: 7 },
          data: rows.map(([name, value]) => ({
            value,
            itemStyle: {
              color: TYPE_COLORS[name] || '#1d5a48',
              borderRadius: [0, 7, 7, 0],
            },
          })),
          label: {
            show: true,
            position: 'right',
            color: '#34453d',
            fontSize: 11,
            formatter: '{c} 部',
          },
        },
      ],
      graphic: items.length ? [] : [emptyGraphic('当前筛选下暂无类型数据')],
    };
    state.charts.type.setOption(option, { notMerge: true });
  }

  function renderLanguageChart(items) {
    const counts = countBy(items, (item) => item.languageLabel);
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const total = items.length;
    const option = {
      animationDuration: 500,
      color: PALETTE,
      tooltip: {
        ...baseTooltip(),
        formatter: (params) => `${escapeHtml(params.name)}<br/><b>${params.value}</b> 部作品 · ${params.percent}%`,
      },
      legend: {
        type: 'scroll',
        bottom: 0,
        left: 'center',
        icon: 'circle',
        itemWidth: 9,
        itemHeight: 9,
        textStyle: { color: '#4f5d54', fontSize: 10 },
      },
      graphic: items.length
        ? [
            {
              type: 'text',
              left: 'center',
              top: '37%',
              style: {
                text: String(total),
                fill: '#183a31',
                fontSize: 28,
                fontWeight: 700,
                fontFamily: 'Georgia, serif',
                textAlign: 'center',
              },
            },
            {
              type: 'text',
              left: 'center',
              top: '46%',
              style: {
                text: '部作品',
                fill: '#7d8074',
                fontSize: 11,
                textAlign: 'center',
              },
            },
          ]
        : [emptyGraphic('当前筛选下暂无语言数据')],
      series: [
        {
          name: '语言分布',
          type: 'pie',
          radius: ['43%', '65%'],
          center: ['50%', '42%'],
          minAngle: 2,
          avoidLabelOverlap: true,
          itemStyle: { borderColor: '#fbf8f0', borderWidth: 3, borderRadius: 4 },
          label: { show: false },
          emphasis: { scale: true, scaleSize: 5, label: { show: false } },
          data: rows.map(([name, value]) => ({ name, value })),
        },
      ],
    };
    state.charts.language.setOption(option, { notMerge: true });
  }

  function renderYearChart(items) {
    const years = items.map((item) => item.year).filter(Boolean);
    if (!years.length) {
      state.charts.year.setOption(
        {
          graphic: [emptyGraphic('当前筛选下暂无年份数据')],
          series: [],
          xAxis: { show: false },
          yAxis: { show: false },
        },
        { notMerge: true },
      );
      return;
    }
    const numbers = years.map(Number);
    const min = Math.min(...numbers);
    const max = Math.max(...numbers);
    const range = Array.from({ length: max - min + 1 }, (_, index) => String(min + index));
    const counts = countBy(items, (item) => item.year);
    const values = range.map((year) => counts.get(year) || 0);

    const option = {
      animationDuration: 500,
      color: ['#1d5a48'],
      tooltip: {
        ...baseTooltip(),
        trigger: 'axis',
        axisPointer: { type: 'line', lineStyle: { color: '#c28b4e' } },
        formatter: (params) => {
          const point = params?.[0];
          return `Gutenberg 收录年份 ${point?.axisValue || ''}<br/><b>${point?.value || 0}</b> 部作品`;
        },
      },
      grid: { left: 44, right: 24, top: 18, bottom: 28 },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: range,
        axisLine: { lineStyle: { color: '#cfc7b7' } },
        axisTick: { show: false },
        axisLabel: { color: '#787d72', fontSize: 10, interval: 'auto' },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        splitLine: { lineStyle: { color: '#e8e1d4', type: 'dashed' } },
        axisLabel: { color: '#787d72', fontSize: 10 },
      },
      series: [
        {
          name: '收录年份',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 5,
          lineStyle: { width: 2.2, color: '#1d5a48' },
          itemStyle: { color: '#1d5a48', borderColor: '#fbf8f0', borderWidth: 2 },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(29,90,72,.23)' },
                { offset: 1, color: 'rgba(29,90,72,.01)' },
              ],
            },
          },
          data: values,
        },
      ],
    };
    state.charts.year.setOption(option, { notMerge: true });
  }

  function renderCharts() {
    if (!state.charts.type) return;
    renderTypeChart(state.filtered);
    renderLanguageChart(state.filtered);
    renderYearChart(state.filtered);
  }

  function renderStats() {
    const authors = new Set();
    state.items.forEach((item) => item.authors.forEach((author) => authors.add(author.name)));
    const types = new Set(state.items.map((item) => item.type));
    const covers = state.items.filter((item) => item.hasCover).length;
    $('totalWorks').textContent = formatNumber(state.items.length);
    $('totalAuthors').textContent = formatNumber(authors.size);
    $('totalTypes').textContent = formatNumber(types.size);
    $('totalCovers').textContent = formatNumber(covers);
    $('topWorkCount').textContent = `${state.items.length} 部作品`;
  }

  function addOption(select, value, label) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    select.appendChild(option);
  }

  function populateFilters() {
    const typeCounts = countBy(state.items, (item) => item.type);
    const yearCounts = countBy(state.items, (item) => item.year);
    const languageCounts = countBy(state.items, (item) => item.languageKey);

    const typeSelect = $('typeFilter');
    typeSelect.replaceChildren();
    addOption(typeSelect, '', '全部类型');
    [...typeCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .forEach(([value, count]) => addOption(typeSelect, value, `${typeLabel(value)}（${count}）`));

    const yearSelect = $('yearFilter');
    yearSelect.replaceChildren();
    addOption(yearSelect, '', '全部年份');
    [...yearCounts.entries()]
      .filter(([year]) => year)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .forEach(([year, count]) => addOption(yearSelect, year, `${year}（${count}）`));

    const languageSelect = $('languageFilter');
    languageSelect.replaceChildren();
    addOption(languageSelect, '', '全部语言');
    [...languageCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .forEach(([key, count]) => {
        const item = state.items.find((entry) => entry.languageKey === key);
        const label = item ? item.languageLabel : key;
        addOption(languageSelect, key, `${label}（${count}）`);
      });
  }

  function applyFilters() {
    const keyword = state.search.trim().toLowerCase();
    state.filtered = state.items.filter((item) => {
      if (keyword) {
        const haystack = `${item.title} ${item.authorNames}`.toLowerCase();
        if (!haystack.includes(keyword)) return false;
      }
      if (state.type && item.type !== state.type) return false;
      if (state.year && item.year !== state.year) return false;
      if (state.language && item.languageKey !== state.language) return false;
      return true;
    });
    renderCharts();
    renderCards();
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
      article.className = 'work-card';
      article.tabIndex = 0;
      article.dataset.id = String(item.id);
      article.setAttribute('role', 'button');
      article.setAttribute('aria-label', `查看 ${item.title} 详情`);
      article.innerHTML = `
        <div class="card-cover${item.hasCover ? '' : ' is-missing'}">
          ${
            item.hasCover
              ? `<img src="${escapeHtml(item.coverUrl)}" alt="${escapeHtml(item.title)} 封面" loading="lazy" decoding="async" />`
              : ''
          }
          <span class="card-type">${escapeHtml(typeLabel(item.type))}</span>
          <span class="card-download">${escapeHtml(formatCompact(item.downloads))} 次下载</span>
          <div class="cover-placeholder"${item.hasCover ? ' hidden' : ''}>
            <span>文澜</span>
            <small>封面暂缺</small>
          </div>
        </div>
        <div class="card-body">
          <h3 title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</h3>
          <p class="card-author" title="${escapeHtml(item.authorNames)}">${escapeHtml(item.authorNames)}</p>
          <div class="card-meta">
            <span>${item.year ? `${escapeHtml(item.year)} 收录` : '年份未知'}</span>
            <span>·</span>
            <span>${escapeHtml(item.languageLabel)}</span>
          </div>
          <p class="card-intro" title="${escapeHtml(item.intro)}">${escapeHtml(item.intro)}</p>
        </div>
      `;

      const image = article.querySelector('img');
      if (image) {
        image.addEventListener('error', () => {
          const cover = article.querySelector('.card-cover');
          if (!cover) return;
          cover.classList.add('is-missing');
          image.remove();
          const placeholder = cover.querySelector('.cover-placeholder');
          if (placeholder) placeholder.hidden = false;
        });
      }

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

  function setChipList(container, values) {
    container.replaceChildren();
    if (!values.length) {
      const empty = document.createElement('span');
      empty.className = 'chip';
      empty.textContent = '暂无记录';
      container.appendChild(empty);
      return;
    }
    values.forEach((value) => {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.textContent = value;
      container.appendChild(chip);
    });
  }

  function openDetail(id, trigger) {
    const item = state.items.find((entry) => entry.id === id);
    if (!item) return;
    state.lastFocus = trigger || document.activeElement;
    $('modalId').textContent = `WORK #${item.id} · GUTENBERG`;
    $('modalTitle').textContent = item.title;
    $('modalAuthor').textContent = item.authorNames;
    $('modalType').textContent = typeLabel(item.type);
    $('modalYear').textContent = item.year || '年份未知';
    $('modalLanguage').textContent = item.languageLabel;
    $('modalDownloads').textContent = formatNumber(item.downloads);
    $('modalIntro').textContent = item.intro;
    $('modalRights').textContent = item.rights;
    $('modalSource').href = item.sourceUrl;

    const life = item.authors
      .map((author) => {
        if (author.birth || author.death) {
          return `${author.name}（${author.birth || '?'}—${author.death || '?'}）`;
        }
        return author.name;
      })
      .join('；');
    $('modalLife').textContent = life;

    setChipList($('modalSubjects'), item.subjects);
    setChipList($('modalShelves'), item.shelves);
    setChipList($('modalLcc'), item.lcc);
    $('modalLccSection').hidden = item.lcc.length === 0;

    const cover = $('modalCover');
    const coverWrap = cover.parentElement;
    coverWrap.classList.toggle('is-missing', !item.hasCover);
    cover.removeAttribute('src');
    cover.alt = `${item.title} 封面`;
    if (item.hasCover) {
      cover.src = item.coverUrl;
      cover.onerror = () => {
        coverWrap.classList.add('is-missing');
        cover.removeAttribute('src');
        $('modalCoverPlaceholder').hidden = false;
      };
    } else {
      cover.onerror = null;
    }
    $('modalCoverPlaceholder').hidden = item.hasCover;

    const modal = $('detailModal');
    modal.hidden = false;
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

  function resetFilters() {
    state.search = '';
    state.type = '';
    state.year = '';
    state.language = '';
    $('searchInput').value = '';
    $('typeFilter').value = '';
    $('yearFilter').value = '';
    $('languageFilter').value = '';
    applyFilters();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function loadData() {
    $('errorPanel').hidden = true;
    $('loading').hidden = false;
    try {
      const response = await fetch(DATA_URL, { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`selected.json 请求失败（HTTP ${response.status}）`);
      }
      const raw = await response.json();
      if (!Array.isArray(raw)) {
        throw new Error('selected.json 根节点不是数组，无法读取作品列表');
      }
      state.items = raw.map(normalize).filter(Boolean);
      if (!state.items.length) {
        throw new Error('selected.json 中没有可用作品记录');
      }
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
    $('typeFilter').addEventListener('change', (event) => {
      state.type = event.target.value;
      applyFilters();
    });
    $('yearFilter').addEventListener('change', (event) => {
      state.year = event.target.value;
      applyFilters();
    });
    $('languageFilter').addEventListener('change', (event) => {
      state.language = event.target.value;
      applyFilters();
    });
    $('resetFilters').addEventListener('click', resetFilters);
    $('retryLoad').addEventListener('click', () => loadData());

    $('detailModal').addEventListener('click', (event) => {
      if (event.target instanceof HTMLElement && event.target.dataset.close === 'true') {
        closeDetail();
      }
    });
    $('modalClose').addEventListener('click', closeDetail);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeDetail();
    });
    window.addEventListener('resize', resizeCharts);
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || window.location.protocol === 'file:') return;
    const register = () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // PWA 离线能力不是核心功能；注册失败时页面仍可正常使用。
      });
    };
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
  }

  function boot() {
    try {
      initCharts();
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
