/**
 * T1 Shop - Shop & Product Listing Page Interactions
 * Đáp ứng đầy đủ các tiêu chí chấp nhận:
 * 1. Hiển thị danh sách sản phẩm và trạng thái Rỗng (Empty State) / Loading (Skeleton)
 * 2. Phân trang (Pagination) và Tải thêm (Load More) hoạt động mượt mà
 * 3. Mở đúng Product Details Modal cho từng sản phẩm được click
 * 4. Fallback ảnh tự động khi ảnh lỗi
 * 5. Hỗ trợ song ngữ Anh - Việt đồng bộ với Header
 */

(() => {
  // SVG Data URI dự phòng chất lượng cao (không bao giờ lỗi)
  const FALLBACK_IMAGE = "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22300%22%20height%3D%22300%22%20viewBox%3D%220%200%20300%20300%22%20fill%3D%22none%22%3E%3Crect%20width%3D%22300%22%20height%3D%22300%22%20fill%3D%22%23F5F5F5%22%2F%3E%3Cpath%20d%3D%22M150%20110c-16.57%200-30%2013.43-30%2030s13.43%2030%2030%2030%2030-13.43%2030-30-13.43-30-30-30zm0%2048c-9.94%200-18-8.06-18-18s8.06-18%2018-18%2018%208.06%2018%2018-8.06%2018-18%2018zm60-88H90c-11.05%200-20%208.95-20%2020v120c0%2011.05%208.95%2020%2020%2020h120c11.05%200%2020-8.95%2020-20V90c0-11.05-8.95-20-20-20zm8%20140c0%204.41-3.59%208-8%208H90c-4.41%200-8-3.59-8-8V90c0-4.41%203.59-8%208-8h120c4.41%200%208%203.59%208%208v120z%22%20fill%3D%22%23B0B0B0%22%2F%3E%3Ctext%20x%3D%22150%22%20y%3D%22225%22%20text-anchor%3D%22middle%22%20fill%3D%22%23888888%22%20font-family%3D%22sans-serif%22%20font-size%3D%2214%22%20font-weight%3D%22500%22%3EImage%20Not%20Available%3C%2Ftext%3E%3C%2Fsvg%3E";

  // Khởi tạo trang Shop
  function initShopPage() {
    // State quản lý trang Shop
    let allProducts = [];
    let wishlistIds = new Set();
    let currentModalProduct = null;
    let filteredProducts = [];
    let currentPage = 1;
    const pageSize = 8; // 8 sản phẩm / trang -> Tạo ra 3 trang để demo phân trang rõ ràng
    let currentCategory = "all";
    let searchQuery = "";
    let minPrice = null;
    let maxPrice = null;
    let sortBy = "featured";
    let isLoading = false;
    let isForcedEmpty = false;

    // DOM Elements
    const gridContainer = document.getElementById("shopGrid");
    const gridItemsContainer = document.getElementById("shopGridItems");
    const skeletonContainer = document.getElementById("shopSkeleton");
    const emptyStateEl = document.getElementById("shopEmptyState");
    const emptyResetBtn = document.getElementById("shopEmptyResetBtn");
    const productCountEl = document.getElementById("shopProductCount");
    const paginationContainer = document.getElementById("shopPagination");
    const loadMoreContainer = document.getElementById("shopLoadMore");
    const loadMoreBtn = document.getElementById("loadMoreBtn");
    const categoryBtns = document.querySelectorAll(".shop-cat-btn");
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
    const clearAllFiltersBtn = document.getElementById("clearAllFiltersBtn");
    const headerSearchForm = document.querySelector('.search[role="search"]');
    const headerSearchInput = document.querySelector('.search input[name="q"]');

    // Demo control buttons
    const demoLoadingBtn = document.getElementById("demoToggleLoading");
    const demoEmptyBtn = document.getElementById("demoToggleEmpty");

    // Modal elements
    const detailModal = document.getElementById("shopProductDetailModal");
    const modalImg = document.getElementById("modalProductImg");
    const modalTitle = document.getElementById("modalProductTitle");
    const modalBadge = document.getElementById("modalBadge");
    const modalStars = document.getElementById("modalProductStars");
    const modalReviews = document.getElementById("modalProductReviews");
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
      }, 2500);
    }

    async function addProductToCart(product, quantity) {
      const isVi = document.documentElement.lang === "vi";
      if (!product.variantId) {
        showToast(isVi ? "Sản phẩm chưa có biến thể để bán." : "This product has no purchasable variant.");
        return;
      }
      if (!window.T1ShopAuth || !window.T1ShopAuth.getAccessToken()) {
        sessionStorage.setItem("t1shop-return-url", window.location.href);
        window.location.assign("./Login.html?auth=required");
        return;
      }
      try {
        await window.T1ShopCart.add(Number(product.variantId), Number(quantity) || 1);
        window.T1Shop.updateCartBadges();
        showToast(isVi ? `Đã thêm ${product.name} vào giỏ hàng.` : `Added ${product.name} to your cart.`);
        closeProductDetails();
      } catch (error) {
        showToast(error.message || (isVi ? "Không thể kết nối tới giỏ hàng." : "Could not connect to the cart."));
      }
    }

    // Xử lý fallback cho ảnh lỗi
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

    // Thử kết nối API backend nếu server đang chạy (không chặn UI nếu offline)
    async function tryFetchBackendProducts() {
      try {
        const api = window.T1ShopAuth;
        if (!api) throw new Error("Phiên API chưa được khởi tạo.");
        const data = await window.T1ShopProductsApi.list();
        if (Array.isArray(data)) {
          allProducts = data.map((item) => {
            const variants = Array.isArray(item.variants) ? item.variants : [];
            const variant = variants.find((entry) => Number(entry.stock) > 0) || variants[0] || null;
            return {
              id: item.id,
              variantId: variant ? variant.id : null,
              name: item.name,
              category: item.category?.slug || "all",
              price: Number(item.price),
              oldPrice: item.old_price ? Number(item.old_price) : null,
              discount: item.discount || null,
              badge: null,
              badgeType: "sale",
              rating: item.rating ? Number(item.rating) : 0,
              reviewsCount: 0,
              image: item.image_url || FALLBACK_IMAGE,
              stock: variant ? Number(variant.stock) : Number(item.stock) || 0,
              description: item.description || ""
            };
          });
          if (window.T1ShopSession.isAuthenticated()) {
            try { wishlistIds = new Set((await window.T1ShopWishlistApi.list()).map((item) => Number(item.product_id))); } catch (_) { wishlistIds = new Set(); }
          }
          applyFilterAndSort();
        }
      } catch (error) {
        allProducts = [];
        filteredProducts = [];
        render();
        showToast("Không kết nối được API sản phẩm. Hãy kiểm tra backend.");
      }
    }

    function escapeHtml(str) {
      if (!str) return "";
      return String(str).replace(/[&<>"']/g, function (m) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m];
      });
    }

    // Cập nhật thanh tiêu chí lọc đang kích hoạt (Active Filters Bar)
    function updateActiveFiltersBar() {
      if (!activeFiltersBar || !activeFiltersChips) return;
      const isVi = document.documentElement.lang === "vi";
      const chips = [];

      // 1. Chip từ khóa tìm kiếm
      if (searchQuery && searchQuery.trim()) {
        chips.push(`
          <span class="filter-chip">
            <span>${isVi ? "Từ khóa" : "Search"}: "<strong>${escapeHtml(searchQuery.trim())}</strong>"</span>
            <button type="button" class="filter-chip-remove" data-remove="search" aria-label="Xóa từ khóa">✕</button>
          </span>
        `);
      }

      // 2. Chip danh mục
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

      // 3. Chip khoảng giá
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

      // Hiển thị hoặc ẩn thanh
      if (chips.length > 0) {
        activeFiltersChips.innerHTML = chips.join("");
        activeFiltersBar.style.display = "flex";
      } else {
        activeFiltersChips.innerHTML = "";
        activeFiltersBar.style.display = "none";
      }
    }

    // Đặt lại toàn bộ bộ lọc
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

      applyFilterAndSort();
    }

    // Lọc và sắp xếp sản phẩm (Tiêu chí 1 & Tiêu chí lọc phản ánh trên danh sách)
    function applyFilterAndSort() {
      if (isForcedEmpty) {
        filteredProducts = [];
        render();
        updateActiveFiltersBar();
        return;
      }

      let list = [...allProducts];

      // 1. Lọc danh mục
      if (currentCategory && currentCategory !== "all") {
        list = list.filter((p) => p.category === currentCategory);
      }

      // 2. Lọc tìm kiếm theo từ khóa (tìm theo tên, danh mục, mô tả)
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        list = list.filter((p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.description && p.description.toLowerCase().includes(q))
        );
      }

      // 3. Lọc theo khoảng giá (Min - Max)
      if (minPrice !== null && !isNaN(minPrice)) {
        list = list.filter((p) => p.price >= minPrice);
      }
      if (maxPrice !== null && !isNaN(maxPrice)) {
        list = list.filter((p) => p.price <= maxPrice);
      }

      // 4. Sắp xếp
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
      currentPage = 1; // Reset về trang 1 khi lọc
      render();
      updateActiveFiltersBar();
    }

    // Tạo HTML cho 1 Product Card
    function renderCard(product) {
      const isVi = document.documentElement.lang === "vi";
      const badgeHtml = product.badge
        ? `<span class="shop-card__badge ${product.badgeType === 'new' ? 'shop-card__badge--new' : 'shop-card__badge--sale'}">${product.badge}</span>`
        : "";
      const oldPriceHtml = product.oldPrice
        ? `<span class="shop-card__old-price">${window.T1ShopFormat.money(product.oldPrice)}</span>`
        : "";

      return `
        <article class="shop-card" data-id="${product.id}">
          <div class="shop-card__thumb" data-action="open-detail">
            ${badgeHtml}
            <div class="shop-card__actions">
              <button class="shop-action-btn ${wishlistIds.has(product.id) ? "is-active" : ""}" type="button" aria-label="Yêu thích" data-action="toggle-wishlist">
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
                ${'<svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>'.repeat(5)}
              </span>
              <span class="shop-reviews-count">(${product.reviewsCount})</span>
            </div>
          </div>
        </article>
      `;
    }

    // Hiển thị giao diện danh sách và thanh phân trang (Tiêu chí 1 & 2)
    function render(isAppend = false) {
      const isVi = document.documentElement.lang === "vi";
      const totalItems = filteredProducts.length;
      const totalPages = Math.ceil(totalItems / pageSize) || 1;

      // Cập nhật đếm số sản phẩm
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

      // 1. Kiểm tra trạng thái rỗng (Empty State)
      if (totalItems === 0) {
        if (gridItemsContainer) gridItemsContainer.innerHTML = "";
        if (emptyStateEl) emptyStateEl.classList.add("is-visible");
        if (paginationContainer) paginationContainer.style.display = "none";
        if (loadMoreContainer) loadMoreContainer.style.display = "none";
        return;
      }

      if (emptyStateEl) emptyStateEl.classList.remove("is-visible");

      // 2. Cắt dữ liệu theo trang
      const startIndex = isAppend ? 0 : (currentPage - 1) * pageSize;
      const endIndex = currentPage * pageSize;
      const pageItems = filteredProducts.slice(startIndex, endIndex);

      // Render cards
      if (gridItemsContainer) {
        gridItemsContainer.innerHTML = pageItems.map(renderCard).join("");
        gridItemsContainer.querySelectorAll("img").forEach(setupImageFallback);
      }

      // 3. Render thanh phân trang số (Pagination: 1, 2, 3...)
      if (paginationContainer) {
        if (totalPages <= 1) {
          paginationContainer.style.display = "none";
        } else {
          paginationContainer.style.display = "flex";
          let pagHtml = `
            <button class="page-btn page-btn--prev" type="button" aria-label="Trang trước" ${currentPage === 1 ? 'disabled' : ''} data-page="${currentPage - 1}">
              <svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
          `;

          for (let p = 1; p <= totalPages; p++) {
            pagHtml += `
              <button class="page-btn ${p === currentPage ? 'is-active' : ''}" type="button" data-page="${p}">${p}</button>
            `;
          }

          pagHtml += `
            <button class="page-btn page-btn--next" type="button" aria-label="Trang sau" ${currentPage === totalPages ? 'disabled' : ''} data-page="${currentPage + 1}">
              <svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>
            </button>
          `;
          paginationContainer.innerHTML = pagHtml;
        }
      }

      // 4. Render nút Tải thêm (Load More)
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

    // Chuyển trang có hiệu ứng Loading Skeleton mượt mà
    function goToPage(page) {
      const totalPages = Math.ceil(filteredProducts.length / pageSize) || 1;
      if (page < 1 || page > totalPages || page === currentPage) return;

      setLoading(true);
      currentPage = page;

      setTimeout(() => {
        setLoading(false);
        render();
        // Cuộn mượt về đầu danh sách sản phẩm
        const shopHeader = document.querySelector(".shop-header");
        if (shopHeader) {
          shopHeader.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 350);
    }

    // Bật/tắt trạng thái Loading (Skeleton)
    function setLoading(loading) {
      isLoading = loading;
      if (gridContainer) {
        gridContainer.classList.toggle("is-loading", loading);
      }
    }

    // Mở Product Details Modal (Tiêu chí 3)
    function openProductDetails(product) {
      currentModalProduct = product;
      if (!detailModal || !product) return;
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
        modalBadge.className = `shop-card__badge product-modal__badge ${product.badgeType === 'new' ? 'shop-card__badge--new' : 'shop-card__badge--sale'}`;
        modalBadge.style.display = "inline-block";
      } else {
        modalBadge.style.display = "none";
      }

      modalStock.textContent = Number(product.stock) > 0
        ? (isVi ? `Còn ${product.stock} sản phẩm` : `${product.stock} in stock`)
        : (isVi ? "Hết hàng" : "Out of stock");
      if (modalAddCartBtn) {
        modalAddCartBtn.dataset.variantId = product.variantId || "";
        modalAddCartBtn.disabled = !product.variantId || Number(product.stock) < 1;
      }
      modalDesc.textContent = product.description || (isVi ? "Chưa có mô tả cho sản phẩm này." : "No description is available for this product.");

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

    // ========================================================
    // SỰ KIỆN TƯƠNG TÁC
    // ========================================================

    // Click nút phân trang
    if (paginationContainer) {
      paginationContainer.addEventListener("click", (e) => {
        const btn = e.target.closest(".page-btn");
        if (btn && !btn.disabled) {
          const targetPage = parseInt(btn.getAttribute("data-page"), 10);
          if (targetPage) goToPage(targetPage);
        }
      });
    }

    // Click nút Tải thêm (Load More)
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener("click", () => {
        loadMoreBtn.classList.add("is-loading");
        loadMoreBtn.disabled = true;

        setTimeout(() => {
          currentPage += 1;
          render(true); // Hiển thị tiếp các sản phẩm
          loadMoreBtn.classList.remove("is-loading");
          loadMoreBtn.disabled = false;
          const isVi = document.documentElement.lang === "vi";
          showToast(isVi ? "Đã tải thêm sản phẩm mới!" : "Loaded more products!");
        }, 400);
      });
    }

    // Bấm xem chi tiết hoặc tương tác trên card sản phẩm
    if (gridItemsContainer) {
      gridItemsContainer.addEventListener("click", async (e) => {
        const card = e.target.closest(".shop-card");
        if (!card) return;

        const productId = parseInt(card.getAttribute("data-id"), 10);
        const product = allProducts.find((p) => p.id === productId);
        if (!product) return;

        // Bấm nút yêu thích
        const wishBtn = e.target.closest('[data-action="toggle-wishlist"]');
        if (wishBtn) {
          e.preventDefault();
          e.stopPropagation();
          const isVi = document.documentElement.lang === "vi";
          if (window.T1Shop && !window.T1Shop.isLoggedIn()) {
            alert(isVi ? "Vui lòng đăng nhập để lưu sản phẩm vào danh sách yêu thích!" : "Please log in to save items to your wishlist!");
            try { sessionStorage.setItem("t1shop-return-url", window.location.href); } catch (_) {}
            window.location.href = "./Login.html";
            return;
          }
          try {
            if (wishlistIds.has(product.id)) { await window.T1ShopWishlistApi.remove(product.id); wishlistIds.delete(product.id); wishBtn.classList.remove("is-active"); }
            else { await window.T1ShopWishlistApi.add(product.id); wishlistIds.add(product.id); wishBtn.classList.add("is-active"); }
            showToast(wishlistIds.has(product.id) ? (isVi ? `Đã thêm "${product.name}" vào danh sách yêu thích!` : `Added "${product.name}" to wishlist!`) : (isVi ? `Đã bỏ lưu "${product.name}"!` : `Removed "${product.name}" from wishlist!`));
          } catch (error) { showToast(error.message || "Không thể cập nhật danh sách yêu thích."); }
          return;
        }

        // Bấm nút thêm vào giỏ hàng
        const addCartBtn = e.target.closest('[data-action="add-cart"]');
        if (addCartBtn) {
          e.preventDefault();
          e.stopPropagation();
addProductToCart(product, 1);
          return;
        }

        // Bấm Quick View, Ảnh hoặc Tên sản phẩm -> Mở Product Details Modal (Tiêu chí 3)
        const openDetailTrigger = e.target.closest('[data-action="open-detail"]') || e.target.closest('[data-action="quick-view"]');
        if (openDetailTrigger) {
          e.preventDefault();
          openProductDetails(product);
        }
      });
    }

    // Bộ lọc danh mục (Pills)
    categoryBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        categoryBtns.forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        currentCategory = btn.getAttribute("data-category") || "all";
        isForcedEmpty = false;
        if (demoEmptyBtn) demoEmptyBtn.classList.remove("is-active");

        setLoading(true);
        setTimeout(() => {
          setLoading(false);
          applyFilterAndSort();
        }, 250);
      });
    });

    // Tìm kiếm sản phẩm (Hỗ trợ Debounce, nút Clear và phím Enter)
    if (searchInput) {
      let searchDebounce = null;
      searchInput.addEventListener("input", (e) => {
        const val = e.target.value;
        if (searchClearBtn) {
          searchClearBtn.style.display = val.trim() ? "flex" : "none";
        }
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(() => {
          searchQuery = val;
          isForcedEmpty = false;
          applyFilterAndSort();
        }, 200);
      });

      // Bấm Enter tìm kiếm ngay lập tức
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

    // Nút Xóa nhanh từ khóa trong ô tìm kiếm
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

    // Đồng bộ tìm kiếm với thanh tìm kiếm Header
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

    // Lọc theo khoảng giá (Price Filter)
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

    // Áp dụng khoảng giá tùy chỉnh (Custom Min - Max)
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

    // Thao tác trên thanh Tiêu chí lọc (Active Filters Chips & Clear All)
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

    // Sắp xếp
    if (sortSelect) {
      sortSelect.addEventListener("change", (e) => {
        sortBy = e.target.value;
        setLoading(true);
        setTimeout(() => {
          setLoading(false);
          applyFilterAndSort();
        }, 200);
      });
    }

    // Nút Reset ở Empty State (Gọi hàm reset sạch toàn bộ bộ lọc)
    if (emptyResetBtn) {
      emptyResetBtn.addEventListener("click", () => {
        resetAllFilters();
      });
    }

    // Demo Button: Thử nghiệm bật/tắt Loading Skeleton
    if (demoLoadingBtn) {
      demoLoadingBtn.addEventListener("click", () => {
        const nextState = !isLoading;
        setLoading(nextState);
        demoLoadingBtn.classList.toggle("is-active", nextState);
        if (nextState) {
          // Tự tắt sau 3 giây để tiện quan sát
          setTimeout(() => {
            setLoading(false);
            demoLoadingBtn.classList.remove("is-active");
          }, 3000);
        }
      });
    }

    // Demo Button: Thử nghiệm bật/tắt Trạng thái Rỗng (Empty State)
    if (demoEmptyBtn) {
      demoEmptyBtn.addEventListener("click", () => {
        isForcedEmpty = !isForcedEmpty;
        demoEmptyBtn.classList.toggle("is-active", isForcedEmpty);
        applyFilterAndSort();
      });
    }

    // Điều khiển trong Product Details Modal
    if (modalQtyMinus && modalQtyInput) {
      modalQtyMinus.addEventListener("click", () => {
        let v = parseInt(modalQtyInput.value, 10) || 1;
        if (v > 1) modalQtyInput.value = v - 1;
      });
    }

    if (modalQtyPlus && modalQtyInput) {
      modalQtyPlus.addEventListener("click", () => {
        let v = parseInt(modalQtyInput.value, 10) || 1;
        if (v < 99) modalQtyInput.value = v + 1;
      });
    }

    if (modalFavBtn) {
      modalFavBtn.addEventListener("click", async function () {
        const isVi = document.documentElement.lang === "vi";
        if (window.T1Shop && !window.T1Shop.isLoggedIn()) {
          alert(isVi ? "Vui lòng đăng nhập để lưu sản phẩm vào danh sách yêu thích!" : "Please log in to save items to your wishlist!");
          try { sessionStorage.setItem("t1shop-return-url", window.location.href); } catch (_) {}
          window.location.href = "./Login.html";
          return;
        }
        if (!currentModalProduct) return;
        try {
          const isSaved = wishlistIds.has(currentModalProduct.id);
          if (isSaved) { await window.T1ShopWishlistApi.remove(currentModalProduct.id); wishlistIds.delete(currentModalProduct.id); }
          else { await window.T1ShopWishlistApi.add(currentModalProduct.id); wishlistIds.add(currentModalProduct.id); }
          this.classList.toggle("is-active", !isSaved);
          showToast(isSaved ? (isVi ? "Đã bỏ lưu khỏi mục yêu thích!" : "Removed from wishlist favorites!") : (isVi ? "Đã lưu vào mục yêu thích!" : "Added to wishlist favorites!"));
        } catch (error) { showToast(error.message || "Không thể cập nhật danh sách yêu thích."); }
      });
    }

    if (modalAddCartBtn) {
      modalAddCartBtn.addEventListener("click", () => {
        const product = allProducts.find((item) => String(item.variantId) === modalAddCartBtn.dataset.variantId);
        const quantity = Math.max(1, Number(modalQtyInput?.value) || 1);
        if (product) addProductToCart(product, quantity);
      });
    }

    // Đóng Modal (Nút X hoặc click overlay)
    document.addEventListener("click", (e) => {
      if (e.target.closest('[data-action="close-modal"]')) {
        e.preventDefault();
        closeProductDetails();
      }
    });

    // Đóng Modal bằng phím ESC
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && detailModal && detailModal.classList.contains("is-open")) {
        closeProductDetails();
      }
    });

    // Đọc URL search params khi mở trang (ví dụ ?q=keyboard hoặc ?category=gaming hoặc ?min=100&max=500)
    function initFromUrlParams() {
      try {
        const params = new URLSearchParams(window.location.search);
        const qParam = params.get("q");
        const catParam = params.get("category");
        const minParam = params.get("min");
        const maxParam = params.get("max");

        let needFilter = false;

        if (qParam && qParam.trim()) {
          searchQuery = qParam.trim();
          if (searchInput) {
            searchInput.value = searchQuery;
            if (searchClearBtn) searchClearBtn.style.display = "flex";
          }
          if (headerSearchInput) headerSearchInput.value = searchQuery;
          needFilter = true;
        }

        if (catParam && catParam.trim()) {
          currentCategory = catParam.trim().toLowerCase();
          categoryBtns.forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-category") === currentCategory));
          needFilter = true;
        }

        if (minParam !== null && minParam !== "" && !isNaN(parseFloat(minParam))) {
          minPrice = parseFloat(minParam);
          if (minPriceInput) minPriceInput.value = minPrice;
          needFilter = true;
        }
        if (maxParam !== null && maxParam !== "" && !isNaN(parseFloat(maxParam))) {
          maxPrice = parseFloat(maxParam);
          if (maxPriceInput) maxPriceInput.value = maxPrice;
          needFilter = true;
        }

        if (needFilter) {
          if ((minPrice !== null || maxPrice !== null) && priceFilterSelect) {
            priceFilterSelect.value = "custom";
            if (customPriceWrap) customPriceWrap.style.display = "inline-flex";
          }
          applyFilterAndSort();
        }
      } catch (err) { }
    }

    // Đồng bộ đa ngôn ngữ (EN <-> VI)
    function applyShopLanguage(lang) {
      const isVi = lang === "vi";

      // Tiêu đề
      const titleEl = document.getElementById("shopPageTitle");
      if (titleEl) titleEl.textContent = isVi ? "Danh Sách Sản Phẩm" : "Explore Our Products";

      const bcShop = document.getElementById("breadcrumbShop");
      if (bcShop) bcShop.textContent = isVi ? "Cửa Hàng" : "Shop";

      const bcCur = document.getElementById("breadcrumbCurrent");
      if (bcCur) bcCur.textContent = isVi ? "Tất Cả Sản Phẩm" : "All Products";

      // Placeholder tìm kiếm
      if (searchInput) {
        searchInput.placeholder = isVi ? "Tìm kiếm sản phẩm..." : "Search products...";
      }

      // Dropdown sort
      if (sortSelect) {
        sortSelect.options[0].text = isVi ? "Nổi bật" : "Featured";
        sortSelect.options[1].text = isVi ? "Giá: Thấp đến Cao" : "Price: Low to High";
        sortSelect.options[2].text = isVi ? "Giá: Cao đến Thấp" : "Price: High to Low";
        sortSelect.options[3].text = isVi ? "Đánh giá cao nhất" : "Highest Rated";
      }

      // Dropdown khoảng giá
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

      // Empty state
      const emptyTitle = document.getElementById("shopEmptyTitle");
      if (emptyTitle) emptyTitle.textContent = isVi ? "Không tìm thấy sản phẩm nào" : "No products found";

      const emptyDesc = document.getElementById("shopEmptyDesc");
      if (emptyDesc) {
        emptyDesc.textContent = isVi
          ? "Không có sản phẩm nào khớp với từ khóa và tiêu chí lọc hiện tại. Vui lòng thử lại với tiêu chí khác."
          : "No products match your current search keyword & filter criteria. Try adjusting your filters.";
      }

      const emptyBtn = document.getElementById("shopEmptyResetBtn");
      if (emptyBtn) emptyBtn.textContent = isVi ? "Xóa Bộ Lọc & Xem Tất Cả" : "Clear All Filters";

      // Modal add to cart
      const modalCartSpan = document.getElementById("modalAddCartText");
      if (modalCartSpan) modalCartSpan.textContent = isVi ? "Thêm vào giỏ" : "Add To Cart";

      render();
      updateActiveFiltersBar();
    }

    // Quan sát thay đổi ngôn ngữ trên thẻ <html>
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((m) => {
        if (m.type === "attributes" && m.attributeName === "lang") {
          applyShopLanguage(document.documentElement.lang);
        }
      });
    });
    observer.observe(document.documentElement, { attributes: true });

    // Khởi tạo ban đầu
    const initialLang = document.documentElement.lang || localStorage.getItem("t1_selected_lang") || "en";
    applyShopLanguage(initialLang);
    initFromUrlParams();
    tryFetchBackendProducts();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initShopPage);
  } else {
    initShopPage();
  }
})();




