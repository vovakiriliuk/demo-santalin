(() => {
  'use strict';

  const STORAGE_CART_KEY = 'santalin_demo_cart_v1';
  const STORAGE_LIKES_KEY = 'santalin_demo_likes_v1';

  const STATIC_SECTIONS = [
    { tab: 'catalog', title: 'Каталог товарів', keywords: 'каталог сантехніка змішувачі кераміка ванна душ меблі' },
    { tab: 'projects', title: 'Проєкти та портфоліо', keywords: 'проєкти портфоліо приклади дизайн ванна кімната чернівці' },
    { tab: 'about', title: 'Про нас — магазин Santalin', keywords: 'про нас магазин компанія шоурум гарантія' },
    { tab: 'delivery', title: 'Доставка і оплата', keywords: 'доставка оплата нова пошта самовивіз гарантія умови' },
    { tab: 'contacts', title: 'Контакти, карта, Instagram, форма', keywords: 'контакти адреса карта google maps instagram форма графік чернівці' }
  ];

  const state = {
    products: [],
    projects: [],
    activeTab: 'catalog',
    activeCategory: 'Усі',
    onlyFavorites: false,
    sortBy: 'popular',
    searchQuery: '',
    cardQuantities: {},
    likes: loadJsonStorage(STORAGE_LIKES_KEY, []),
    cart: loadJsonStorage(STORAGE_CART_KEY, [])
  };

  // DOM Elements
  const els = {
    tabButtons: document.querySelectorAll('.nav-tab'),
    tabPanels: document.querySelectorAll('.tab-panel'),
    tabLinks: document.querySelectorAll('[data-tab-link]'),

    searchWrap: document.getElementById('globalSearchWrap'),
    searchInput: document.getElementById('globalSearchInput'),
    searchClearBtn: document.getElementById('searchClearBtn'),
    searchResults: document.getElementById('globalSearchResults'),

    headerFavBtn: document.getElementById('headerFavBtn'),
    favCountBadge: document.getElementById('favCountBadge'),
    openCartBtn: document.getElementById('openCartBtn'),
    cartCountBadge: document.getElementById('cartCountBadge'),

    categoryFilters: document.getElementById('categoryFilters'),
    filterFavToggle: document.getElementById('filterFavToggle'),
    sortSelect: document.getElementById('sortSelect'),
    catalogCounter: document.getElementById('catalogCounter'),
    productsGrid: document.getElementById('productsGrid'),
    catalogEmptyState: document.getElementById('catalogEmptyState'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),

    projectsGrid: document.getElementById('projectsGrid'),

    productModalBackdrop: document.getElementById('productModalBackdrop'),
    productModalBody: document.getElementById('productModalBody'),
    closeProductModalBtn: document.getElementById('closeProductModalBtn'),

    cartBackdrop: document.getElementById('cartBackdrop'),
    closeCartBtn: document.getElementById('closeCartBtn'),
    cartItemsContainer: document.getElementById('cartItemsContainer'),
    cartFooter: document.getElementById('cartFooter'),
    cartTotalPrice: document.getElementById('cartTotalPrice'),
    checkoutForm: document.getElementById('checkoutForm'),
    checkoutName: document.getElementById('checkoutName'),
    checkoutPhone: document.getElementById('checkoutPhone'),

    requestModalBackdrop: document.getElementById('requestModalBackdrop'),
    closeRequestModalBtn: document.getElementById('closeRequestModalBtn'),
    requestModalTitle: document.getElementById('requestModalTitle'),
    requestModalSub: document.getElementById('requestModalSub'),
    requestModalForm: document.getElementById('requestModalForm'),
    modalFormType: document.getElementById('modalFormType'),
    modalSubmitBtn: document.getElementById('modalSubmitBtn'),
    reqName: document.getElementById('reqName'),
    reqComment: document.getElementById('reqComment'),

    contactsRequestForm: document.getElementById('contactsRequestForm'),
    contactsFormType: document.getElementById('contactsFormType'),
    contactsName: document.getElementById('contactsName'),
    contactsSubmitBtn: document.getElementById('contactsSubmitBtn'),

    toastContainer: document.getElementById('toastContainer')
  };

  let revealObserver = null;

  function loadJsonStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJsonStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors in private mode
    }
  }

  function formatPrice(amount) {
    return `${Number(amount).toLocaleString('uk-UA')} грн`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    els.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 2800);
  }

  async function loadData() {
    try {
      const [prodRes, projRes] = await Promise.all([
        fetch('data/products.json'),
        fetch('data/projects.json')
      ]);
      if (!prodRes.ok || !projRes.ok) {
        throw new Error('HTTP load error');
      }
      state.products = await prodRes.json();
      state.projects = await projRes.json();
    } catch {
      state.products = Array.isArray(window.SANTALIN_FALLBACK_PRODUCTS)
        ? window.SANTALIN_FALLBACK_PRODUCTS
        : [];
      state.projects = Array.isArray(window.SANTALIN_FALLBACK_PROJECTS)
        ? window.SANTALIN_FALLBACK_PROJECTS
        : [];
    }

    state.products.forEach((p) => {
      state.cardQuantities[p.id] = 1;
    });
  }

  /* Scroll Reveal */
  function initScrollReveal() {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
      return;
    }

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    observeReveals();
  }

  function observeReveals() {
    const nodes = document.querySelectorAll('.tab-panel.is-active .reveal:not(.is-visible)');
    if (!revealObserver) {
      nodes.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    nodes.forEach((el) => revealObserver.observe(el));
  }

  /* Tabs */
  function switchTab(tabName, updateHash = true) {
    const validTabs = ['catalog', 'projects', 'about', 'delivery', 'contacts'];
    const target = validTabs.includes(tabName) ? tabName : 'catalog';
    state.activeTab = target;

    els.tabButtons.forEach((btn) => {
      const isCurrent = btn.dataset.tab === target;
      btn.classList.toggle('is-active', isCurrent);
      btn.setAttribute('aria-selected', String(isCurrent));
    });

    els.tabPanels.forEach((panel) => {
      const isCurrent = panel.id === `panel-${target}`;
      panel.classList.toggle('is-active', isCurrent);
      panel.hidden = !isCurrent;
    });

    if (updateHash) {
      history.replaceState(null, '', `#${target}`);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    observeReveals();
  }

  /* Categories & Catalog */
  function renderCategories() {
    const categories = ['Усі', ...new Set(state.products.map((p) => p.category))];
    els.categoryFilters.innerHTML = categories
      .map((cat) => {
        const activeClass = state.activeCategory === cat ? 'is-active' : '';
        return `<button type="button" class="cat-pill ${activeClass}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`;
      })
      .join('');
  }

  function getFilteredProducts() {
    const q = state.searchQuery.trim().toLowerCase();

    let list = state.products.filter((product) => {
      if (state.activeCategory !== 'Усі' && product.category !== state.activeCategory) {
        return false;
      }
      if (state.onlyFavorites && !state.likes.includes(product.id)) {
        return false;
      }
      if (q) {
        const haystack = [
          product.name,
          product.sku,
          product.category,
          product.description,
          product.color,
          product.material
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    switch (state.sortBy) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'name-asc':
        list.sort((a, b) => a.name.localeCompare(b.name, 'uk'));
        break;
      default:
        list.sort((a, b) => (b.popular || 0) - (a.popular || 0));
        break;
    }

    return list;
  }

  function renderCatalog() {
    const list = getFilteredProducts();
    els.catalogCounter.textContent = `Показано: ${list.length} з ${state.products.length}`;

    if (list.length === 0) {
      els.productsGrid.innerHTML = '';
      els.catalogEmptyState.hidden = false;
      return;
    }

    els.catalogEmptyState.hidden = true;
    els.productsGrid.innerHTML = list
      .map((product) => {
        const isLiked = state.likes.includes(product.id);
        const qty = state.cardQuantities[product.id] || 1;
        const badgeClass = product.oldPrice ? 'product-badge badge-sale' : 'product-badge';

        return `
          <article class="product-card reveal is-visible" data-product-id="${escapeHtml(product.id)}">
            <div class="product-media" data-open-product="${escapeHtml(product.id)}">
              <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">
              ${product.badge ? `<span class="${badgeClass}">${escapeHtml(product.badge)}</span>` : ''}
              <button
                type="button"
                class="like-btn ${isLiked ? 'is-liked' : ''}"
                data-like-id="${escapeHtml(product.id)}"
                aria-label="${isLiked ? 'Прибрати з обраного' : 'Додати в обране'}"
                aria-pressed="${isLiked}"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
              </button>
            </div>

            <div class="product-body">
              <div class="product-meta-row">
                <span>${escapeHtml(product.category)} &bull; ${escapeHtml(product.sku)}</span>
                <span class="stock-dot ${product.inStock ? '' : 'is-preorder'}">
                  ${product.inStock ? 'В наявності' : 'Під замовлення'}
                </span>
              </div>

              <h3 class="product-title" data-open-product="${escapeHtml(product.id)}">${escapeHtml(product.name)}</h3>
              <p class="product-desc">${escapeHtml(product.description)}</p>

              <div class="product-price-row">
                <span class="price-current">${formatPrice(product.price)}</span>
                ${product.oldPrice ? `<span class="price-old">${formatPrice(product.oldPrice)}</span>` : ''}
              </div>

              <div class="product-controls">
                <div class="qty-stepper" aria-label="Кількість">
                  <button type="button" class="qty-btn" data-qty-dec="${escapeHtml(product.id)}" aria-label="Зменшити кількість">&minus;</button>
                  <span class="qty-value" data-qty-val="${escapeHtml(product.id)}">${qty}</span>
                  <button type="button" class="qty-btn" data-qty-inc="${escapeHtml(product.id)}" aria-label="Збільшити кількість">+</button>
                </div>
                <button type="button" class="btn btn-primary add-to-cart-btn" data-add-cart="${escapeHtml(product.id)}">
                  Додати до кошика
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  /* Projects */
  function renderProjects() {
    els.projectsGrid.innerHTML = state.projects
      .map((proj) => {
        const itemsHtml = (proj.itemsUsed || [])
          .map((item) => `<li>${escapeHtml(item)}</li>`)
          .join('');
        return `
          <article class="project-card reveal">
            <img src="${escapeHtml(proj.image)}" alt="${escapeHtml(proj.title)}" loading="lazy">
            <div class="project-body">
              <div class="project-tags">
                <span class="project-tag">${escapeHtml(proj.category)}</span>
                <span class="project-tag">${escapeHtml(proj.location)}</span>
                <span class="project-tag">${escapeHtml(proj.area)} &bull; ${escapeHtml(proj.year)}</span>
              </div>
              <h3>${escapeHtml(proj.title)}</h3>
              <p>${escapeHtml(proj.summary)}</p>
              ${itemsHtml ? `<ul class="project-items">${itemsHtml}</ul>` : ''}
            </div>
          </article>
        `;
      })
      .join('');
  }

  /* Likes */
  function toggleLike(productId) {
    const idx = state.likes.indexOf(productId);
    if (idx === -1) {
      state.likes.push(productId);
      showToast('Додано в обране');
    } else {
      state.likes.splice(idx, 1);
      showToast('Прибрано з обраного');
    }
    saveJsonStorage(STORAGE_LIKES_KEY, state.likes);
    updateBadges();
    renderCatalog();
  }

  function updateBadges() {
    els.favCountBadge.textContent = String(state.likes.length);
    const totalItems = state.cart.reduce((sum, item) => sum + item.qty, 0);
    els.cartCountBadge.textContent = String(totalItems);
  }

  /* Cart */
  function addToCart(productId, qtyToAdd) {
    const product = state.products.find((p) => p.id === productId);
    if (!product) return;

    const existing = state.cart.find((item) => item.id === productId);
    if (existing) {
      existing.qty += qtyToAdd;
    } else {
      state.cart.push({ id: productId, qty: qtyToAdd });
    }

    saveJsonStorage(STORAGE_CART_KEY, state.cart);
    updateBadges();
    renderCart();
    showToast(`«${product.name}» (${qtyToAdd} ${product.unit}) додано до кошика`);
  }

  function updateCartItemQty(productId, delta) {
    const item = state.cart.find((c) => c.id === productId);
    if (!item) return;

    item.qty += delta;
    if (item.qty <= 0) {
      state.cart = state.cart.filter((c) => c.id !== productId);
    }
    saveJsonStorage(STORAGE_CART_KEY, state.cart);
    updateBadges();
    renderCart();
  }

  function removeCartItem(productId) {
    state.cart = state.cart.filter((c) => c.id !== productId);
    saveJsonStorage(STORAGE_CART_KEY, state.cart);
    updateBadges();
    renderCart();
  }

  function renderCart() {
    if (state.cart.length === 0) {
      els.cartItemsContainer.innerHTML = `
        <div class="cart-empty">
          <p>Ваш кошик поки порожній.</p>
          <p>Додайте товари з каталогу, щоб сформувати замовлення.</p>
        </div>
      `;
      els.cartTotalPrice.textContent = '0 грн';
      els.cartFooter.hidden = true;
      return;
    }

    els.cartFooter.hidden = false;
    let total = 0;

    els.cartItemsContainer.innerHTML = state.cart
      .map((entry) => {
        const product = state.products.find((p) => p.id === entry.id);
        if (!product) return '';
        const lineSum = product.price * entry.qty;
        total += lineSum;

        return `
          <div class="cart-item">
            <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}">
            <div class="cart-item-info">
              <div class="cart-item-top">
                <span class="cart-item-title">${escapeHtml(product.name)}</span>
                <button type="button" class="cart-remove-btn" data-cart-remove="${escapeHtml(product.id)}" aria-label="Видалити товар">&times;</button>
              </div>
              <div class="cart-item-bottom">
                <div class="qty-stepper">
                  <button type="button" class="qty-btn" data-cart-dec="${escapeHtml(product.id)}" aria-label="Зменшити">&minus;</button>
                  <span class="qty-value">${entry.qty}</span>
                  <button type="button" class="qty-btn" data-cart-inc="${escapeHtml(product.id)}" aria-label="Збільшити">+</button>
                </div>
                <span class="cart-item-sum">${formatPrice(lineSum)}</span>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    els.cartTotalPrice.textContent = formatPrice(total);
  }

  function openCart() {
    renderCart();
    els.cartBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    els.cartBackdrop.hidden = true;
    if (els.productModalBackdrop.hidden) {
      document.body.style.overflow = '';
    }
  }

  /* Product Modal */
  function openProductModal(productId) {
    const product = state.products.find((p) => p.id === productId);
    if (!product) return;

    const isLiked = state.likes.includes(product.id);
    const qty = state.cardQuantities[product.id] || 1;
    const specsRows = Object.entries(product.specs || {})
      .map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`)
      .join('');

    els.productModalBody.innerHTML = `
      <div class="modal-product-grid">
        <div class="modal-product-img">
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}">
        </div>
        <div>
          <div class="product-meta-row">
            <span>${escapeHtml(product.category)} &bull; Арт. ${escapeHtml(product.sku)}</span>
            <span class="stock-dot ${product.inStock ? '' : 'is-preorder'}">
              ${product.inStock ? 'В наявності' : 'Під замовлення'}
            </span>
          </div>
          <h2 id="modalProductTitle" style="margin: 4px 0 10px; font-size: 1.35rem;">${escapeHtml(product.name)}</h2>
          <p style="margin: 0 0 14px; color: var(--text-muted); font-size: 0.92rem;">${escapeHtml(product.description)}</p>

          <div class="product-price-row">
            <span class="price-current" style="font-size: 1.4rem;">${formatPrice(product.price)}</span>
            ${product.oldPrice ? `<span class="price-old">${formatPrice(product.oldPrice)}</span>` : ''}
          </div>

          <table class="specs-table">
            <tbody>
              <tr><td>Колір</td><td>${escapeHtml(product.color)}</td></tr>
              <tr><td>Матеріал</td><td>${escapeHtml(product.material)}</td></tr>
              <tr><td>Гарантія</td><td>${escapeHtml(product.warranty)}</td></tr>
              ${specsRows}
            </tbody>
          </table>

          <div class="product-controls">
            <div class="qty-stepper">
              <button type="button" class="qty-btn" data-modal-dec="${escapeHtml(product.id)}">&minus;</button>
              <span class="qty-value" id="modalQtyValue">${qty}</span>
              <button type="button" class="qty-btn" data-modal-inc="${escapeHtml(product.id)}">+</button>
            </div>
            <button type="button" class="btn btn-primary add-to-cart-btn" data-modal-add="${escapeHtml(product.id)}">
              Додати до кошика
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-modal-like="${escapeHtml(product.id)}">
              ${isLiked ? 'В обраному ♥' : 'В обране ♡'}
            </button>
          </div>
        </div>
      </div>
    `;

    els.productModalBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeProductModal() {
    els.productModalBackdrop.hidden = true;
    if (els.cartBackdrop.hidden) {
      document.body.style.overflow = '';
    }
  }

  /* Global Search */
  function renderGlobalSearch(query) {
    const q = query.trim().toLowerCase();
    els.searchClearBtn.hidden = q.length === 0;

    if (!q) {
      els.searchResults.hidden = true;
      els.searchInput.setAttribute('aria-expanded', 'false');
      return;
    }

    const matchedProducts = state.products
      .filter((p) =>
        `${p.name} ${p.sku} ${p.category} ${p.description} ${p.color}`.toLowerCase().includes(q)
      )
      .slice(0, 6);

    const matchedProjects = state.projects
      .filter((pr) =>
        `${pr.title} ${pr.location} ${pr.category} ${pr.summary}`.toLowerCase().includes(q)
      )
      .slice(0, 3);

    const matchedSections = STATIC_SECTIONS.filter((sec) =>
      `${sec.title} ${sec.keywords}`.toLowerCase().includes(q)
    );

    if (matchedProducts.length === 0 && matchedProjects.length === 0 && matchedSections.length === 0) {
      els.searchResults.innerHTML = `<div class="search-empty">Нічого не знайдено за запитом «${escapeHtml(query)}»</div>`;
      els.searchResults.hidden = false;
      els.searchInput.setAttribute('aria-expanded', 'true');
      return;
    }

    let html = '';

    if (matchedProducts.length > 0) {
      html += `<div class="search-group-title">Товари</div>`;
      html += matchedProducts
        .map(
          (p) => `
          <button type="button" class="search-result-item" data-search-product="${escapeHtml(p.id)}">
            <div>
              <span class="search-result-title">${escapeHtml(p.name)}</span>
              <span class="search-result-sub">${escapeHtml(p.category)} &bull; ${escapeHtml(p.sku)}</span>
            </div>
            <span class="search-result-price">${formatPrice(p.price)}</span>
          </button>
        `
        )
        .join('');
    }

    if (matchedProjects.length > 0) {
      html += `<div class="search-group-title">Проєкти</div>`;
      html += matchedProjects
        .map(
          (pr) => `
          <button type="button" class="search-result-item" data-search-tab="projects">
            <div>
              <span class="search-result-title">${escapeHtml(pr.title)}</span>
              <span class="search-result-sub">${escapeHtml(pr.location)} &bull; ${escapeHtml(pr.area)}</span>
            </div>
          </button>
        `
        )
        .join('');
    }

    if (matchedSections.length > 0) {
      html += `<div class="search-group-title">Розділи сайту</div>`;
      html += matchedSections
        .map(
          (sec) => `
          <button type="button" class="search-result-item" data-search-tab="${escapeHtml(sec.tab)}">
            <div>
              <span class="search-result-title">${escapeHtml(sec.title)}</span>
            </div>
          </button>
        `
        )
        .join('');
    }

    els.searchResults.innerHTML = html;
    els.searchResults.hidden = false;
    els.searchInput.setAttribute('aria-expanded', 'true');
  }

  /* Event Wiring */
  function bindEvents() {
    els.tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    els.tabLinks.forEach((el) => {
      el.addEventListener('click', (e) => {
        if (el.tagName === 'A') e.preventDefault();
        switchTab(el.dataset.tabLink);
      });
    });

    // Global Search
    els.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderGlobalSearch(state.searchQuery);
      if (state.activeTab === 'catalog') {
        renderCatalog();
      }
    });

    els.searchClearBtn.addEventListener('click', () => {
      state.searchQuery = '';
      els.searchInput.value = '';
      renderGlobalSearch('');
      renderCatalog();
      els.searchInput.focus();
    });

    els.searchResults.addEventListener('click', (e) => {
      const prodBtn = e.target.closest('[data-search-product]');
      if (prodBtn) {
        const id = prodBtn.dataset.searchProduct;
        els.searchResults.hidden = true;
        switchTab('catalog');
        openProductModal(id);
        return;
      }

      const tabBtn = e.target.closest('[data-search-tab]');
      if (tabBtn) {
        els.searchResults.hidden = true;
        switchTab(tabBtn.dataset.searchTab);
      }
    });

    document.addEventListener('click', (e) => {
      if (!els.searchWrap.contains(e.target)) {
        els.searchResults.hidden = true;
      }
    });

    // Category filter & sort
    els.categoryFilters.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-category]');
      if (!pill) return;
      state.activeCategory = pill.dataset.category;
      renderCategories();
      renderCatalog();
    });

    els.filterFavToggle.addEventListener('click', () => {
      state.onlyFavorites = !state.onlyFavorites;
      els.filterFavToggle.setAttribute('aria-pressed', String(state.onlyFavorites));
      els.headerFavBtn.classList.toggle('is-active', state.onlyFavorites);
      renderCatalog();
    });

    els.headerFavBtn.addEventListener('click', () => {
      state.onlyFavorites = !state.onlyFavorites;
      els.filterFavToggle.setAttribute('aria-pressed', String(state.onlyFavorites));
      els.headerFavBtn.classList.toggle('is-active', state.onlyFavorites);
      switchTab('catalog');
      renderCatalog();
    });

    els.sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderCatalog();
    });

    els.resetFiltersBtn.addEventListener('click', () => {
      state.activeCategory = 'Усі';
      state.onlyFavorites = false;
      state.searchQuery = '';
      els.searchInput.value = '';
      els.searchClearBtn.hidden = true;
      els.filterFavToggle.setAttribute('aria-pressed', 'false');
      els.headerFavBtn.classList.remove('is-active');
      renderCategories();
      renderCatalog();
    });

    // Product Grid Actions (Like, Stepper, Add to Cart, Quick View)
    els.productsGrid.addEventListener('click', (e) => {
      const likeBtn = e.target.closest('[data-like-id]');
      if (likeBtn) {
        toggleLike(likeBtn.dataset.likeId);
        return;
      }

      const incBtn = e.target.closest('[data-qty-inc]');
      if (incBtn) {
        const id = incBtn.dataset.qtyInc;
        state.cardQuantities[id] = (state.cardQuantities[id] || 1) + 1;
        const valEl = els.productsGrid.querySelector(`[data-qty-val="${id}"]`);
        if (valEl) valEl.textContent = String(state.cardQuantities[id]);
        return;
      }

      const decBtn = e.target.closest('[data-qty-dec]');
      if (decBtn) {
        const id = decBtn.dataset.qtyDec;
        state.cardQuantities[id] = Math.max(1, (state.cardQuantities[id] || 1) - 1);
        const valEl = els.productsGrid.querySelector(`[data-qty-val="${id}"]`);
        if (valEl) valEl.textContent = String(state.cardQuantities[id]);
        return;
      }

      const addBtn = e.target.closest('[data-add-cart]');
      if (addBtn) {
        const id = addBtn.dataset.addCart;
        const qty = state.cardQuantities[id] || 1;
        addToCart(id, qty);
        return;
      }

      const openTrigger = e.target.closest('[data-open-product]');
      if (openTrigger) {
        openProductModal(openTrigger.dataset.openProduct);
      }
    });

    // Product Modal Actions
    els.closeProductModalBtn.addEventListener('click', closeProductModal);
    els.productModalBackdrop.addEventListener('click', (e) => {
      if (e.target === els.productModalBackdrop) closeProductModal();
    });

    els.productModalBody.addEventListener('click', (e) => {
      const incBtn = e.target.closest('[data-modal-inc]');
      if (incBtn) {
        const id = incBtn.dataset.modalInc;
        state.cardQuantities[id] = (state.cardQuantities[id] || 1) + 1;
        document.getElementById('modalQtyValue').textContent = String(state.cardQuantities[id]);
        renderCatalog();
        return;
      }

      const decBtn = e.target.closest('[data-modal-dec]');
      if (decBtn) {
        const id = decBtn.dataset.modalDec;
        state.cardQuantities[id] = Math.max(1, (state.cardQuantities[id] || 1) - 1);
        document.getElementById('modalQtyValue').textContent = String(state.cardQuantities[id]);
        renderCatalog();
        return;
      }

      const addBtn = e.target.closest('[data-modal-add]');
      if (addBtn) {
        const id = addBtn.dataset.modalAdd;
        addToCart(id, state.cardQuantities[id] || 1);
        return;
      }

      const likeBtn = e.target.closest('[data-modal-like]');
      if (likeBtn) {
        const id = likeBtn.dataset.modalLike;
        toggleLike(id);
        openProductModal(id);
      }
    });

    // Cart Drawer Actions
    els.openCartBtn.addEventListener('click', openCart);
    els.closeCartBtn.addEventListener('click', closeCart);
    els.cartBackdrop.addEventListener('click', (e) => {
      if (e.target === els.cartBackdrop) closeCart();
    });

    els.cartItemsContainer.addEventListener('click', (e) => {
      const incBtn = e.target.closest('[data-cart-inc]');
      if (incBtn) {
        updateCartItemQty(incBtn.dataset.cartInc, 1);
        return;
      }

      const decBtn = e.target.closest('[data-cart-dec]');
      if (decBtn) {
        updateCartItemQty(decBtn.dataset.cartDec, -1);
        return;
      }

      const remBtn = e.target.closest('[data-cart-remove]');
      if (remBtn) {
        removeCartItem(remBtn.dataset.cartRemove);
      }
    });

    els.checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const customerName = els.checkoutName.value.trim();
      state.cart = [];
      saveJsonStorage(STORAGE_CART_KEY, state.cart);
      updateBadges();
      renderCart();
      els.checkoutForm.reset();
      closeCart();
      showToast(`Дякуємо, ${customerName || 'шановний клієнте'}! Демо-замовлення оформлено.`);
    });

    /* Request / Consultation Modal & Inline Form */
    function setModalRequestMode(mode) {
      const isApp = mode === 'application';
      els.modalFormType.value = mode;
      els.requestModalTitle.textContent = isApp ? 'Залишити заявку' : 'Замовити консультацію';
      els.requestModalSub.textContent = isApp
        ? 'Опишіть ваш проєкт або потрібні позиції — ми підготуємо добірку та розрахунок вартості.'
        : "Залиште контакти, і менеджер Santalin зв'яжеться з вами для детальної консультації.";
      els.modalSubmitBtn.textContent = isApp ? 'Надіслати заявку' : 'Замовити консультацію';

      document.querySelectorAll('[data-modal-mode]').forEach((btn) => {
        const active = btn.dataset.modalMode === mode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }

    function openRequestModal(mode = 'consultation') {
      setModalRequestMode(mode);
      els.requestModalBackdrop.hidden = false;
      document.body.style.overflow = 'hidden';
      setTimeout(() => els.reqName.focus(), 50);
    }

    function closeRequestModal() {
      els.requestModalBackdrop.hidden = true;
      if (els.cartBackdrop.hidden && els.productModalBackdrop.hidden) {
        document.body.style.overflow = '';
      }
    }

    document.addEventListener('click', (e) => {
      const openReqBtn = e.target.closest('[data-open-request]');
      if (openReqBtn) {
        openRequestModal(openReqBtn.dataset.openRequest);
        return;
      }

      const modalModeBtn = e.target.closest('[data-modal-mode]');
      if (modalModeBtn) {
        setModalRequestMode(modalModeBtn.dataset.modalMode);
        return;
      }

      const inlineModeBtn = e.target.closest('[data-inline-mode]');
      if (inlineModeBtn) {
        const mode = inlineModeBtn.dataset.inlineMode;
        const isApp = mode === 'application';
        els.contactsFormType.value = mode;
        els.contactsSubmitBtn.textContent = isApp ? 'Надіслати заявку' : 'Надіслати запит на консультацію';
        document.querySelectorAll('[data-inline-mode]').forEach((btn) => {
          const active = btn.dataset.inlineMode === mode;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-selected', String(active));
        });
      }
    });

    els.closeRequestModalBtn.addEventListener('click', closeRequestModal);
    els.requestModalBackdrop.addEventListener('click', (e) => {
      if (e.target === els.requestModalBackdrop) closeRequestModal();
    });

    els.requestModalForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = els.reqName.value.trim();
      const isApp = els.modalFormType.value === 'application';
      els.requestModalForm.reset();
      closeRequestModal();
      showToast(
        isApp
          ? `Дякуємо, ${name || 'шановний клієнте'}! Вашу заявку прийнято в роботу.`
          : `Дякуємо, ${name || 'шановний клієнте'}! Запит на консультацію надіслано.`
      );
    });

    els.contactsRequestForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = els.contactsName.value.trim();
      const isApp = els.contactsFormType.value === 'application';
      els.contactsRequestForm.reset();
      showToast(
        isApp
          ? `Дякуємо, ${name || 'шановний клієнте'}! Вашу заявку прийнято.`
          : `Дякуємо, ${name || 'шановний клієнте'}! Менеджер зв'яжеться з вами найближчим часом.`
      );
    });

    // Keyboard Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        els.searchResults.hidden = true;
        closeProductModal();
        closeRequestModal();
        closeCart();
      }
    });
  }

  async function init() {
    await loadData();
    renderCategories();
    renderCatalog();
    renderProjects();
    updateBadges();
    bindEvents();

    const initialHash = window.location.hash.replace('#', '');
    if (initialHash) {
      switchTab(initialHash, false);
    }

    initScrollReveal();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
