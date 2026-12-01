/**
 * Controller cho trang OverView.html (Tổng Quan Kinh Doanh)
 * Chỉ đọc dữ liệu (GET) từ backend có sẵn; fallback sang dữ liệu minh họa khi chưa kết nối Store.
 */
(function (global) {
  "use strict";

  const MS = global.T1MerchantSuite;
  if (!MS) return;

  const FALLBACK_ORDERS = [
    { order_code: "#ORD-8921", time: "15:28 • 14 phút trước", customer: "Nguyễn Quốc Huy", location: "Q.1, TP. Hồ Chí Minh", product: "Tai nghe Sony WH-1000XM5", detail: "Số lượng: 01 • Màu Đen", total: 7490000, image: "../assets/images/products/Frame 610.png" },
    { order_code: "#ORD-8920", time: "14:55 • 47 phút trước", customer: "Trần Thị Minh Anh", location: "Cầu Giấy, Hà Nội", product: "Bàn phím NuPhy Air75 V2", detail: "Số lượng: 01 • Cowberry Switch", total: 2850000, image: "../assets/images/products/Frame 612.png" },
    { order_code: "#ORD-8919", time: "14:10 • 1 giờ trước", customer: "Lê Văn Dũng", location: "Sơn Trà, Đà Nẵng", product: "Chuột Logitech MX Master 3S", detail: "Số lượng: 02 • Đen & Xám", total: 4380000, image: "../assets/images/products/Frame 611.png" }
  ];

  const WEEKLY_SERIES = {
    revenue: {
      headline: "114.280.000 ₫",
      labels: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"],
      values: [11.2, 13.5, 16.4, 12.1, 20.8, 21.8, 18.4],
      unit: "M",
      peakIdx: 5
    },
    orders: {
      headline: "298 Đơn hàng",
      labels: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"],
      values: [31, 36, 44, 34, 52, 58, 43],
      unit: "",
      peakIdx: 5
    },
    views: {
      headline: "14.820 Lượt xem",
      labels: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"],
      values: [1.6, 1.9, 2.2, 1.8, 2.5, 2.8, 2.0],
      unit: "K",
      peakIdx: 5
    }
  };

  function renderWeeklyBarChart(mode) {
    const box = document.getElementById("weeklyBarChartBox");
    const headlineEl = document.getElementById("weeklyHeadlineValue");
    if (!box) return;

    const cfg = WEEKLY_SERIES[mode] || WEEKLY_SERIES.revenue;
    if (headlineEl) {
      headlineEl.innerHTML = MS.escapeHtml(cfg.headline) + ' <span style="font-size:12.5px;font-weight:500;color:#6b7280;">(Tổng 7 ngày gần nhất)</span>';
    }

    const maxVal = Math.max.apply(null, cfg.values) * 1.18;
    const width = 640;
    const height = 230;
    const padBottom = 34;
    const padTop = 26;
    const chartH = height - padBottom - padTop;
    const colW = 54;
    const gap = 32;
    const startX = 36;

    const gridLines = [0.25, 0.5, 0.75, 1].map(function (ratio) {
      const y = Math.round(padTop + chartH * (1 - ratio));
      return '<line x1="12" y1="' + y + '" x2="' + (width - 12) + '" y2="' + y + '" stroke="#f1f5f9" stroke-width="1"/>';
    }).join("");

    const bars = cfg.values.map(function (val, idx) {
      const barH = Math.max(12, Math.round((val / maxVal) * chartH));
      const x = startX + idx * (colW + gap);
      const y = padTop + chartH - barH;
      const isPeak = idx === cfg.peakIdx;
      const isLast = idx === cfg.values.length - 1;
      const fill = isPeak ? "#ba1e24" : (isLast ? "#cbd5e1" : "#e5e7eb");
      const textTop = (isPeak || isLast)
        ? '<text x="' + (x + colW / 2) + '" y="' + (y - 7) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="' + (isPeak ? "#ba1e24" : "#374151") + '">' + val + cfg.unit + "</text>"
        : "";
      return (
        "<g>" +
        textTop +
        '<rect x="' + x + '" y="' + y + '" width="' + colW + '" height="' + barH + '" rx="6" fill="' + fill + '"/>' +
        '<text x="' + (x + colW / 2) + '" y="' + (height - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (isPeak ? "700" : "500") + '" fill="' + (isPeak ? "#ba1e24" : "#6b7280") + '">' + cfg.labels[idx] + "</text>" +
        "</g>"
      );
    }).join("");

    box.innerHTML = '<svg viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="Biểu đồ xu hướng 7 ngày">' + gridLines + bars + "</svg>";
  }

  function renderUrgentOrders(orders, queryText) {
    const tbody = document.getElementById("overviewUrgentOrdersBody");
    const badgeEl = document.getElementById("urgentBadgeCount");
    const summaryEl = document.getElementById("urgentFooterSummary");
    if (!tbody) return;

    const q = (queryText || "").toLowerCase();
    const filtered = orders.filter(function (row) {
      if (!q) return true;
      return (
        String(row.order_code).toLowerCase().includes(q) ||
        String(row.customer).toLowerCase().includes(q) ||
        String(row.product).toLowerCase().includes(q)
      );
    });

    if (badgeEl) badgeEl.textContent = filtered.length + " chờ xuất";
    if (summaryEl) summaryEl.textContent = "Hiển thị " + Math.min(5, filtered.length) + " trên tổng " + filtered.length + " đơn cần xử lý";

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="4" class="ms-empty">Không tìm thấy đơn hàng khớp từ khóa.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.slice(0, 5).map(function (row) {
      return (
        '<tr class="is-clickable" onclick="window.location.href=\'./Ordermanage.html\'">' +
        '<td><strong style="color:var(--ms-red);">' + MS.escapeHtml(row.order_code) + '</strong><div class="cell-sub">' + MS.escapeHtml(row.time) + "</div></td>" +
        "<td><strong>" + MS.escapeHtml(row.customer) + '</strong><div class="cell-sub">' + MS.escapeHtml(row.location) + "</div></td>" +
        '<td><div class="cell-product"><img class="cell-thumb" src="' + MS.escapeHtml(MS.resolveProductImage(row.image)) + '" alt=""><div><div class="cell-title">' + MS.escapeHtml(row.product) + '</div><div class="cell-sub">' + MS.escapeHtml(row.detail) + "</div></div></div></td>" +
        '<td style="text-align:right;font-weight:700;">' + MS.escapeHtml(MS.formatVnd(row.total)) + "</td>" +
        "</tr>"
      );
    }).join("");
  }

  function renderTopProducts(products) {
    const container = document.getElementById("overviewTopProductsList");
    if (!container) return;

    const source = products.length
      ? products.slice(0, 4).map(function (p, idx) {
          const sold = Math.max(9, 128 - idx * 32);
          const stock = Number(p.stock) || 0;
          return {
            rank: "0" + (idx + 1),
            name: p.name,
            revenue: Number(p.price || 0) * sold,
            sold: sold,
            stock: stock
          };
        })
      : [
          { rank: "01", name: "Củ sạc Anker GaNPrime 65W", revenue: 38400000, sold: 128, stock: 42 },
          { rank: "02", name: "Tai nghe Sony WH-1000XM5", revenue: 67410000, sold: 9, stock: 2 },
          { rank: "03", name: "Cáp Thunderbolt 4 Pro 1m", revenue: 18200000, sold: 64, stock: 86 },
          { rank: "04", name: "Bàn phím NuPhy Air75 V2", revenue: 51300000, sold: 18, stock: 3 }
        ];

    container.innerHTML = source.map(function (item) {
      const isLow = item.stock < 5;
      const pct = isLow ? 88 : Math.min(90, Math.max(25, Math.round((item.sold / 135) * 100)));
      const barCls = isLow ? "kpi-progress__bar kpi-progress__bar--red" : "kpi-progress__bar";
      const stockText = isLow
        ? '<span style="color:#b91c1c;font-weight:700;">⚠ Còn ' + String(item.stock).padStart(2, "0") + "!</span>"
        : "Tồn: " + item.stock;
      return (
        '<div class="top-product-item">' +
        '<div class="top-product-item__row">' +
        '<span class="rank-num">' + item.rank + "</span>" +
        '<div style="flex:1;min-width:0;">' +
        '<div class="cell-title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + MS.escapeHtml(item.name) + "</div>" +
        '<div class="cell-sub">Doanh số: ' + MS.escapeHtml(MS.formatVnd(item.revenue)) + "</div>" +
        "</div>" +
        '<div style="text-align:right;font-size:12px;">' +
        '<strong style="display:block;color:' + (isLow ? "#111827" : "#15803d") + ';">' + item.sold + " đã bán</strong>" +
        stockText +
        "</div>" +
        "</div>" +
        '<div class="kpi-progress"><div class="' + barCls + '" style="width:' + pct + '%;"></div></div>' +
        "</div>"
      );
    }).join("");
  }

  async function init() {
    MS.renderSidebar("overview");
    renderWeeklyBarChart("revenue");

    const dataset = await MS.loadMerchantDataset();

    // Chuẩn hóa đơn hàng từ backend (nếu có) hoặc fallback
    const urgentOrders = dataset.hasLiveOrders
      ? dataset.orders
          .filter(function (o) { return ["PENDING", "CONFIRMED", "PROCESSING"].includes(String(o.status || "").toUpperCase()); })
          .map(function (o) {
            const firstItem = Array.isArray(o.items) && o.items[0] ? o.items[0] : {};
            return {
              order_code: o.order_code || ("#ORD-" + o.id),
              time: MS.formatShortDate(o.created_at),
              customer: "Khách hàng #" + (o.customer_id || "—"),
              location: o.shipping_address || "Giao hàng tiêu chuẩn",
              product: firstItem.product_name || "Đơn hàng nhiều sản phẩm",
              detail: "Số lượng: " + (firstItem.quantity || 1) + (firstItem.sku ? " • " + firstItem.sku : ""),
              total: Number(o.total_price || 0),
              image: "../assets/images/products/Frame 611.png"
            };
          })
      : FALLBACK_ORDERS;

    // Cập nhật các KPI từ dữ liệu thật backend nếu có
    if (dataset.products.length > 0) {
      const publishedCount = dataset.products.filter(function (p) { return p.status === "Published"; }).length;
      const totalVariants = dataset.products.reduce(function (sum, p) {
        return sum + (Array.isArray(p.variants) && p.variants.length ? p.variants.length : 1);
      }, 0);
      const lowStockProducts = dataset.products.filter(function (p) { return Number(p.stock || 0) < 10; });

      const opsActive = document.getElementById("opsActiveProductsCount");
      const opsSub = document.getElementById("opsTotalVariantsSub");
      const lowStockEl = document.getElementById("kpiOverviewLowStock");
      if (opsActive) opsActive.textContent = publishedCount + " Sản Phẩm Active";
      if (opsSub) opsSub.textContent = "Trên tổng " + totalVariants + " SKU đã duyệt từ Backend";
      if (lowStockEl) lowStockEl.textContent = String(lowStockProducts.length).padStart(2, "0");
    }

    if (dataset.hasLiveOrders) {
      const totalRev = dataset.orders.reduce(function (sum, o) {
        return String(o.status).toUpperCase() === "CANCELLED" ? sum : sum + Number(o.total_price || 0);
      }, 0);
      const revEl = document.getElementById("kpiOverviewRevenue");
      const ordEl = document.getElementById("kpiOverviewOrders");
      const pendingSubEl = document.getElementById("kpiOverviewPendingSub");
      if (revEl) revEl.textContent = MS.formatVnd(totalRev);
      if (ordEl) ordEl.textContent = String(dataset.orders.length);
      if (pendingSubEl) pendingSubEl.textContent = urgentOrders.length + " đơn cần xử lý";
    }

    const navOrderBadge = document.getElementById("navOrderBadge");
    if (navOrderBadge && dataset.hasLiveOrders) navOrderBadge.textContent = String(urgentOrders.length);

    renderUrgentOrders(urgentOrders, "");
    renderTopProducts(dataset.products);

    MS.wireHeaderControls(dataset, function (searchTerm) {
      renderUrgentOrders(urgentOrders, searchTerm);
    });

    // Tương tác chuyển chế độ biểu đồ (Doanh thu / Lượng đơn / Lượt xem)
    document.querySelectorAll("[data-chart-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-chart-mode]").forEach(function (b) { b.classList.remove("is-active"); });
        btn.classList.add("is-active");
        renderWeeklyBarChart(btn.getAttribute("data-chart-mode"));
      });
    });

    // Tương tác bộ lọc thời gian
    document.querySelectorAll("[data-range]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-range]").forEach(function (b) { b.classList.remove("is-active"); });
        btn.classList.add("is-active");
      });
    });

    const exportBtn = document.getElementById("btnExportOverviewCsv");
    if (exportBtn) {
      exportBtn.addEventListener("click", function () {
        MS.exportCsv(
          "t1shop-overview-orders.csv",
          ["MaDon", "ThoiGian", "KhachHang", "DiaChi", "SanPham", "TongTienVND"],
          urgentOrders.map(function (o) { return [o.order_code, o.time, o.customer, o.location, o.product, o.total]; })
        );
      });
    }

    const batchPrintBtn = document.getElementById("btnOverviewBatchPrint");
    if (batchPrintBtn) {
      batchPrintBtn.addEventListener("click", function () {
        window.print();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})(window);
