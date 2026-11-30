/**
 * T1 Shop - Shop & Product Listing Page Interactions (Kết nối SQL Backend Port 8001)
 */

(() => {
  const API_BASE_URL = new URL(window.T1ShopConfig.apiBase).origin;

  // SVG Data URI dự phòng khi ảnh lỗi
  const FALLBACK_IMAGE =
    "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22300%22%20height%3D%22300%22%20viewBox%3D%220%200%20300%20300%22%20fill%3D%22none%22%3E%3Crect%20width%3D%22300%22%20height%3D%22300%22%20fill%3D%22%23F5F5F5%22%2F%3E%3Cpath%20d%3D%22M150%20110c-16.57%200-30%2013.43-30%2030s13.43%2030%2030%2030%2030-13.43%2030-30-13.43-30-30-30zm0%2048c-9.94%200-18-8.06-18-18s8.06-18%2018-18%2018%208.06%2018%2018-8.06%2018-18%2018zm60-88H90c-11.05%200-20%208.95-20%2020v120c0%2011.05%208.95%2020%2020%2020h120c11.05%200%2020-8.95%2020-20V90c0-11.05-8.95-20-20-20zm8%20140c0%204.41-3.59%208-8%208H90c-4.41%200-8-3.59-8-8V90c0-4.41%203.59-8%208-8h120c4.41%200%208%203.59%208%208v120z%22%20fill%3D%22%23B0B0B0%22%2F%3E%3Ctext%20x%3D%22150%22%20y%3D%22225%22%20text-anchor%3D%22middle%22%20fill%3D%22%23888888%22%20font-family%3D%22sans-serif%22%20font-size%3D%2214%22%20font-weight%3D%22500%22%3EImage%20Not%20Available%3C%2Ftext%3E%3C%2Fsvg%3E";

  function initShopPage() {
    let allProducts = [];
    let filteredProducts = [];
    let categoryMap = {}; // Map category_id -> slug
    let currentPage = 1;
    const pageSize = 8;
    let currentCategory = "all";
    let searchQuery = "";
    let minPrice = null;
    let maxPrice = null;
    let sortBy = "featured";
    let isLoading = false;
    let isForcedEmpty = false;
    let fetchError = null;
    const wishlistIds = new Set();

    // DOM Elements
    const gridContainer = document.getElementById("shopGrid");
    const gridItemsContainer = document.getElementById("shopGridItems");
    const emptyStateEl = document.getElementById("shopEmptyState");
    const emptyResetBtn = document.getElementById("shopEmptyResetBtn");
    const productCountEl = document.getElementById("shopProductCount");
    const paginationContainer = document.getElementById("shopPagination");
    const loadMoreContainer = document.getElementById("shopLoadMore");
    const loadMoreBtn = document.getElementById("loadMoreBtn");
    const categoryContainer = document.querySelector(".shop-categories");
    let categoryBtns = Array.from(document.querySelectorAll(".shop-cat-btn"));
    const searchInput = document.getElementById("shopSearchInput");
    const searchClearBtn = document.getElementById("shopSearchClear");
    const sortSelect = document.getElementById("shopSortSelect");
    const priceFilterSelect = document.getElementById("shopPriceFilter");
    const customPriceWrap = document.getElementById("shopPriceCustom");
    const minPriceInput = document.getElementById("shopPriceMin");
    const maxPriceInput = document.getElementById("shopPriceMax");
    const applyPriceBtn = document.getElementById("shopPriceApply");
    const activeFiltersBar = document.getElementById("shopActiveFilters");
    const activeFiltersChips = document.getElementById("activeFiltersChips");
    const headerSearchForm = document.querySelector('.search[role="search"]');
    const headerSearchInput = document.querySelector('.search input[name="q"]');

    const demoLoadingBtn = document.getElementById("demoToggleLoading");
    const demoEmptyBtn = document.getElementById("demoToggleEmpty");

    // Modal elements
    const detailModal = document.getElementById("shopProductDetailModal");
    const modalImg = document.getElementById("modalProductImg");
    const modalTitle = document.getElementById("modalProductTitle");
    const modalBadge = document.getElementById("modalBadge");
    const modalStock = document.getElementById("modalProductStock");
    const modalPrice = document.getElementById("modalProductPrice");
    const modalOldPrice = document.getElementById("modalProductOldPrice");
    const modalDesc = document.getElementById("modalProductDesc");
    const modalQtyInput = document.getElementById("modalQtyInput");
    const modalQtyMinus = document.getElementById("modalQtyMinus");
    const modalQtyPlus = document.getElementById("modalQtyPlus");
    const modalAddCartBtn = document.getElementById("modalAddCartBtn");
    const modalFavBtn = document.getElementById("modalFavBtn");

    // Toast element
    const toastEl = document.getElementById("shopToast");
    const toastMsgEl = toastEl ? toastEl.querySelector(".shop-toast-msg") : null;
    let toastTimer = null;

    function showToast(message) {
      if (!toastEl || !toastMsgEl) return;
      toastMsgEl.textContent = message;
      toastEl.classList.add("is-show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toastEl.classList.remove("is-show");
      }, 2800);
    }

    async function toggleWishlist(product, button) {
      const productId = Number(product?.id);
      if (!productId) return;
      if (!window.T1ShopSession.isAuthenticated()) {
        sessionStorage.setItem("t1shop-return-url", window.location.href);
        window.location.assign("./Login.html?auth=required");
        return;
      }

      const wasSaved = wishlistIds.has(productId);
      if (button) button.disabled = true;
      try {
        if (wasSaved) {
          await window.T1ShopWishlistApi.remove(productId);
          wishlistIds.delete(productId);
        } else {
          await window.T1ShopWishlistApi.add(productId);
          wishlistIds.add(productId);
        }
        document.querySelectorAll(`.shop-card[data-id="${productId}"] [data-action="toggle-wishlist"]`)
          .forEach((item) => item.classList.toggle("is-active", !wasSaved));
        if (modalFavBtn) modalFavBtn.classList.toggle("is-active", !wasSaved);
        const isVi = document.documentElement.lang === "vi";
        showToast(wasSaved
          ? (isVi ? `Đã bỏ lưu "${product.name}"!` : `Removed "${product.name}" from wishlist!`)
          : (isVi ? `Đã thêm "${product.name}" vào danh sách yêu thích!` : `Added "${product.name}" to wishlist!`));
      } catch (error) {
        showToast(error.message || "Không thể cập nhật danh sách yêu thích.");
      } finally {
        if (button) button.disabled = false;
      }
    }

    async function addProductToCart(product, quantity) {
      if (!window.T1ShopSession.isAuthenticated()) {
        sessionStorage.setItem("t1shop-return-url", window.location.href);
        window.location.assign("./Login.html?auth=required");
        return;
      }
      if (!product?.variantId || product.stockCount <= 0) {
        showToast(document.documentElement.lang === "vi" ? "Sản phẩm hiện đã hết hàng." : "This product is out of stock.");
        return;
      }
      try {
        await window.T1ShopCart.add(product.variantId, Math.max(1, Number(quantity) || 1));
        showToast(document.documentElement.lang === "vi" ? "Đã thêm sản phẩm vào giỏ hàng." : "Added to cart.");
      } catch (error) {
        showToast(error.message);
      }
    }

    // Chuẩn hóa URL ảnh từ SQL (/uploads/... -> API origin hiện tại)
    function resolveImageUrl(rawUrl) {
      if (!rawUrl || typeof rawUrl !== "string") return FALLBACK_IMAGE;
      const trimmed = rawUrl.trim();
      if (!trimmed) return FALLBACK_IMAGE;
      if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("data:")) {
        return trimmed;
      }
      if (trimmed.startsWith("/uploads/")) {
        return `${API_BASE_URL}${trimmed}`;
      }
      if (trimmed.startsWith("uploads/")) {
        return `${API_BASE_URL}/${trimmed}`;
      }
      return trimmed;
    }

    function setupImageFallback(img) {
      if (!img) return;
      img.addEventListener("error", function () {
        if (this.dataset.fallbackApplied === "final") return;
        if (this.dataset.fallbackApplied === "alt-path") {
          this.dataset.fallbackApplied = "final";
          this.src = FALLBACK_IMAGE;
          this.classList.add("is-fallback");
          return;
        }
        this.dataset.fallbackApplied = "alt-path";
        if (this.src.includes("/frontend/assets/")) {
          this.src = this.src.replace(/.*\/frontend\/assets\//, "../assets/");
        } else if (this.src.includes("../assets/")) {
          this.src = this.src.replace(/.*\/assets\//, "/frontend/assets/");
        } else {
          this.src = FALLBACK_IMAGE;
          this.classList.add("is-fallback");
        }
      });

      if (img.complete && img.naturalWidth === 0) {
        img.dataset.fallbackApplied = "final";
        img.src = FALLBACK_IMAGE;
        img.classList.add("is-fallback");
      }
    }

    // Map dữ liệu từ bảng SQL `products` sang format hiển thị của giao diện
    function mapSqlRowToProduct(item, idx) {
      const stockCount = Number(item.stock ?? 0);
      const price = Number(item.price) || 0;
      const oldPrice = item.old_price ? Number(item.old_price) : null;

      const catSlug =
        item.category_slug ||
        (item.category && typeof item.category === "object" ? item.category.slug : item.category) ||
        categoryMap[item.category_id] ||
        "all";

      let badge = item.badge || null;
      let badgeType = item.badge_type || null;
      if (!badge && stockCount <= 0) {
        badge = "OUT OF STOCK";
        badgeType = "sale";
      }

      return {
        id: item.id ?? idx + 1,
        variantId: (item.variants || []).find((variant) => Number(variant.stock) > 0)?.id || (item.variants || [])[0]?.id || null,
        name: item.name || "Unnamed Product",
        slug: item.slug || "",
        category: String(catSlug).toLowerCase(),
        categoryId: item.category_id ?? null,
        price: price,
        oldPrice: oldPrice,
        badge: badge,
        badgeType: badgeType,
        rating: Number(item.rating) > 0 ? Number(item.rating) : 5.0,
        reviewsCount: Number(item.reviews_count ?? 0),
        image: resolveImageUrl(item.image_url || item.image),
        stock: stockCount > 0 ? "In Stock" : "Out of Stock",
        stockCount: stockCount,
        description: item.description || ""
      };
    }

    // Gọi API backend để lấy dữ liệu thật từ MySQL
    async function fetchProductsFromBackend() {
      const isVi = document.documentElement.lang === "vi";
      setLoading(true);
      fetchError = null;

      try {
        const [prodRes, catRes, wishlistRes] = await Promise.allSettled([
          window.T1ShopProductsApi.list(),
          window.T1ShopHttp.request("/categories"),
          window.T1ShopSession.isAuthenticated()
            ? window.T1ShopWishlistApi.list()
            : Promise.resolve([])
        ]);

        if (catRes.status === "fulfilled") {
          const catPayload = catRes.value;
          const catList = Array.isArray(catPayload)
            ? catPayload
            : Array.isArray(catPayload.items)
            ? catPayload.items
            : Array.isArray(catPayload.data)
            ? catPayload.data
            : [];
          categoryMap = {};
          catList.forEach((c) => {
            if (c.id && c.slug) categoryMap[c.id] = c.slug.toLowerCase();
          });
          renderCategoryButtons(catList);
        }

        wishlistIds.clear();
        if (wishlistRes.status === "fulfilled" && Array.isArray(wishlistRes.value)) {
          wishlistRes.value.forEach((item) => {
            const id = Number(item.product_id);
            if (id) wishlistIds.add(id);
          });
        }

        if (prodRes.status !== "fulfilled") throw prodRes.reason;

        const payload = prodRes.value;

        const rawList = Array.isArray(payload)
          ? payload
          : Array.isArray(payload.items)
          ? payload.items
          : Array.isArray(payload.data)
          ? payload.data
          : Array.isArray(payload.products)
          ? payload.products
          : [];

        allProducts = rawList.map(mapSqlRowToProduct);
        applyFilterAndSort();
      } catch (err) {
        console.error("[T1 Shop] Lỗi kết nối SQL Backend:", err);
        fetchError = err.message;
        allProducts = [];
        filteredProducts = [];
        render();
        showToast(
          isVi
            ? `Lỗi kết nối Backend: ${err.message}`
            : `Backend error: ${err.message}`
        );
      } finally {
        setLoading(false);
      }
    }

    function escapeHtml(str) {
      if (!str) return "";
      return String(str).replace(/[&<>"']/g, function (m) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
      });
    }

    function updateActiveFiltersBar() {
      if (!activeFiltersBar || !activeFiltersChips) return;
      const isVi = document.documentElement.lang === "vi";
      const chips = [];

      if (searchQuery && searchQuery.trim()) {
        chips.push(`
          <span class="filter-chip">
            <span>${isVi ? "Từ khóa" : "Search"}: "<strong>${escapeHtml(searchQuery.trim())}</strong>"</span>
            <button type="button" class="filter-chip-remove" data-remove="search" aria-label="Xóa từ khóa">✕</button>
          </span>
        `);
      }

      if (currentCategory && currentCategory !== "all") {
        const activeCatBtn = document.querySelector(`.shop-cat-btn[data-category="${currentCategory}"]`);
        const catLabel = activeCatBtn ? activeCatBtn.textContent.trim() : currentCategory;
        chips.push(`
          <span class="filter-chip">
            <span>${isVi ? "Danh mục" : "Category"}: <strong>${escapeHtml(catLabel)}</strong></span>
            <button type="button" class="filter-chip-remove" data-remove="category" aria-label="Xóa danh mục">✕</button>
          </span>
        `);
      }

      if (minPrice !== null || maxPrice !== null) {
        let priceText = "";
        if (minPrice !== null && maxPrice !== null) {
          priceText = `${window.T1ShopFormat.money(minPrice)} – ${window.T1ShopFormat.money(maxPrice)}`;
        } else if (minPrice !== null) {
          priceText = isVi ? `Từ ${window.T1ShopFormat.money(minPrice)}` : `≥ ${window.T1ShopFormat.money(minPrice)}`;
        } else if (maxPrice !== null) {
          priceText = isVi ? `Đến ${window.T1ShopFormat.money(maxPrice)}` : `≤ ${window.T1ShopFormat.money(maxPrice)}`;
        }

        chips.push(`
          <span class="filter-chip">
            <span>${isVi ? "Khoảng giá" : "Price"}: <strong>${priceText}</strong></span>
            <button type="button" class="filter-chip-remove" data-remove="price" aria-label="Xóa khoảng giá">✕</button>
          </span>
        `);
      }

      if (chips.length > 0) {
        activeFiltersChips.innerHTML = chips.join("");
        activeFiltersBar.style.display = "flex";
      } else {
        activeFiltersChips.innerHTML = "";
        activeFiltersBar.style.display = "none";
      }
    }

    function renderCategoryButtons(categories) {
      if (!categoryContainer) return;
      const allLabel = document.documentElement.lang === "vi" ? "Tất cả sản phẩm" : "All Products";
      const activeCategories = categories.filter(
        (category) => category.slug && (!category.status || category.status.toLowerCase() === "active")
      );
      categoryContainer.innerHTML = [
        `<button class="shop-cat-btn${currentCategory === "all" ? " is-active" : ""}" type="button" data-category="all">${allLabel}</button>`,
        ...activeCategories.map((category) => {
          const slug = String(category.slug).toLowerCase();
          const selected = currentCategory === slug ? " is-active" : "";
          return `<button class="shop-cat-btn${selected}" type="button" data-category="${escapeHtml(slug)}">${escapeHtml(category.name)}</button>`;
        })
      ].join("");
      categoryBtns = Array.from(categoryContainer.querySelectorAll(".shop-cat-btn"));
    }

    function resetAllFilters() {
      searchQuery = "";
      currentCategory = "all";
      minPrice = null;
      maxPrice = null;
      isForcedEmpty = false;

      if (searchInput) searchInput.value = "";
      if (searchClearBtn) searchClearBtn.style.display = "none";
      if (headerSearchInput) headerSearchInput.value = "";

      categoryBtns.forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-category") === "all"));

      if (priceFilterSelect) priceFilterSelect.value = "all";
      if (customPriceWrap) customPriceWrap.style.display = "none";
      if (minPriceInput) minPriceInput.value = "";
      if (maxPriceInput) maxPriceInput.value = "";

      if (fetchError || allProducts.length === 0) {
        fetchProductsFromBackend();
      } else {
        applyFilterAndSort();
      }
    }

    function applyFilterAndSort() {
      if (isForcedEmpty) {
        filteredProducts = [];
        render();
        updateActiveFiltersBar();
        return;
      }

      let list = [...allProducts];

      if (currentCategory && currentCategory !== "all") {
        list = list.filter((p) => p.category === currentCategory);
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            (p.description && p.description.toLowerCase().includes(q))
        );
      }

      if (minPrice !== null && !isNaN(minPrice)) {
        list = list.filter((p) => p.price >= minPrice);
      }
      if (maxPrice !== null && !isNaN(maxPrice)) {
        list = list.filter((p) => p.price <= maxPrice);
      }

      if (sortBy === "price-low") {
        list.sort((a, b) => a.price - b.price);
      } else if (sortBy === "price-high") {
        list.sort((a, b) => b.price - a.price);
      } else if (sortBy === "rating") {
        list.sort((a, b) => b.rating - a.rating);
      } else if (sortBy === "name-asc") {
        list.sort((a, b) => a.name.localeCompare(b.name));
      }

      filteredProducts = list;
      currentPage = 1;
      render();
      updateActiveFiltersBar();
    }

    function renderCard(product) {
      const isVi = document.documentElement.lang === "vi";
      const badgeHtml = product.badge
        ? `<span class="shop-card__badge ${product.badgeType === "new" ? "shop-card__badge--new" : "shop-card__badge--sale"}">${escapeHtml(product.badge)}</span>`
        : "";
      const oldPriceHtml = product.oldPrice
        ? `<span class="shop-card__old-price">${window.T1ShopFormat.money(product.oldPrice)}</span>`
        : "";
      const starCount = Math.max(1, Math.min(5, Math.round(product.rating || 5)));

      return `
        <article class="shop-card" data-id="${product.id}">
          <div class="shop-card__thumb" data-action="open-detail">
            ${badgeHtml}
            <div class="shop-card__actions">
              <button class="shop-action-btn ${wishlistIds.has(Number(product.id)) ? "is-active" : ""}" type="button" aria-label="Yêu thích" data-action="toggle-wishlist">
                <svg viewBox="0 0 24 24"><path d="M20.8 8.8c0 5.1-8.8 11-8.8 11s-8.8-5.9-8.8-11A4.8 4.8 0 0 1 12 6.1a4.8 4.8 0 0 1 8.8 2.7Z"/></svg>
              </button>
              <button class="shop-action-btn" type="button" aria-label="Xem chi tiết" data-action="quick-view">
                <svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
            <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">
            <button class="shop-card__add-cart" type="button" data-action="add-cart">
              <svg viewBox="0 0 24 24"><path d="M2.5 3h2.3l2.1 12.1a2 2 0 0 0 2 1.7h9.8a2 2 0 0 0 1.9-1.5L22 7H5.1"/><circle cx="9" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/></svg>
              <span class="btn-cart-text">${isVi ? "Thêm Vào Giỏ Hàng" : "Add To Cart"}</span>
            </button>
          </div>
          <div class="shop-card__details">
            <h3 class="shop-card__name" data-action="open-detail">${escapeHtml(product.name)}</h3>
            <div class="shop-card__pricing">
              <span class="shop-card__price">${window.T1ShopFormat.money(product.price)}</span>
              ${oldPriceHtml}
            </div>
            <div class="shop-card__rating">
              <span class="shop-stars">
                ${'<svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>'.repeat(starCount)}
              </span>
              <span class="shop-reviews-count">(${product.reviewsCount})</span>
            </div>
          </div>
        </article>
      `;
    }

    function render(isAppend = false) {
      const isVi = document.documentElement.lang === "vi";
      const totalItems = filteredProducts.length;
      const totalPages = Math.ceil(totalItems / pageSize) || 1;

      if (productCountEl) {
        if (totalItems === 0) {
          productCountEl.textContent = isVi ? "(0 sản phẩm)" : "(0 products)";
        } else {
          const start = (currentPage - 1) * pageSize + 1;
          const end = Math.min(currentPage * pageSize, totalItems);
          productCountEl.textContent = isVi
            ? `(Hiển thị ${start}–${end} trong ${totalItems} sản phẩm)`
            : `(Showing ${start}–${end} of ${totalItems} products)`;
        }
      }

      if (totalItems === 0) {
        if (gridItemsContainer) gridItemsContainer.innerHTML = "";
        if (emptyStateEl) {
          emptyStateEl.classList.add("is-visible");
          const emptyTitle = document.getElementById("shopEmptyTitle");
          const emptyDesc = document.getElementById("shopEmptyDesc");
          const emptyBtn = document.getElementById("shopEmptyResetBtn");

          if (fetchError) {
            if (emptyTitle) emptyTitle.textContent = isVi ? "Lỗi kết nối API Backend" : "Backend API Error";
            if (emptyDesc) emptyDesc.textContent = fetchError;
            if (emptyBtn) emptyBtn.textContent = isVi ? "Thử Gọi Lại API" : "Retry API";
          } else if (allProducts.length === 0) {
            if (emptyTitle) emptyTitle.textContent = isVi ? "Database SQL chưa có sản phẩm" : "No products in SQL database";
            if (emptyDesc) emptyDesc.textContent = isVi
              ? "Kết nối Backend thành công nhưng bảng products đang trống."
              : "Connected to backend, but the SQL products table is empty.";
            if (emptyBtn) emptyBtn.textContent = isVi ? "Tải Lại Dữ Liệu" : "Reload Data";
          } else {
            if (emptyTitle) emptyTitle.textContent = isVi ? "Không tìm thấy sản phẩm nào" : "No products found";
            if (emptyDesc) emptyDesc.textContent = isVi
              ? "Không có sản phẩm nào khớp với từ khóa và tiêu chí lọc hiện tại."
              : "No products match your current search & filter criteria.";
            if (emptyBtn) emptyBtn.textContent = isVi ? "Xóa Bộ Lọc & Xem Tất Cả" : "Clear All Filters";
          }
        }
        if (paginationContainer) paginationContainer.style.display = "none";
        if (loadMoreContainer) loadMoreContainer.style.display = "none";
        return;
      }

      if (emptyStateEl) emptyStateEl.classList.remove("is-visible");

      const startIndex = isAppend ? 0 : (currentPage - 1) * pageSize;
      const endIndex = currentPage * pageSize;
      const pageItems = filteredProducts.slice(startIndex, endIndex);

      if (gridItemsContainer) {
        gridItemsContainer.innerHTML = pageItems.map(renderCard).join("");
        gridItemsContainer.querySelectorAll("img").forEach(setupImageFallback);
      }

      if (paginationContainer) {
        if (totalPages <= 1) {
          paginationContainer.style.display = "none";
        } else {
          paginationContainer.style.display = "flex";
          let pagHtml = `
            <button class="page-btn page-btn--prev" type="button" aria-label="Trang trước" ${currentPage === 1 ? "disabled" : ""} data-page="${currentPage - 1}">
              <svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
          `;

          for (let p = 1; p <= totalPages; p++) {
            pagHtml += `
              <button class="page-btn ${p === currentPage ? "is-active" : ""}" type="button" data-page="${p}">${p}</button>
            `;
          }

          pagHtml += `
            <button class="page-btn page-btn--next" type="button" aria-label="Trang sau" ${currentPage === totalPages ? "disabled" : ""} data-page="${currentPage + 1}">
              <svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>
            </button>
          `;
          paginationContainer.innerHTML = pagHtml;
        }
      }

      if (loadMoreContainer && loadMoreBtn) {
        if (currentPage >= totalPages || totalPages <= 1) {
          loadMoreContainer.style.display = "none";
        } else {
          loadMoreContainer.style.display = "flex";
          const remaining = totalItems - currentPage * pageSize;
          const loadMoreText = loadMoreBtn.querySelector(".load-more-text");
          if (loadMoreText) {
            loadMoreText.textContent = isVi
              ? `Tải Thêm Sản Phẩm (Còn ${remaining})`
              : `Load More Products (${remaining} remaining)`;
          }
        }
      }
    }

    function goToPage(page) {
      const totalPages = Math.ceil(filteredProducts.length / pageSize) || 1;
      if (page < 1 || page > totalPages || page === currentPage) return;

      setLoading(true);
      currentPage = page;

      setTimeout(() => {
        setLoading(false);
        render();
        const shopHeader = document.querySelector(".shop-header");
        if (shopHeader) {
          shopHeader.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 250);
    }

    function setLoading(loading) {
      isLoading = loading;
      if (gridContainer) {
        gridContainer.classList.toggle("is-loading", loading);
      }
    }

    function openProductDetails(product) {
      if (!detailModal || !product) return;
      if (modalAddCartBtn) modalAddCartBtn.dataset.variantId = product.variantId || "";
      if (modalFavBtn) {
        modalFavBtn.dataset.productId = String(product.id);
        modalFavBtn.classList.toggle("is-active", wishlistIds.has(Number(product.id)));
      }
      const isVi = document.documentElement.lang === "vi";

      modalTitle.textContent = product.name;
      modalPrice.textContent = window.T1ShopFormat.money(product.price);

      if (product.oldPrice) {
        modalOldPrice.textContent = window.T1ShopFormat.money(product.oldPrice);
        modalOldPrice.style.display = "inline";
      } else {
        modalOldPrice.style.display = "none";
      }

      if (product.badge) {
        modalBadge.textContent = product.badge;
        modalBadge.className = `shop-card__badge product-modal__badge ${product.badgeType === "new" ? "shop-card__badge--new" : "shop-card__badge--sale"}`;
        modalBadge.style.display = "inline-block";
      } else {
        modalBadge.style.display = "none";
      }

      const inStock = product.stockCount > 0;
      modalStock.textContent = isVi
        ? inStock
          ? `Còn hàng (${product.stockCount})`
          : "Hết hàng"
        : inStock
        ? `In Stock (${product.stockCount})`
        : "Out of Stock";

      modalDesc.textContent =
        product.description && product.description.trim()
          ? product.description
          : isVi
          ? `Sản phẩm ${product.name} chính hãng tại T1 Shop.`
          : `Authentic ${product.name} from T1 Shop.`;

      modalImg.src = product.image;
      modalImg.alt = product.name;
      delete modalImg.dataset.fallbackApplied;
      modalImg.classList.remove("is-fallback");

      if (modalQtyInput) modalQtyInput.value = 1;

      const viewDetailsLink = document.getElementById("modalViewDetailsLink");
      if (viewDetailsLink) {
        viewDetailsLink.href = `./ProductDetails.html?id=${encodeURIComponent(product.id)}`;
        viewDetailsLink.textContent = isVi ? "Xem chi tiết đầy đủ" : "View Full Details";
      }

      detailModal.classList.add("is-open");
      detailModal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }

    function closeProductDetails() {
      if (!detailModal) return;
      detailModal.classList.remove("is-open");
      detailModal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }

    // Event Listeners
    if (paginationContainer) {
      paginationContainer.addEventListener("click", (e) => {
        const btn = e.target.closest(".page-btn");
        if (btn && !btn.disabled) {
          const targetPage = parseInt(btn.getAttribute("data-page"), 10);
          if (targetPage) goToPage(targetPage);
        }
      });
    }

    if (loadMoreBtn) {
      loadMoreBtn.addEventListener("click", () => {
        loadMoreBtn.classList.add("is-loading");
        loadMoreBtn.disabled = true;

        setTimeout(() => {
          currentPage += 1;
          render(true);
          loadMoreBtn.classList.remove("is-loading");
          loadMoreBtn.disabled = false;
          const isVi = document.documentElement.lang === "vi";
          showToast(isVi ? "Đã tải thêm sản phẩm mới!" : "Loaded more products!");
        }, 300);
      });
    }

    if (gridItemsContainer) {
      gridItemsContainer.addEventListener("click", async (e) => {
        const card = e.target.closest(".shop-card");
        if (!card) return;

        const productId = String(card.getAttribute("data-id"));
        const product = allProducts.find((p) => String(p.id) === productId);
        if (!product) return;

        const wishBtn = e.target.closest('[data-action="toggle-wishlist"]');
        if (wishBtn) {
          e.preventDefault();
          e.stopPropagation();
          await toggleWishlist(product, wishBtn);
          return;
        }

        const addCartBtn = e.target.closest('[data-action="add-cart"]');
        if (addCartBtn) {
          e.preventDefault();
          e.stopPropagation();
addProductToCart(product, 1);
          return;
        }

        const openDetailTrigger =
          e.target.closest('[data-action="open-detail"]') || e.target.closest('[data-action="quick-view"]');
        if (openDetailTrigger) {
          e.preventDefault();
          openProductDetails(product);
        }
      });
    }

    if (categoryContainer) {
      categoryContainer.addEventListener("click", (event) => {
        const btn = event.target.closest(".shop-cat-btn");
        if (!btn) return;
        categoryBtns.forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        currentCategory = btn.getAttribute("data-category") || "all";
        isForcedEmpty = false;
        if (demoEmptyBtn) demoEmptyBtn.classList.remove("is-active");
        applyFilterAndSort();
      });
    }

    if (searchInput) {
      let searchDebounce = null;
      searchInput.addEventListener("input", (e) => {
        const val = e.target.value;
        if (searchClearBtn) searchClearBtn.style.display = val.trim() ? "flex" : "none";
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(() => {
          searchQuery = val;
          isForcedEmpty = false;
          applyFilterAndSort();
        }, 200);
      });

      searchInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          clearTimeout(searchDebounce);
          searchQuery = e.target.value;
          isForcedEmpty = false;
          applyFilterAndSort();
        }
      });
    }

    if (searchClearBtn) {
      searchClearBtn.addEventListener("click", () => {
        if (searchInput) searchInput.value = "";
        searchClearBtn.style.display = "none";
        searchQuery = "";
        if (headerSearchInput) headerSearchInput.value = "";
        applyFilterAndSort();
        if (searchInput) searchInput.focus();
      });
    }

    if (headerSearchForm && headerSearchInput) {
      headerSearchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const q = headerSearchInput.value.trim();
        searchQuery = q;
        if (searchInput) {
          searchInput.value = q;
          if (searchClearBtn) searchClearBtn.style.display = q ? "flex" : "none";
        }
        applyFilterAndSort();
      });

      let headerSearchDebounce = null;
      headerSearchInput.addEventListener("input", (e) => {
        const q = e.target.value;
        clearTimeout(headerSearchDebounce);
        headerSearchDebounce = setTimeout(() => {
          searchQuery = q;
          if (searchInput) {
            searchInput.value = q;
            if (searchClearBtn) searchClearBtn.style.display = q ? "flex" : "none";
          }
          applyFilterAndSort();
        }, 300);
      });
    }

    if (priceFilterSelect) {
      priceFilterSelect.addEventListener("change", (e) => {
        const val = e.target.value;
        if (val === "all") {
          minPrice = null;
          maxPrice = null;
          if (customPriceWrap) customPriceWrap.style.display = "none";
          applyFilterAndSort();
        } else if (val === "0-1000000") {
          minPrice = 0;
          maxPrice = 1000000;
          if (customPriceWrap) customPriceWrap.style.display = "none";
          applyFilterAndSort();
        } else if (val === "1000000-5000000") {
          minPrice = 1000000;
          maxPrice = 5000000;
          if (customPriceWrap) customPriceWrap.style.display = "none";
          applyFilterAndSort();
        } else if (val === "5000000-10000000") {
          minPrice = 5000000;
          maxPrice = 10000000;
          if (customPriceWrap) customPriceWrap.style.display = "none";
          applyFilterAndSort();
        } else if (val === "10000000-plus") {
          minPrice = 10000000;
          maxPrice = null;
          if (customPriceWrap) customPriceWrap.style.display = "none";
          applyFilterAndSort();
        } else if (val === "custom") {
          if (customPriceWrap) {
            customPriceWrap.style.display = "inline-flex";
            if (minPriceInput) minPriceInput.focus();
          }
        }
      });
    }

    if (applyPriceBtn) {
      applyPriceBtn.addEventListener("click", () => {
        const minVal = minPriceInput && minPriceInput.value.trim() !== "" ? parseFloat(minPriceInput.value) : null;
        const maxVal = maxPriceInput && maxPriceInput.value.trim() !== "" ? parseFloat(maxPriceInput.value) : null;
        minPrice = minVal;
        maxPrice = maxVal;
        applyFilterAndSort();
      });
    }

    [minPriceInput, maxPriceInput].forEach((inp) => {
      if (inp) {
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (applyPriceBtn) applyPriceBtn.click();
          }
        });
      }
    });

    if (activeFiltersBar) {
      activeFiltersBar.addEventListener("click", (e) => {
        const removeBtn = e.target.closest(".filter-chip-remove");
        if (removeBtn) {
          const type = removeBtn.getAttribute("data-remove");
          if (type === "search") {
            searchQuery = "";
            if (searchInput) searchInput.value = "";
            if (searchClearBtn) searchClearBtn.style.display = "none";
            if (headerSearchInput) headerSearchInput.value = "";
          } else if (type === "category") {
            currentCategory = "all";
            categoryBtns.forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-category") === "all"));
          } else if (type === "price") {
            minPrice = null;
            maxPrice = null;
            if (priceFilterSelect) priceFilterSelect.value = "all";
            if (customPriceWrap) customPriceWrap.style.display = "none";
            if (minPriceInput) minPriceInput.value = "";
            if (maxPriceInput) maxPriceInput.value = "";
          }
          applyFilterAndSort();
          return;
        }

        if (e.target.closest("#clearAllFiltersBtn")) {
          resetAllFilters();
        }
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener("change", (e) => {
        sortBy = e.target.value;
        applyFilterAndSort();
      });
    }

    if (emptyResetBtn) {
      emptyResetBtn.addEventListener("click", () => {
        resetAllFilters();
      });
    }

    if (demoLoadingBtn) {
      demoLoadingBtn.addEventListener("click", () => {
        const nextState = !isLoading;
        setLoading(nextState);
        demoLoadingBtn.classList.toggle("is-active", nextState);
        if (nextState) {
          setTimeout(() => {
            setLoading(false);
            demoLoadingBtn.classList.remove("is-active");
          }, 3000);
        }
      });
    }

    if (demoEmptyBtn) {
      demoEmptyBtn.addEventListener("click", () => {
        isForcedEmpty = !isForcedEmpty;
        demoEmptyBtn.classList.toggle("is-active", isForcedEmpty);
        applyFilterAndSort();
      });
    }

    if (modalQtyMinus && modalQtyInput) {
      modalQtyMinus.addEventListener("click", () => {
        const v = parseInt(modalQtyInput.value, 10) || 1;
        if (v > 1) modalQtyInput.value = v - 1;
      });
    }

    if (modalQtyPlus && modalQtyInput) {
      modalQtyPlus.addEventListener("click", () => {
        const v = parseInt(modalQtyInput.value, 10) || 1;
        if (v < 99) modalQtyInput.value = v + 1;
      });
    }

    if (modalFavBtn) {
      modalFavBtn.addEventListener("click", async function () {
        const product = allProducts.find((item) => Number(item.id) === Number(modalFavBtn.dataset.productId));
        if (product) await toggleWishlist(product, modalFavBtn);
      });
    }

    if (modalAddCartBtn) {
      modalAddCartBtn.addEventListener("click", () => {
        const product = allProducts.find((item) => String(item.variantId) === modalAddCartBtn.dataset.variantId);
        const quantity = Math.max(1, Number(modalQtyInput?.value) || 1);
        if (product) addProductToCart(product, quantity);
      });
    }

    document.addEventListener("click", (e) => {
      if (e.target.closest('[data-action="close-modal"]')) {
        e.preventDefault();
        closeProductDetails();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && detailModal && detailModal.classList.contains("is-open")) {
        closeProductDetails();
      }
    });

    function initFromUrlParams() {
      try {
        const params = new URLSearchParams(window.location.search);
        const qParam = params.get("q");
        const catParam = params.get("category");
        const minParam = params.get("min");
        const maxParam = params.get("max");

        if (qParam && qParam.trim()) {
          searchQuery = qParam.trim();
          if (searchInput) {
            searchInput.value = searchQuery;
            if (searchClearBtn) searchClearBtn.style.display = "flex";
          }
          if (headerSearchInput) headerSearchInput.value = searchQuery;
        }

        if (catParam && catParam.trim()) {
          currentCategory = catParam.trim().toLowerCase();
          categoryBtns.forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-category") === currentCategory));
        }

        if (minParam !== null && minParam !== "" && !isNaN(parseFloat(minParam))) {
          minPrice = parseFloat(minParam);
          if (minPriceInput) minPriceInput.value = minPrice;
        }
        if (maxParam !== null && maxParam !== "" && !isNaN(parseFloat(maxParam))) {
          maxPrice = parseFloat(maxParam);
          if (maxPriceInput) maxPriceInput.value = maxPrice;
        }

        if ((minPrice !== null || maxPrice !== null) && priceFilterSelect) {
          priceFilterSelect.value = "custom";
          if (customPriceWrap) customPriceWrap.style.display = "inline-flex";
        }
      } catch (err) {}
    }

    function applyShopLanguage(lang) {
      const isVi = lang === "vi";

      const titleEl = document.getElementById("shopPageTitle");
      if (titleEl) titleEl.textContent = isVi ? "Danh Sách Sản Phẩm" : "Explore Our Products";

      const bcShop = document.getElementById("breadcrumbShop");
      if (bcShop) bcShop.textContent = isVi ? "Cửa Hàng" : "Shop";

      const bcCur = document.getElementById("breadcrumbCurrent");
      if (bcCur) bcCur.textContent = isVi ? "Tất Cả Sản Phẩm" : "All Products";

      if (searchInput) {
        searchInput.placeholder = isVi ? "Tìm kiếm sản phẩm..." : "Search products...";
      }

      if (sortSelect) {
        sortSelect.options[0].text = isVi ? "Nổi bật" : "Featured";
        sortSelect.options[1].text = isVi ? "Giá: Thấp đến Cao" : "Price: Low to High";
        sortSelect.options[2].text = isVi ? "Giá: Cao đến Thấp" : "Price: High to Low";
        sortSelect.options[3].text = isVi ? "Đánh giá cao nhất" : "Highest Rated";
      }

      if (priceFilterSelect && priceFilterSelect.options.length >= 6) {
        priceFilterSelect.options[0].text = isVi ? "Tất cả mức giá" : "All Prices";
        priceFilterSelect.options[1].text = isVi ? "Dưới 1.000.000₫" : "Under ₫1,000,000";
        priceFilterSelect.options[2].text = "₫1,000,000 – ₫5,000,000";
        priceFilterSelect.options[3].text = "₫5,000,000 – ₫10,000,000";
        priceFilterSelect.options[4].text = isVi ? "Trên 10.000.000₫" : "Over ₫10,000,000";
        priceFilterSelect.options[5].text = isVi ? "Khoảng giá tùy chỉnh..." : "Custom Range...";
      }

      const activeLabelEl = document.getElementById("activeFiltersLabel");
      if (activeLabelEl) activeLabelEl.textContent = isVi ? "Đang lọc:" : "Active Filters:";

      const clearAllBtnEl = document.getElementById("clearAllFiltersBtn");
      if (clearAllBtnEl) clearAllBtnEl.textContent = isVi ? "Xóa tất cả" : "Clear All";

      if (applyPriceBtn) applyPriceBtn.textContent = isVi ? "Áp dụng" : "Apply";

      const modalCartSpan = document.getElementById("modalAddCartText");
      if (modalCartSpan) modalCartSpan.textContent = isVi ? "Thêm vào giỏ" : "Add To Cart";

      render();
      updateActiveFiltersBar();
    }

    const observer = new MutationObserver((mutations) => {
      mutations.forEach((m) => {
        if (m.type === "attributes" && m.attributeName === "lang") {
          applyShopLanguage(document.documentElement.lang);
        }
      });
    });
    observer.observe(document.documentElement, { attributes: true });

    const initialLang = document.documentElement.lang || localStorage.getItem("t1_selected_lang") || "en";
    initFromUrlParams();
    applyShopLanguage(initialLang);
    fetchProductsFromBackend();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initShopPage);
  } else {
    initShopPage();
  }
})();
