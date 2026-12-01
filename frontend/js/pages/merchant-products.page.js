/**
 * Controller cho trang ProductManagement.html (Quản Lý Sản Phẩm)
 * Lấy dữ liệu Read-Only từ GET /api/products & GET /api/categories (công khai) và GET /api/inventory (nếu có quyền).
 */
(function (global) {
  "use strict";

  const MS = global.T1MerchantSuite;
  if (!MS) return;

  const FALLBACK_PRODUCTS = [
    {
      id: 1,
      name: "Tay Cầm PS5 DualSense Wireless Controller",
      slug: "gp-ps5-01",
      category_id: 1,
      category_name: "Thiết bị gaming",
      price: 1890000,
      stock: 24,
      rating: 4.9,
      status: "Published",
      image_url: "../assets/images/products/GP11_PRD3 1.png",
      variants: [{ sku: "GP-PS5-01", color: "Trắng", size: null, stock: 24, price: 1890000 }]
    },
    {
      id: 2,
      name: "Bàn Phím Cơ TKL RGB Pro Hot-swap Switch",
      slug: "kb-rgb-87",
      category_id: 1,
      category_name: "Thiết bị gaming",
      price: 1250000,
      stock: 3,
      rating: 4.7,
      status: "Published",
      image_url: "../assets/images/products/Frame 612.png",
      variants: [{ sku: "KB-RGB-87", color: "Đen", size: null, stock: 3, price: 1250000 }]
    },
    {
      id: 3,
      name: "Tai Nghe Chống Ồn Chủ Động ANC Pro Sound",
      slug: "ep-anc-09",
      category_id: 2,
      category_name: "Phụ kiện & Đồ lưu niệm",
      price: 2450000,
      stock: 0,
      rating: 4.8,
      status: "Published",
      image_url: "../assets/images/products/Frame 610.png",
      variants: [{ sku: "EP-ANC-09", color: "Bạc", size: null, stock: 0, price: 2450000 }]
    },
    {
      id: 4,
      name: "Màn hình gaming MSI UltraWide",
      slug: "sw-ult-44",
      category_id: 3,
      category_name: "Máy tính & thiết bị stream",
      price: 3690000,
      stock: 42,
      rating: 4.9,
      status: "Published",
      image_url: "../assets/images/products/Frame 613.png",
      variants: [{ sku: "SW-ULT-44", color: "Đen", size: null, stock: 42, price: 3690000 }]
    },
    {
      id: 5,
      name: "Chuột Gaming Không Dây Siêu Nhẹ 59g Pro",
      slug: "ms-pro-02",
      category_id: 1,
      category_name: "Thiết bị gaming",
      price: 850000,
      stock: 68,
      rating: 4.6,
      status: "Published",
      image_url: "../assets/images/products/Frame 611.png",
      variants: [{ sku: "MS-PRO-02", color: "Đỏ", size: null, stock: 68, price: 850000 }]
    }
  ];

  function getProductSku(product) {
    if (Array.isArray(product.variants) && product.variants.length && product.variants[0].sku) {
      return product.variants[0].sku;
    }
    return "SP-" + String(product.id || "0").padStart(3, "0");
  }

  function getPrimaryImage(product) {
    if (product.image_url) return product.image_url;
    if (Array.isArray(product.images) && product.images.length) return product.images[0].url;
    return "../assets/images/products/Frame 611.png";
  }

  function openProductModal(product, categoryMap) {
    const modal = document.getElementById("productDetailModal");
    const titleEl = document.getElementById("prodModalTitle");
    const bodyEl = document.getElementById("prodModalBody");
    if (!modal || !bodyEl) return;

    if (titleEl) titleEl.textContent = product.name;
    const catName = categoryMap[product.category_id] || product.category_name || ("Danh mục #" + product.category_id);
    const variants = Array.isArray(product.variants) ? product.variants : [];

    const variantsHtml = variants.length
      ? '<table class="ms-table" style="min-width:100%;margin-top:8px;"><thead><tr><th>SKU</th><th>Phân loại</th><th>Giá bán</th><th>Tồn kho</th></tr></thead><tbody>' +
        variants.map(function (v) {
          const opt = [v.color, v.size].filter(Boolean).join(" / ") || "Mặc định";
          return (
            "<tr>" +
            '<td><span class="sku-tag">' + MS.escapeHtml(v.sku) + "</span></td>" +
            "<td>" + MS.escapeHtml(opt) + "</td>" +
            "<td><strong>" + MS.escapeHtml(MS.formatVnd(v.price || product.price)) + "</strong></td>" +
            "<td>" + Number(v.stock || 0) + " cái</td>" +
            "</tr>"
          );
        }).join("") +
        "</tbody></table>"
      : '<p class="cell-sub">Không có biến thể phụ.</p>';

    bodyEl.innerHTML =
      '<div style="display:flex;gap:14px;align-items:flex-start;margin-bottom:14px;">' +
      '<img class="cell-thumb" style="width:76px;height:76px;" src="' + MS.escapeHtml(MS.resolveProductImage(getPrimaryImage(product))) + '" alt="">' +
      "<div>" +
      '<div style="font-size:15px;font-weight:700;">' + MS.escapeHtml(product.name) + "</div>" +
      '<div class="cell-sub" style="margin-top:4px;">Danh mục: ' + MS.escapeHtml(catName) + " • Trạng thái: " + MS.escapeHtml(product.status || "Published") + "</div>" +
      '<div style="margin-top:6px;font-size:16px;font-weight:800;color:var(--ms-red);">' + MS.escapeHtml(MS.formatVnd(product.price)) + "</div>" +
      "</div>" +
      "</div>" +
      '<p style="font-size:13px;color:#4b5563;line-height:1.5;">' + MS.escapeHtml(product.description || "Sản phẩm thuộc hệ thống T1 Shop.") + "</p>" +
      '<div style="margin-top:12px;"><strong style="font-size:13px;">Danh sách biến thể &amp; Tồn kho (Read-Only):</strong>' + variantsHtml + "</div>";

    modal.classList.add("is-open");
  }

  async function init() {
    MS.renderSidebar("products");
    const dataset = await MS.loadMerchantDataset();

    const categories = dataset.categories.length
      ? dataset.categories
      : [
          { id: 1, name: "Thiết bị gaming" },
          { id: 2, name: "Phụ kiện & Đồ lưu niệm" },
          { id: 3, name: "Máy tính & thiết bị stream" }
        ];

    const categoryMap = {};
    categories.forEach(function (c) {
      categoryMap[c.id] = c.name;
    });

    const products = dataset.products.length ? dataset.products : FALLBACK_PRODUCTS;

    // Nếu có inventory riêng từ GET /api/inventory, cập nhật chính xác tổng tồn theo product_id
    if (dataset.inventory.length > 0) {
      const invSum = {};
      dataset.inventory.forEach(function (inv) {
        invSum[inv.product_id] = (invSum[inv.product_id] || 0) + Number(inv.stock || 0);
      });
      products.forEach(function (p) {
        if (typeof invSum[p.id] === "number") p.stock = invSum[p.id];
      });
    }

    const params = new URLSearchParams(global.location.search);
    const initialStock = (params.get("stock") || "ALL").toUpperCase();

    const state = {
      search: "",
      stock: initialStock === "LOW" ? "LOW" : "ALL",
      price: "ALL",
      status: "ALL",
      categoryId: "ALL",
      page: 1,
      pageSize: 20
    };

    const stockSel = document.getElementById("prodStockSelect");
    if (stockSel) stockSel.value = state.stock;

    // Cập nhật KPI tổng hợp
    const outCount = products.filter(function (p) { return Number(p.stock || 0) <= 0; }).length;
    const lowCount = products.filter(function (p) { const s = Number(p.stock || 0); return s > 0 && s < 10; }).length;
    const goodCount = products.filter(function (p) { return Number(p.stock || 0) >= 10; }).length;
    const highRatingCount = products.filter(function (p) { return Number(p.rating || 0) >= 4.5; }).length;
    const totalVariants = products.reduce(function (sum, p) {
      return sum + (Array.isArray(p.variants) && p.variants.length ? p.variants.length : 1);
    }, 0);

    document.getElementById("prodHeaderCountPill").textContent = products.length + " sản phẩm đang kinh doanh";
    document.getElementById("kpiProdTotal").textContent = String(products.length);
    document.getElementById("kpiProdVariantsUnit").textContent = totalVariants + " SKU active";
    document.getElementById("kpiProdOut").textContent = String(outCount);
    document.getElementById("kpiProdLow").textContent = String(lowCount);
    document.getElementById("kpiProdHighlight").textContent = String(highRatingCount);

    const summaryDots = document.getElementById("prodStockSummaryDots");
    if (summaryDots) {
      summaryDots.innerHTML =
        '<span><strong style="color:#16a34a;">●</strong> Kho an toàn (≥10): <strong>' + goodCount + "</strong> mã</span>" +
        '<span><strong style="color:#d97706;">●</strong> Sắp hết (&lt;10): <strong>' + lowCount + "</strong> mã</span>" +
        '<span><strong style="color:#dc2626;">●</strong> Đã hết hàng: <strong>' + outCount + "</strong> mã</span>";
    }

    // Render Category Pills động từ backend
    const catTabs = document.getElementById("prodCategoryTabs");
    if (catTabs) {
      let tabsHtml = '<button class="ms-tab ms-tab--red is-active" type="button" data-cat="ALL">Tất cả danh mục (' + products.length + ")</button>";
      categories.forEach(function (cat) {
        const cnt = products.filter(function (p) { return Number(p.category_id) === Number(cat.id); }).length;
        if (cnt > 0) {
          tabsHtml += '<button class="ms-tab ms-tab--red" type="button" data-cat="' + cat.id + '">' + MS.escapeHtml(cat.name) + " (" + cnt + ")</button>";
        }
      });
      catTabs.innerHTML = tabsHtml;
      catTabs.querySelectorAll("[data-cat]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          catTabs.querySelectorAll("[data-cat]").forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          state.categoryId = btn.getAttribute("data-cat");
          state.page = 1;
          renderTable();
        });
      });
    }

    function getFilteredProducts() {
      return products.filter(function (p) {
        const stock = Number(p.stock || 0);
        const price = Number(p.price || 0);
        if (state.categoryId !== "ALL" && String(p.category_id) !== String(state.categoryId)) return false;
        if (state.status !== "ALL" && String(p.status) !== state.status) return false;
        if (state.stock === "GOOD" && stock < 10) return false;
        if (state.stock === "LOW" && (stock <= 0 || stock >= 10)) return false;
        if (state.stock === "OUT" && stock > 0) return false;
        if (state.price === "UNDER_500K" && price >= 500000) return false;
        if (state.price === "500K_2M" && (price < 500000 || price > 2000000)) return false;
        if (state.price === "OVER_2M" && price <= 2000000) return false;
        if (state.search) {
          const q = state.search.toLowerCase();
          const sku = getProductSku(p).toLowerCase();
          const hit = String(p.name || "").toLowerCase().includes(q) || sku.includes(q) || String(p.slug || "").toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      });
    }

    function updateSelectedCount() {
      const checked = document.querySelectorAll(".prod-row-cb:checked").length;
      const lbl = document.getElementById("selectedProductsText");
      if (lbl) lbl.textContent = "Chọn tất cả trên trang này (" + checked + " đã chọn)";
    }

    function renderTable() {
      const tbody = document.getElementById("productsTableBody");
      const infoEl = document.getElementById("prodPaginationInfo");
      const pagesEl = document.getElementById("prodPageButtons");
      if (!tbody) return;

      const filtered = getFilteredProducts();
      const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
      if (state.page > totalPages) state.page = totalPages;

      const startIdx = (state.page - 1) * state.pageSize;
      const slice = filtered.slice(startIdx, startIdx + state.pageSize);

      if (infoEl) {
        infoEl.textContent = filtered.length
          ? "Đang xem " + (startIdx + 1) + " đến " + (startIdx + slice.length) + " trong số " + filtered.length + " sản phẩm"
          : "Không có sản phẩm phù hợp";
      }

      if (!slice.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="ms-empty">Không tìm thấy sản phẩm nào khớp tiêu chí lọc.</td></tr>';
      } else {
        tbody.innerHTML = slice.map(function (p, idx) {
          const sku = getProductSku(p);
          const stock = Number(p.stock || 0);
          const catName = categoryMap[p.category_id] || p.category_name || ("Nhóm #" + p.category_id);
          const variantCount = Array.isArray(p.variants) ? p.variants.length : 1;

          let stockBadge = '<span class="ms-pill ms-pill--green">Tồn tốt</span>';
          let barCls = "kpi-progress__bar";
          let barWidth = Math.min(100, Math.max(30, stock * 2));
          let subNote = "Biến thể: " + variantCount + " lựa chọn";

          if (stock <= 0) {
            stockBadge = '<span class="ms-pill ms-pill--red">Hết hàng</span>';
            barCls = "kpi-progress__bar kpi-progress__bar--red";
            barWidth = 100;
            subNote = '<span style="color:#b91c1c;">Cần nhập hàng ngay</span>';
          } else if (stock < 10) {
            stockBadge = '<span class="ms-pill ms-pill--amber">Sắp hết hàng</span>';
            barCls = "kpi-progress__bar kpi-progress__bar--amber";
            barWidth = 28;
            subNote = '<span style="color:#b45309;">Chỉ còn ' + stock + " cái trong kho</span>";
          }

          return (
            '<tr class="is-clickable" data-prod-idx="' + (startIdx + idx) + '">' +
            '<td onclick="event.stopPropagation();"><input type="checkbox" class="prod-row-cb" aria-label="Chọn ' + MS.escapeHtml(p.name) + '"></td>' +
            '<td><img class="cell-thumb" src="' + MS.escapeHtml(MS.resolveProductImage(getPrimaryImage(p))) + '" alt="' + MS.escapeHtml(p.name) + '"></td>' +
            '<td><div class="cell-title">' + MS.escapeHtml(p.name) + '</div><div class="cell-sub"><span class="sku-tag">' + MS.escapeHtml(sku) + "</span> SLUG: " + MS.escapeHtml(p.slug || "—") + "</div></td>" +
            "<td><strong>" + MS.escapeHtml(catName) + '</strong><div class="cell-sub">Rating: ★ ' + MS.escapeHtml(p.rating || "5.0") + "</div></td>" +
            '<td><strong style="color:' + (stock <= 0 ? "#111827" : "#b91c1c") + ';font-size:14px;">' + MS.escapeHtml(MS.formatVnd(p.price)) + '</strong><div class="cell-sub">' + MS.escapeHtml(p.status || "Published") + "</div></td>" +
            '<td style="min-width:170px;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;"><strong>' + stock + " cái</strong>" + stockBadge + '</div><div class="kpi-progress"><div class="' + barCls + '" style="width:' + barWidth + '%;"></div></div><div class="cell-sub" style="margin-top:4px;">' + subNote + "</div></td>" +
            "</tr>"
          );
        }).join("");

        tbody.querySelectorAll("tr[data-prod-idx]").forEach(function (tr) {
          tr.addEventListener("click", function () {
            const p = filtered[Number(tr.getAttribute("data-prod-idx"))];
            if (p) openProductModal(p, categoryMap);
          });
        });

        tbody.querySelectorAll(".prod-row-cb").forEach(function (cb) {
          cb.addEventListener("change", updateSelectedCount);
        });
      }

      updateSelectedCount();

      if (pagesEl) {
        let html = '<button class="ms-page-btn" type="button" data-page="' + (state.page - 1) + '"' + (state.page <= 1 ? " disabled" : "") + ">&lt;</button>";
        for (let p = 1; p <= totalPages; p++) {
          html += '<button class="ms-page-btn' + (p === state.page ? " is-active" : "") + '" type="button" data-page="' + p + '">' + p + "</button>";
        }
        html += '<button class="ms-page-btn" type="button" data-page="' + (state.page + 1) + '"' + (state.page >= totalPages ? " disabled" : "") + ">&gt;</button>";
        pagesEl.innerHTML = html;
        pagesEl.querySelectorAll("[data-page]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            const next = Number(btn.getAttribute("data-page"));
            if (next >= 1 && next <= totalPages) {
              state.page = next;
              renderTable();
            }
          });
        });
      }
    }

    const searchInput = document.getElementById("prodSearchInput");
    searchInput?.addEventListener("input", function () {
      state.search = searchInput.value.trim();
      state.page = 1;
      renderTable();
    });

    ["prodStockSelect", "prodPriceSelect", "prodStatusSelect"].forEach(function (id) {
      const el = document.getElementById(id);
      el?.addEventListener("change", function () {
        if (id === "prodStockSelect") state.stock = el.value;
        if (id === "prodPriceSelect") state.price = el.value;
        if (id === "prodStatusSelect") state.status = el.value;
        state.page = 1;
        renderTable();
      });
    });

    document.getElementById("prodPageSize")?.addEventListener("change", function (e) {
      state.pageSize = Number(e.target.value) || 20;
      state.page = 1;
      renderTable();
    });

    document.getElementById("btnResetProdFilters")?.addEventListener("click", function () {
      state.search = "";
      state.stock = "ALL";
      state.price = "ALL";
      state.status = "ALL";
      state.categoryId = "ALL";
      state.page = 1;
      if (searchInput) searchInput.value = "";
      if (stockSel) stockSel.value = "ALL";
      document.getElementById("prodPriceSelect").value = "ALL";
      document.getElementById("prodStatusSelect").value = "ALL";
      document.querySelectorAll("#prodCategoryTabs [data-cat]").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-cat") === "ALL");
      });
      renderTable();
    });

    const selectAllCb = document.getElementById("selectAllProducts");
    selectAllCb?.addEventListener("change", function () {
      document.querySelectorAll(".prod-row-cb").forEach(function (cb) { cb.checked = selectAllCb.checked; });
      updateSelectedCount();
    });

    document.getElementById("btnExportProductsCsv")?.addEventListener("click", function () {
      const rows = getFilteredProducts();
      MS.exportCsv(
        "t1shop-products.csv",
        ["ID", "SKU", "TenSanPham", "DanhMuc", "GiaVND", "TonKho", "TrangThai"],
        rows.map(function (p) {
          return [p.id, getProductSku(p), p.name, categoryMap[p.category_id] || p.category_id, p.price, p.stock, p.status];
        })
      );
    });

    ["btnBatchPriceNotice", "btnAddProductNotice", "btnHideSelected", "btnTagPromo", "btnDeleteSelected"].forEach(function (id) {
      document.getElementById(id)?.addEventListener("click", function (e) {
        MS.showReadOnlyNotice(e.currentTarget.textContent.trim());
      });
    });

    document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.getElementById("productDetailModal")?.classList.remove("is-open");
      });
    });

    MS.wireHeaderControls(dataset, function (topQuery) {
      state.search = topQuery;
      if (searchInput) searchInput.value = topQuery;
      state.page = 1;
      renderTable();
    });

    renderTable();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})(window);
