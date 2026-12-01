/**
 * T1 Shop - Header Search Bar & Global Autocomplete Component
 * Hỗ trợ tìm kiếm theo từ khóa, gợi ý danh mục và khoảng giá trên tất cả các trang
 * Tiêu chí chấp nhận:
 * 1. Tìm theo từ khóa và lọc danh mục / khoảng giá
 * 2. Tiêu chí lọc được phản ánh trên danh sách và URL parameters (?q=, ?category=, ?min=, ?max=)
 * 3. Không có kết quả hiển thị empty state
 * 4. Đồng bộ trên toàn bộ các file: Shop.html, Home.html, WishList.html, AccountDropdownWithAccount.html
 */

(() => {
  // SVG Data URI fallback khi ảnh không tải được
  const FALLBACK_IMAGE =
    "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2280%22%20height%3D%2280%22%20viewBox%3D%220%200%2080%2080%22%20fill%3D%22none%22%3E%3Crect%20width%3D%2280%22%20height%3D%2280%22%20fill%3D%22%23F5F5F5%22%2F%3E%3Ccircle%20cx%3D%2240%22%20cy%3D%2240%22%20r%3D%2218%22%20fill%3D%22%23E0E0E0%22%2F%3E%3Ctext%20x%3D%2240%22%20y%3D%2244%22%20text-anchor%3D%22middle%22%20fill%3D%22%23888%22%20font-size%3D%2210%22%3ET1%3C%2Ftext%3E%3C%2Fsvg%3E";

  // Danh mục sản phẩm chuẩn hóa
  const CATEGORIES = [
    {
      key: "gaming",
      en: "Gaming",
      vi: "Gaming & Phụ Kiện",
      keywords: [
        "gaming",
        "game",
        "tay cam",
        "gamepad",
        "ban phim",
        "keyboard",
        "chuot",
        "mouse",
      ],
    },
    {
      key: "computers",
      en: "Computers",
      vi: "Máy Tính & Laptop",
      keywords: [
        "computer",
        "computers",
        "laptop",
        "pc",
        "man hinh",
        "monitor",
        "asus",
        "fhd",
      ],
    },
    {
      key: "electronics",
      en: "Electronics",
      vi: "Đồ Điện Tử",
      keywords: [
        "electronics",
        "dien tu",
        "camera",
        "may anh",
        "eos",
        "loa",
        "speaker",
        "jbl",
        "cooler",
        "tan nhiet",
        "cpu",
      ],
    },
    {
      key: "fashion",
      en: "Fashion",
      vi: "Thời Trang",
      keywords: [
        "fashion",
        "thoi trang",
        "tui",
        "bag",
        "duffle",
        "gucci",
        "jacket",
        "ao khoac",
        "coat",
        "satin",
      ],
    },
    {
      key: "home-lifestyle",
      en: "Home & Lifestyle",
      vi: "Nhà Cửa & Đời Sống",
      keywords: [
        "home",
        "lifestyle",
        "nha cua",
        "chair",
        "ghe",
        "bookshelf",
        "ke sach",
        "gia sach",
      ],
    },
    {
      key: "sports",
      en: "Sports",
      vi: "Thể Thao",
      keywords: [
        "sports",
        "sport",
        "the thao",
        "cleats",
        "giay da bong",
        "soccer",
        "zoom",
      ],
    },
    {
      key: "health-beauty",
      en: "Health & Beauty",
      vi: "Sức Khỏe & Làm Đẹp",
      keywords: [
        "health",
        "beauty",
        "lam dep",
        "curology",
        "my pham",
        "skincare",
      ],
    },
    {
      key: "baby-toys",
      en: "Baby & Toys",
      vi: "Đồ Chơi & Mẹ Bé",
      keywords: [
        "baby",
        "toys",
        "do choi",
        "toy",
        "electric car",
        "o to dien",
        "mercedes",
      ],
    },
    {
      key: "groceries",
      en: "Groceries",
      vi: "Bách Hóa & Thú Cưng",
      keywords: ["groceries", "dog food", "thuc an cho", "pet", "thu cung"],
    },
  ];


  const PRICE_PRESETS = [
    {
      labelEn: "Under ₫1,000,000",
      labelVi: "Dưới 1.000.000₫",
      min: 0,
      max: 1000000,
      keywords: [
        "duoi 1000000",
        "duoi 1 trieu",
        "under 1000000",
        "<1000000",
        "gia re",
        "re",
      ],
    },
    {
      labelEn: "₫1,000,000 – ₫5,000,000",
      labelVi: "Từ 1.000.000₫ đến 5.000.000₫",
      min: 1000000,
      max: 5000000,
      keywords: ["1000000-5000000", "1-5 trieu", "tam trung"],
    },
    {
      labelEn: "₫5,000,000 – ₫10,000,000",
      labelVi: "Từ 5.000.000₫ đến 10.000.000₫",
      min: 5000000,
      max: 10000000,
      keywords: ["5000000-10000000", "5-10 trieu"],
    },
    {
      labelEn: "Over ₫10,000,000",
      labelVi: "Trên 10.000.000₫",
      min: 10000000,
      max: null,
      keywords: [
        "tren 10000000",
        "tren 10 trieu",
        "over 10000000",
        ">10000000",
        "cao cap",
      ],
    },
  ];

  let CATALOG_PRODUCTS = [];

  // Hàm chuyển đổi đường dẫn Shop.html chuẩn xác theo ngữ cảnh thư mục
  function resolveShopUrl() {
    const path = window.location.pathname;
    if (path.includes("/pages/") || path.endsWith("/pages")) {
      return "./Shop.html";
    }
    return "/frontend/pages/Shop.html";
  }

  // Hàm chuyển đổi đường dẫn ProductDetails.html chuẩn xác theo ngữ cảnh thư mục
  function resolveProductDetailsUrl() {
    const path = window.location.pathname;
    if (path.includes("/pages/") || path.endsWith("/pages")) {
      return "./ProductDetails.html";
    }
    return "/frontend/pages/ProductDetails.html";
  }

  // Khử dấu tiếng Việt để tìm kiếm không phân biệt dấu
  function removeAccents(str) {
    if (!str) return "";
    return str
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase();
  }

  // Escape HTML an toàn
  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // Highlight từ khóa tìm kiếm
  function highlightMatch(text, query) {
    if (!query) return escapeHtml(text);
    const escapedText = escapeHtml(text);
    const cleanQ = escapeHtml(query.trim());
    if (!cleanQ) return escapedText;

    try {
      const regex = new RegExp(
        `(${cleanQ.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`,
        "gi",
      );
      return escapedText.replace(
        regex,
        "<mark class='search-highlight'>$1</mark>",
      );
    } catch {
      return escapedText;
    }
  }

  // Khởi tạo thanh tìm kiếm trên trang hiện tại
  function initHeaderSearchBar() {
    const searchForm =
      document.querySelector('.search[role="search"]') ||
      document.querySelector("form.search");
    if (!searchForm) return;

    const searchInput =
      searchForm.querySelector('input[type="search"]') ||
      searchForm.querySelector('input[name="q"]');
    if (!searchInput) return;

    // 1. Cấu hình form đích đến trang Shop.html
    const shopUrl = resolveShopUrl();
    const detailsUrl = resolveProductDetailsUrl();
    searchForm.setAttribute("action", shopUrl);
    searchForm.setAttribute("method", "get");
    searchForm.setAttribute("role", "search");
    searchForm.classList.add("header-search-enhanced");

    searchInput.setAttribute("name", "q");
    searchInput.setAttribute("autocomplete", "off");
    searchInput.setAttribute("spellcheck", "false");
    window.T1ShopProductsApi.list()
      .then((items) => {
        CATALOG_PRODUCTS = (Array.isArray(items) ? items : []).map((item) => ({
          id: item.id,
          name: item.name,
          category: String(item.category_id || "all"),
          price: Number(item.price),
          oldPrice: null,
          image: item.image_url || FALLBACK_IMAGE,
          description: item.description || "",
        }));
        if (searchInput.value.trim()) renderSuggestions(searchInput.value);
      })
      .catch(() => {
        CATALOG_PRODUCTS = [];
      });

    // 2. Thêm hoặc chuẩn hóa nút Xóa nhanh (✕) duy nhất
    const CLEAR_ICON_SVG =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
    let clearBtn = searchForm.querySelector(".search-clear-btn");
    if (!clearBtn) {
      clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "search-clear-btn";
      clearBtn.setAttribute("aria-label", "Xóa từ khóa");
      clearBtn.innerHTML = CLEAR_ICON_SVG;
      clearBtn.style.display = "none";

      const submitBtn =
        searchForm.querySelector('button[type="submit"]') ||
        searchForm.querySelector("button");
      if (submitBtn) {
        searchForm.insertBefore(clearBtn, submitBtn);
      } else {
        searchForm.appendChild(clearBtn);
      }
    } else {
      clearBtn.innerHTML = CLEAR_ICON_SVG;
    }

    // 3. Tạo Dropdown hiển thị kết quả Live Search
    let dropdown = searchForm.querySelector(".search-autocomplete-dropdown");
    if (!dropdown) {
      dropdown = document.createElement("div");
      dropdown.className = "search-autocomplete-dropdown";
      dropdown.id = "headerSearchDropdown";
      dropdown.style.display = "none";
      searchForm.appendChild(dropdown);
    }

    let activeIndex = -1;
    let debounceTimer = null;

    // Đọc query sẵn có từ URL nếu đang ở trang Shop
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const initialQ = urlParams.get("q");
      if (initialQ && initialQ.trim()) {
        searchInput.value = initialQ.trim();
        clearBtn.style.display = "flex";
      }
    } catch {
      // Ignore
    }

    // Hàm cập nhật trạng thái hiển thị của nút clear
    function updateClearButton() {
      const hasVal = Boolean(searchInput.value.trim());
      clearBtn.style.display = hasVal ? "flex" : "none";
    }

    // Lấy ngôn ngữ hiện tại
    function getIsVi() {
      return document.documentElement.lang === "vi";
    }

    // Đóng dropdown
    function closeDropdown() {
      dropdown.style.display = "none";
      dropdown.innerHTML = "";
      activeIndex = -1;
    }

    // Tìm kiếm và hiển thị gợi ý
    function renderSuggestions(query) {
      const q = query.trim();
      if (!q) {
        closeDropdown();
        return;
      }

      const isVi = getIsVi();
      const normQ = removeAccents(q);

      // A. Kiểm tra danh mục khớp từ khóa
      const matchedCategories = CATEGORIES.filter((c) => {
        const normKey = removeAccents(c.key);
        const normEn = removeAccents(c.en);
        const normVi = removeAccents(c.vi);
        const inKeywords = c.keywords.some(
          (kw) =>
            removeAccents(kw).includes(normQ) ||
            normQ.includes(removeAccents(kw)),
        );
        return (
          normKey.includes(normQ) ||
          normEn.includes(normQ) ||
          normVi.includes(normQ) ||
          inKeywords
        );
      });

      // B. Kiểm tra khoảng giá khớp từ khóa
      const matchedPrice = PRICE_PRESETS.find((p) => {
        return p.keywords.some((kw) => normQ.includes(removeAccents(kw)));
      });

      // C. Lọc sản phẩm khớp từ khóa (theo tên, danh mục, mô tả)
      const matchedProducts = CATALOG_PRODUCTS.filter((p) => {
        const normName = removeAccents(p.name);
        const normCat = removeAccents(p.category);
        const normDesc = removeAccents(p.description || "");
        return (
          normName.includes(normQ) ||
          normCat.includes(normQ) ||
          normDesc.includes(normQ)
        );
      });

      // Kiểm tra sản phẩm có trong Wishlist của trang WishList.html
      const wishlistCardIds = new Set();
      document
        .querySelectorAll(".wishlist-card[data-product-name]")
        .forEach((el) => {
          const pName = el.getAttribute("data-product-name");
          if (pName) wishlistCardIds.add(removeAccents(pName));
        });

      let html = "";

      // Khối 1: Gợi ý Lọc theo Danh Mục nếu có
      if (matchedCategories.length > 0) {
        const cat = matchedCategories[0];
        const catName = isVi ? cat.vi : cat.en;
        html += `
          <div class="search-dropdown__section">
            <div class="search-dropdown__section-title">
              <span>🏷️ ${isVi ? "Gợi ý danh mục" : "Category Match"}</span>
            </div>
            <a href="${shopUrl}?category=${encodeURIComponent(cat.key)}" class="search-category-chip-link" data-index="0">
              <span class="search-chip-badge">${isVi ? "Danh mục" : "Category"}</span>
              <span class="search-chip-name">${escapeHtml(catName)}</span>
              <span class="search-chip-action">${isVi ? "Lọc ngay →" : "Filter now →"}</span>
            </a>
          </div>
        `;
      }

      // Khối 2: Gợi ý Lọc theo Khoảng Giá nếu người dùng gõ từ khóa liên quan đến giá
      if (matchedPrice) {
        const priceLabel = isVi ? matchedPrice.labelVi : matchedPrice.labelEn;
        const priceQuery =
          matchedPrice.max !== null
            ? `min=${matchedPrice.min}&max=${matchedPrice.max}`
            : `min=${matchedPrice.min}`;
        html += `
          <div class="search-dropdown__section">
            <div class="search-dropdown__section-title">
              <span>💰 ${isVi ? "Gợi ý khoảng giá" : "Price Range Match"}</span>
            </div>
            <a href="${shopUrl}?${priceQuery}" class="search-price-chip-link" data-index="0">
              <span class="search-chip-badge">${isVi ? "Khoảng giá" : "Price Range"}</span>
              <span class="search-chip-name">${escapeHtml(priceLabel)}</span>
              <span class="search-chip-action">${isVi ? "Áp dụng giá →" : "Apply price →"}</span>
            </a>
          </div>
        `;
      }

      // Khối 3: Danh sách sản phẩm gợi ý
      if (matchedProducts.length > 0) {
        const displayList = matchedProducts.slice(0, 5);
        html += `
          <div class="search-dropdown__section">
            <div class="search-dropdown__section-title">
              <span>📦 ${isVi ? "Sản phẩm tìm thấy" : "Products Found"} (${matchedProducts.length})</span>
            </div>
            <div class="search-dropdown__list">
        `;

        displayList.forEach((prod) => {
          const highlightedName = highlightMatch(prod.name, q);
          const isWishlisted = wishlistCardIds.has(removeAccents(prod.name));
          const catObj = CATEGORIES.find((c) => c.key === prod.category);
          const catLabel = catObj
            ? isVi
              ? catObj.vi
              : catObj.en
            : prod.category;
          const oldPriceHtml = prod.oldPrice
            ? `<span class="search-item__old-price">$${prod.oldPrice}</span>`
            : "";
          const wlBadge = isWishlisted
            ? `<span class="search-item__wl-badge">❤️ ${isVi ? "Trong Wishlist" : "In Wishlist"}</span>`
            : "";

          const itemUrl = `${detailsUrl}?id=${encodeURIComponent(prod.id)}`;
          html += `
            <a href="${itemUrl}" class="search-dropdown__item" data-id="${prod.id}">
              <img src="${escapeHtml(prod.image)}" alt="${escapeHtml(prod.name)}" class="search-item__thumb" onerror="this.src='${FALLBACK_IMAGE}'">
              <div class="search-item__info">
                <div class="search-item__name">${highlightedName}</div>
                <div class="search-item__meta">
                  <span class="search-item__category">${escapeHtml(catLabel)}</span>
                  ${wlBadge}
                </div>
              </div>
              <div class="search-item__price-box">
                <span class="search-item__price">${window.T1ShopFormat.money(prod.price)}</span>
                ${oldPriceHtml}
              </div>
            </a>
          `;
        });

        html += `</div></div>`;

        // Footer xem toàn bộ kết quả trong Shop
        html += `
          <div class="search-dropdown__footer">
            <a href="${shopUrl}?q=${encodeURIComponent(q)}" class="search-dropdown__footer-link">
              <span>🔍 ${isVi ? `Xem tất cả ${matchedProducts.length} sản phẩm cho "${escapeHtml(q)}"` : `View all ${matchedProducts.length} products for "${escapeHtml(q)}"`}</span>
              <svg viewBox="0 0 24 24" class="search-arrow-icon"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </a>
          </div>
        `;
      } else {
        // Khối 4: Empty State khi không tìm thấy kết quả nào
        html += `
          <div class="search-dropdown__empty">
            <div class="search-dropdown__empty-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <circle cx="11" cy="11" r="7"></circle>
                <path d="m16 16 5 5"></path>
                <line x1="8" y1="11" x2="14" y2="11"></line>
              </svg>
            </div>
            <div class="search-dropdown__empty-title">
              ${isVi ? `Không tìm thấy kết quả cho "${escapeHtml(q)}"` : `No results found for "${escapeHtml(q)}"`}
            </div>
            <div class="search-dropdown__empty-desc">
              ${isVi ? "Hãy thử tìm bằng từ khóa chung hơn (ví dụ: Gamepad, Keyboard, Laptop, Gucci...) hoặc duyệt theo danh mục." : "Try searching with broader terms (e.g., Gamepad, Keyboard, Laptop...) or explore all products."}
            </div>
            <a href="${shopUrl}" class="search-dropdown__empty-btn">
              ${isVi ? "Khám phá tất cả sản phẩm trong Shop" : "Explore All Products in Shop"} →
            </a>
          </div>
        `;
      }

      dropdown.innerHTML = html;
      dropdown.style.display = "block";
      activeIndex = -1;
    }

    // Lắng nghe sự kiện gõ từ khóa (Debounce 150ms)
    searchInput.addEventListener("input", (e) => {
      const val = e.target.value;
      updateClearButton();

      // Nếu đang ở trang WishList.html, hỗ trợ lọc danh sách Wishlist trực tiếp trên trang
      if (document.querySelector(".wishlist-page")) {
        filterWishlistPage(val);
      }

      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        renderSuggestions(val);
      }, 150);
    });

    // Lắng nghe sự kiện focus
    searchInput.addEventListener("focus", () => {
      if (searchInput.value.trim()) {
        renderSuggestions(searchInput.value);
      }
    });

    // Phím điều hướng Up, Down, Enter, Escape
    searchInput.addEventListener("keydown", (e) => {
      const items = dropdown.querySelectorAll(
        ".search-category-chip-link, .search-price-chip-link, .search-dropdown__item, .search-dropdown__footer-link",
      );
      if (e.key === "ArrowDown") {
        if (dropdown.style.display === "block" && items.length > 0) {
          e.preventDefault();
          activeIndex = (activeIndex + 1) % items.length;
          items.forEach((item, idx) =>
            item.classList.toggle("is-focused", idx === activeIndex),
          );
          items[activeIndex].scrollIntoView({ block: "nearest" });
        }
      } else if (e.key === "ArrowUp") {
        if (dropdown.style.display === "block" && items.length > 0) {
          e.preventDefault();
          activeIndex = (activeIndex - 1 + items.length) % items.length;
          items.forEach((item, idx) =>
            item.classList.toggle("is-focused", idx === activeIndex),
          );
          items[activeIndex].scrollIntoView({ block: "nearest" });
        }
      } else if (e.key === "Enter") {
        if (
          dropdown.style.display === "block" &&
          activeIndex >= 0 &&
          items[activeIndex]
        ) {
          e.preventDefault();
          items[activeIndex].click();
        } else {
          // Cho phép submit bình thường đến Shop.html?q=...
          closeDropdown();
        }
      } else if (e.key === "Escape") {
        closeDropdown();
      }
    });

    // Nút Clear ✕
    clearBtn.addEventListener("click", () => {
      searchInput.value = "";
      updateClearButton();
      closeDropdown();
      searchInput.focus();

      // Nếu ở trang WishList, khôi phục lại tất cả sản phẩm
      if (document.querySelector(".wishlist-page")) {
        filterWishlistPage("");
      }

      // Nếu ở trang Shop.html, đồng bộ với input trong trang và kích hoạt filter
      const shopInput = document.getElementById("shopSearchInput");
      if (shopInput) {
        shopInput.value = "";
        const shopClearBtn = document.getElementById("shopSearchClear");
        if (shopClearBtn) shopClearBtn.style.display = "none";
        shopInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });

    // Đóng dropdown khi click bên ngoài
    document.addEventListener("click", (e) => {
      if (!searchForm.contains(e.target)) {
        closeDropdown();
      }
    });

    // Lọc Wishlist trực tiếp trên trang WishList.html
    function filterWishlistPage(keyword) {
      const q = keyword.trim().toLowerCase();
      const normQ = removeAccents(q);
      const cards = document.querySelectorAll("#wishlistGrid .wishlist-card");
      const emptyState = document.getElementById("wishlistEmptyState");
      const grid = document.getElementById("wishlistGrid");
      if (!cards.length) return;

      let visibleCount = 0;
      cards.forEach((card) => {
        const name =
          card.getAttribute("data-product-name") ||
          card.querySelector(".wishlist-card__title")?.textContent ||
          "";
        const normName = removeAccents(name);
        const isMatch = !normQ || normName.includes(normQ);
        card.style.display = isMatch ? "" : "none";
        if (isMatch) visibleCount++;
      });

      const countBadge = document.getElementById("wishlistCount");
      if (countBadge) {
        countBadge.textContent = visibleCount;
      }

      if (emptyState && grid) {
        if (visibleCount === 0 && q) {
          grid.style.display = "none";
          emptyState.classList.add("is-visible");
          const titleEl = emptyState.querySelector(".empty-title");
          const descEl = emptyState.querySelector(".empty-desc");
          const isVi = getIsVi();
          if (titleEl)
            titleEl.textContent = isVi
              ? `Không có sản phẩm nào khớp với "${keyword}"`
              : `No wishlist items match "${keyword}"`;
          if (descEl)
            descEl.textContent = isVi
              ? "Hãy thử tìm bằng từ khóa khác hoặc xóa ô tìm kiếm để xem toàn bộ danh sách yêu thích."
              : "Try adjusting your search query or clear the search to view all items.";
        } else if (visibleCount > 0) {
          grid.style.display = "grid";
          emptyState.classList.remove("is-visible");
        }
      }
    }
  }

  // Khởi động khi DOM sẵn sàng
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initHeaderSearchBar);
  } else {
    initHeaderSearchBar();
  }
})();
