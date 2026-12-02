(function () {
  "use strict";

  const flashTrack = document.querySelector("#flashSaleTrack .products-carousel-track");
  const bestGrid = document.getElementById("bestSellingGrid");
  const exploreGrid = document.getElementById("exploreProductsGrid");
  const explorePrevBtn = document.querySelector(".explore-section .nav-arrow-btn[aria-label*='trước']");
  const exploreNextBtn = document.querySelector(".explore-section .nav-arrow-btn[aria-label*='sau']");
  const filterStatusEl = document.getElementById("categoryFilterStatus");
  const activeBadgeEl = document.getElementById("activeCategoryBadge");
  const activeCountEl = document.getElementById("activeCategoryCount");
  const clearFilterBtn = document.getElementById("clearCategoryFilterBtn");

  const FALLBACK_IMAGE =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='240'%3E%3Crect width='100%25' height='100%25' fill='%23f5f5f5'/%3E%3Cpath d='M110 150h100l-15-50h-70z' fill='none' stroke='%23999' stroke-width='6'/%3E%3C/svg%3E";

  const esc = window.T1ShopFormat ? window.T1ShopFormat.escapeHtml : function (v) { return String(v ?? ""); };
  const formatMoney = window.T1ShopFormat
    ? window.T1ShopFormat.money
    : function (v) { return (Number(v) || 0).toLocaleString("vi-VN") + " ₫"; };

  const FALLBACK_PRODUCTS = [
    { id: 1, name: "HAVIT HV-G92 Gamepad", price: 390000, rating: 4.8, category_id: 1, image_url: "../assets/images/products/Frame 611.png", variants: [{ id: 101, stock: 24 }] },
    { id: 2, name: "AK-900 Wired Keyboard", price: 960000, rating: 4.9, category_id: 1, image_url: "../assets/images/products/Frame 612.png", variants: [{ id: 102, stock: 15 }] },
    { id: 3, name: "IPS LCD Gaming Monitor", price: 3700000, rating: 4.7, category_id: 2, image_url: "../assets/images/products/Frame 613.png", variants: [{ id: 103, stock: 9 }] },
    { id: 4, name: "RGB Liquid CPU Cooler", price: 1600000, rating: 4.6, category_id: 1, image_url: "../assets/images/products/Frame 610.png", variants: [{ id: 104, stock: 12 }] },
    { id: 5, name: "T1 Reversible Jacket", price: 1150000, rating: 4.9, category_id: 3, image_url: "../assets/images/products/Frame 605.png", variants: [{ id: 105, stock: 18 }] },
    { id: 6, name: "S-Series Comfort Chair", price: 2450000, rating: 4.7, category_id: 2, image_url: "../assets/images/products/Frame 614.png", variants: [{ id: 106, stock: 7 }] },
    { id: 7, name: "GP11 Shooter Gamepad", price: 660000, rating: 4.8, category_id: 1, image_url: "../assets/images/products/GP11_PRD3 1.png", variants: [{ id: 107, stock: 21 }] },
    { id: 8, name: "Travel Duffel Bag", price: 790000, rating: 4.5, category_id: 5, image_url: "../assets/images/products/Frame 606.png", variants: [{ id: 108, stock: 14 }] }
  ];

  const CATEGORY_KEYWORDS = {
    phones: ["điện thoại", "phone", "di động"],
    computers: ["máy tính", "laptop", "màn hình", "stream", "computer"],
    smartwatch: ["đồng hồ", "watch", "wearable"],
    camera: ["camera", "máy ảnh", "canon"],
    headphones: ["tai nghe", "loa", "audio", "headphone", "jbl"],
    gaming: ["gaming", "tay cầm", "bàn phím", "gamepad", "chuột", "tản nhiệt"],
    "fashion-women": ["áo khoác", "thời trang", "giày", "túi"],
    "fashion-men": ["áo khoác", "thời trang", "giày"],
    electronics: ["gaming", "máy tính", "camera", "loa", "tai nghe"],
    "home-lifestyle": ["ghế", "đời sống", "túi"],
    "sports": ["giày", "thể thao", "đá bóng"],
    "baby-toys": ["mô hình", "xe"]
  };

  let allProducts = [];
  let activeCategoryKey = null;
  let explorePage = 1;
  const EXPLORE_PAGE_SIZE = 8;

  function renderStars(rating) {
    const count = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
    let stars = "";
    for (let i = 0; i < 5; i++) {
      const filled = i < count ? "#ffad33" : "#d1d5db";
      stars +=
        '<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:' + filled + ';stroke:' + filled + ';">' +
        '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>' +
        "</svg>";
    }
    return stars;
  }

  function resolveImg(product) {
    const raw = product.image_url || (Array.isArray(product.images) && product.images[0] ? product.images[0].url : "");
    if (window.T1ShopImage && typeof window.T1ShopImage.resolve === "function") {
      return window.T1ShopImage.resolve(raw || FALLBACK_IMAGE);
    }
    return raw || FALLBACK_IMAGE;
  }

  function buildProductCard(product, options) {
    const opts = options || {};
    const variants = Array.isArray(product.variants) ? product.variants : [];
    const variant = variants.find((v) => Number(v.stock) > 0) || variants[0] || null;
    const stock = variant ? Number(variant.stock) : Number(product.stock || 0);
    const price = Number(product.price) || 0;
    const href = "./ProductDetails.html?id=" + encodeURIComponent(product.id);
    const extraCls = opts.isExtra ? " product-card--extra" : "";
    const discountPct = opts.discountPct || 0;
    const badgeHtml = discountPct
      ? `<span class="product-badge">-${discountPct}%</span>`
      : opts.isNew
        ? '<span class="product-badge product-badge--new">NEW</span>'
        : "";
    const oldPriceHtml = discountPct
      ? `<span class="product-card__old-price">${esc(formatMoney(Math.round(price / (1 - discountPct / 100))))}</span>`
      : "";
    const stockLabel = stock > 0 ? `Còn ${stock} sản phẩm` : "Tạm hết hàng";
    const stockClass = stock > 0 ? "product-card__stock" : "product-card__stock product-card__stock--out";

    return `
      <article class="product-card${extraCls}" data-id="${Number(product.id)}" data-variant-id="${variant ? Number(variant.id) : ""}">
        <div class="product-card__thumb">
          ${badgeHtml}
          <div class="product-card__actions">
            <button class="product-action-btn" type="button" data-action="wishlist" aria-label="Yêu thích">
              <svg viewBox="0 0 24 24"><path d="M20.8 8.8c0 5.1-8.8 11-8.8 11s-8.8-5.9-8.8-11A4.8 4.8 0 0 1 12 6.1a4.8 4.8 0 0 1 8.8 2.7Z"/></svg>
            </button>
            <a class="product-action-btn" href="${href}" aria-label="Xem chi tiết">
              <svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </a>
          </div>
          <a class="product-card__thumb-link" href="${href}">
            <img src="${esc(resolveImg(product))}" alt="${esc(product.name)}" loading="lazy">
          </a>
          <button class="product-card__add-cart" data-action="add-cart" type="button" ${stock > 0 ? "" : "disabled"}>
            <svg viewBox="0 0 24 24"><path d="M2.5 3h2.3l2.1 12.1a2 2 0 0 0 2 1.7h9.8a2 2 0 0 0 1.9-1.5L22 7H5.1"/><circle cx="9" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/></svg>
            <span>${stock > 0 ? "Thêm vào giỏ" : "Hết hàng"}</span>
          </button>
        </div>
        <div class="product-card__details">
          <h3 class="product-card__name"><a href="${href}">${esc(product.name)}</a></h3>
          <div class="product-card__pricing">
            <span class="product-card__price">${esc(formatMoney(price))}</span>
            ${oldPriceHtml}
          </div>
          <div class="product-card__rating">
            <div class="product-stars">${renderStars(product.rating)}</div>
            <span class="${stockClass}">${stockLabel}</span>
          </div>
        </div>
      </article>
    `;
  }

  function renderFlashSales(products) {
    if (!flashTrack) return;
    const flashItems = products.slice(0, 8);
    const discounts = [40, 35, 30, 25, 20, 35, 15, 30];
    flashTrack.innerHTML = flashItems
      .map((product, idx) => buildProductCard(product, { discountPct: discounts[idx % discounts.length] }))
      .join("");
  }

  function renderBestSelling(products) {
    if (!bestGrid) return;
    const sorted = products
      .slice()
      .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0))
      .slice(0, 8);
    bestGrid.innerHTML = sorted
      .map((product, idx) => buildProductCard(product, { isExtra: idx >= 4 }))
      .join("");

    const bestSection = document.getElementById("bestSellingSection");
    bestSection?.classList.remove("is-empty", "is-loading");
  }

  function getExploreItems() {
    if (!activeCategoryKey) return allProducts;
    const keywords = CATEGORY_KEYWORDS[activeCategoryKey] || [activeCategoryKey];
    const matched = allProducts.filter((p) => {
      const hay = (String(p.name || "") + " " + String(p.description || "")).toLowerCase();
      return keywords.some((kw) => hay.includes(kw));
    });
    return matched.length ? matched : [];
  }

  function renderExplore() {
    if (!exploreGrid) return;
    const items = getExploreItems();
    const emptyBox = document.getElementById("categoryFilterEmpty");

    if (filterStatusEl) {
      if (activeCategoryKey) {
        filterStatusEl.style.display = "flex";
        if (activeBadgeEl) activeBadgeEl.textContent = activeCategoryKey.toUpperCase();
        if (activeCountEl) activeCountEl.textContent = `(${items.length} sản phẩm)`;
      } else {
        filterStatusEl.style.display = "none";
      }
    }

    const totalPages = Math.max(1, Math.ceil(items.length / EXPLORE_PAGE_SIZE));
    if (explorePage > totalPages) explorePage = 1;
    const start = (explorePage - 1) * EXPLORE_PAGE_SIZE;
    const pageItems = items.slice(start, start + EXPLORE_PAGE_SIZE);

    // Giữ lại emptyBox nếu có trong DOM
    exploreGrid.querySelectorAll(".product-card").forEach((el) => el.remove());

    if (!pageItems.length) {
      if (emptyBox) emptyBox.style.display = "flex";
      return;
    }

    if (emptyBox) emptyBox.style.display = "none";
    const cardsHtml = pageItems
      .map((product, idx) => buildProductCard(product, { isNew: idx % 3 === 1 }))
      .join("");
    exploreGrid.insertAdjacentHTML("afterbegin", cardsHtml);
  }

  function wireCategoryAndPagination() {
    document.querySelectorAll("[data-category]").forEach((el) => {
      el.addEventListener("click", function (e) {
        const cat = el.getAttribute("data-category");
        if (!cat) return;
        e.preventDefault();
        activeCategoryKey = activeCategoryKey === cat ? null : cat;
        explorePage = 1;

        document.querySelectorAll(".category-card").forEach((card) => {
          card.classList.toggle("category-card--active", card.getAttribute("data-category") === activeCategoryKey);
        });

        renderExplore();
        document.getElementById("exploreSection")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    const resetFilter = () => {
      activeCategoryKey = null;
      explorePage = 1;
      document.querySelectorAll(".category-card").forEach((card) => card.classList.remove("category-card--active"));
      renderExplore();
    };

    clearFilterBtn?.addEventListener("click", resetFilter);
    document.getElementById("emptyCategoryResetBtn")?.addEventListener("click", resetFilter);

    explorePrevBtn?.addEventListener("click", function () {
      const totalPages = Math.max(1, Math.ceil(getExploreItems().length / EXPLORE_PAGE_SIZE));
      explorePage = explorePage <= 1 ? totalPages : explorePage - 1;
      renderExplore();
    });

    exploreNextBtn?.addEventListener("click", function () {
      const totalPages = Math.max(1, Math.ceil(getExploreItems().length / EXPLORE_PAGE_SIZE));
      explorePage = explorePage >= totalPages ? 1 : explorePage + 1;
      renderExplore();
    });
  }

  async function load() {
    [flashTrack, bestGrid, exploreGrid].filter(Boolean).forEach((el) => {
      el.querySelectorAll(".product-card").forEach((c) => c.remove());
    });

    try {
      const products = window.T1ShopProductsApi ? await window.T1ShopProductsApi.list() : FALLBACK_PRODUCTS;
      allProducts = Array.isArray(products) && products.length ? products : FALLBACK_PRODUCTS;
    } catch (_) {
      allProducts = FALLBACK_PRODUCTS;
    }

    renderFlashSales(allProducts);
    renderBestSelling(allProducts);
    renderExplore();
    wireCategoryAndPagination();
  }

  document.addEventListener("click", async (event) => {
    const wishBtn = event.target.closest("[data-action='wishlist']");
    if (wishBtn) {
      event.preventDefault();
      if (window.T1ShopSession && !window.T1ShopSession.isAuthenticated()) {
        sessionStorage.setItem("t1shop-return-url", location.href);
        location.assign("./Login.html?auth=required");
        return;
      }
      wishBtn.classList.toggle("product-action-btn--active");
      return;
    }

    const button = event.target.closest("[data-action='add-cart']");
    if (!button) return;
    event.preventDefault();
    const cardNode = button.closest("[data-variant-id]");
    const variantId = Number(cardNode?.dataset.variantId);
    if (!window.T1ShopSession || !window.T1ShopSession.isAuthenticated()) {
      sessionStorage.setItem("t1shop-return-url", location.href);
      location.assign("./Login.html?auth=required");
      return;
    }
    if (!variantId) {
      window.T1ShopToast?.show("Sản phẩm này hiện chưa có biến thể bán được.", "error");
      return;
    }
    button.disabled = true;
    try {
      await window.T1ShopCart.add(variantId, 1);
      window.T1ShopToast?.show("Đã thêm sản phẩm vào giỏ hàng.", "success");
      window.T1Shop?.updateCartBadges();
    } catch (error) {
      window.T1ShopToast?.show(error.message || "Không thể thêm vào giỏ hàng.", "error");
    } finally {
      button.disabled = false;
    }
  });

  function wireAccountDropdown() {
    const userAvatarBtn = document.getElementById("userAvatarBtn");
    const accountPopupMenu = document.getElementById("accountPopupMenu");
    if (!userAvatarBtn || !accountPopupMenu) return;

    const user = window.T1ShopSession?.getUser();
    if (user && (user.full_name || user.email)) {
      const label = user.full_name || user.email;
      userAvatarBtn.setAttribute("title", "Tài khoản: " + label);
      userAvatarBtn.setAttribute("aria-label", "Tài khoản: " + label);
    }

    function toggleAccountPopup(show) {
      const isOpen = typeof show === "boolean" ? show : !accountPopupMenu.classList.contains("account-popup-menu--open");
      accountPopupMenu.classList.toggle("account-popup-menu--open", isOpen);
      userAvatarBtn.setAttribute("aria-expanded", String(isOpen));
      userAvatarBtn.classList.toggle("user-avatar-btn--active", isOpen);
    }

    userAvatarBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      toggleAccountPopup();
    });

    document.addEventListener("click", (e) => {
      if (!userAvatarBtn.contains(e.target) && !accountPopupMenu.contains(e.target)) {
        toggleAccountPopup(false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") toggleAccountPopup(false);
    });
  }

  wireAccountDropdown();
  load();
})();
