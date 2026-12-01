/**
 * Controller cho trang Financial.html (Báo Cáo Doanh Thu & Phân Tích Tài Chính)
 * Read-Only: tính toán số liệu từ GET /api/products, GET /api/categories và GET /api/vendor/orders nếu có.
 */
(function (global) {
  "use strict";

  const MS = global.T1MerchantSuite;
  if (!MS) return;

  const PERIOD_DATA = {
    "30d": {
      range: "30 ngày gần nhất",
      revenue: 486250000,
      profit: 142800000,
      aov: 890000,
      txCount: 546,
      cancelRate: "1.8%",
      weeks: [
        { label: "Tuần 1", rev: 96, prof: 28 },
        { label: "Tuần 2", rev: 118, prof: 34 },
        { label: "Tuần 3", rev: 148.5, prof: 44 },
        { label: "Tuần 4", rev: 123.7, prof: 36.8 }
      ]
    },
    month: {
      range: "Tháng hiện tại",
      revenue: 194500000,
      profit: 57200000,
      aov: 915000,
      txCount: 212,
      cancelRate: "1.4%",
      weeks: [
        { label: "Tuần 1", rev: 42, prof: 12 },
        { label: "Tuần 2", rev: 48, prof: 14.5 },
        { label: "Tuần 3", rev: 56, prof: 16.8 },
        { label: "Tuần 4", rev: 48.5, prof: 13.9 }
      ]
    },
    quarter: {
      range: "Quý hiện tại (Q3)",
      revenue: 1340800000,
      profit: 392850000,
      aov: 878000,
      txCount: 1527,
      cancelRate: "1.9%",
      weeks: [
        { label: "Tháng 7", rev: 410, prof: 118 },
        { label: "Tháng 8", rev: 444, prof: 132 },
        { label: "Tháng 9", rev: 486.8, prof: 142.8 },
        { label: "Dự phóng", rev: 510, prof: 150 }
      ]
    }
  };

  const CARRIERS = [
    {
      name: "GHN Express",
      desc: "Hợp đồng Doanh Nghiệp Gold • Giao toàn quốc",
      orders: "294 đơn",
      share: "53.8% thị phần shop",
      avgTime: "1.4 ngày",
      timeNote: "(Nội thành: 0.5n)",
      avgFee: "24.500₫",
      feeNote: "-15% trợ giá ship",
      slaPct: 98.6,
      slaLabel: "Đạt SLA",
      returnRate: "1.4%",
      returnNote: "(4 đơn)",
      rating: "★ Xuất sắc (9.8/10)",
      ratingPill: "ms-pill--green",
      tier: "EXCELLENT"
    },
    {
      name: "Viettel Post",
      desc: "Tuyến huyện / Xã lộ liên tỉnh",
      orders: "162 đơn",
      share: "29.7% thị phần shop",
      avgTime: "2.3 ngày",
      timeNote: "(Liên miền)",
      avgFee: "28.000₫",
      feeNote: "Cước cố định",
      slaPct: 96.2,
      slaLabel: "Ổn định",
      returnRate: "2.5%",
      returnNote: "(4 đơn)",
      rating: "★ Tốt (8.1/10)",
      ratingPill: "ms-pill--gray",
      tier: "GOOD"
    },
    {
      name: "GrabExpress Hỏa Tốc",
      desc: "Giao tức thì 2H • Nội thành TP.HCM & Hà Nội",
      orders: "90 đơn",
      share: "16.5% thị phần shop",
      avgTime: "45 phút",
      timeNote: "(Hỏa tốc)",
      avgFee: "39.000₫",
      feeNote: "Khách chịu cước",
      slaPct: 99.4,
      slaLabel: "Tuyệt đối",
      returnRate: "0.8%",
      returnNote: "(1 đơn)",
      rating: "★ Tối ưu VIP (9.9/10)",
      ratingPill: "ms-pill--red",
      tier: "EXCELLENT"
    }
  ];

  function renderComboChart(weeks) {
    const box = document.getElementById("finComboChartBox");
    if (!box) return;

    const width = 620;
    const height = 220;
    const padTop = 26;
    const padBottom = 34;
    const chartH = height - padTop - padBottom;
    const maxVal = Math.max.apply(null, weeks.map(function (w) { return w.rev; })) * 1.22;

    const colW = 46;
    const stepX = 135;
    const startX = 68;

    const grid = [0.25, 0.5, 0.75, 1].map(function (r) {
      const y = Math.round(padTop + chartH * (1 - r));
      return '<line x1="20" y1="' + y + '" x2="' + (width - 20) + '" y2="' + y + '" stroke="#f1f5f9" stroke-width="1"/>';
    }).join("");

    const revLinePts = [];
    const profLinePts = [];

    const bars = weeks.map(function (w, idx) {
      const cx = startX + idx * stepX;
      const revH = Math.max(18, Math.round((w.rev / maxVal) * chartH));
      const profH = Math.max(12, Math.round((w.prof / maxVal) * chartH));
      const revY = padTop + chartH - revH;
      const profY = padTop + chartH - profH;

      revLinePts.push(cx + "," + revY);
      profLinePts.push((cx + 24) + "," + profY);

      return (
        "<g>" +
        '<rect x="' + (cx - 24) + '" y="' + revY + '" width="' + (colW - 12) + '" height="' + revH + '" rx="5" fill="#ba1e24"/>' +
        '<rect x="' + (cx + 12) + '" y="' + profY + '" width="' + (colW - 22) + '" height="' + profH + '" rx="5" fill="#15803d"/>' +
        '<text x="' + (cx - 7) + '" y="' + (revY - 7) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#ba1e24">' + w.rev + 'M</text>' +
        '<text x="' + (cx + 4) + '" y="' + (height - 10) + '" text-anchor="middle" font-size="12" font-weight="600" fill="#4b5563">' + MS.escapeHtml(w.label) + "</text>" +
        "</g>"
      );
    }).join("");

    const revLine = '<polyline fill="none" stroke="#991b1b" stroke-width="2" points="' + revLinePts.join(" ") + '"/>';
    const profLine = '<polyline fill="none" stroke="#16a34a" stroke-width="2" stroke-dasharray="4 4" points="' + profLinePts.join(" ") + '"/>';

    box.innerHTML = '<svg viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="Biểu đồ doanh thu và lợi nhuận">' + grid + bars + revLine + profLine + "</svg>";
  }

  function renderCategoryDonut(products, categories) {
    const wrap = document.getElementById("finCategoryDonutWrap");
    const countBadge = document.getElementById("finCatGroupCount");
    const topLabel = document.getElementById("finTopCatLabel");
    if (!wrap) return;

    const palette = ["#ba1e24", "#15803d", "#111827", "#94a3b8", "#d97706"];
    let groups = [];

    if (products.length > 0 && categories.length > 0) {
      const catNames = {};
      categories.forEach(function (c) { catNames[c.id] = c.name; });

      const byCat = {};
      products.forEach(function (p) {
        const key = p.category_id;
        const val = Number(p.price || 0) * Math.max(1, Number(p.stock || 1));
        byCat[key] = (byCat[key] || 0) + val;
      });

      const entries = Object.keys(byCat).map(function (k) {
        return { name: catNames[k] || ("Nhóm #" + k), value: byCat[k] };
      }).sort(function (a, b) { return b.value - a.value; }).slice(0, 4);

      const sumVal = entries.reduce(function (s, e) { return s + e.value; }, 0) || 1;
      groups = entries.map(function (e, i) {
        return {
          name: e.name,
          valueLabel: (e.value / 1000000).toFixed(1) + "M",
          pct: Math.round((e.value / sumVal) * 100),
          color: palette[i % palette.length]
        };
      });
    } else {
      groups = [
        { name: "Gaming & Gear", valueLabel: "204,2M", pct: 42, color: "#ba1e24" },
        { name: "Phụ kiện âm thanh", valueLabel: "136,1M", pct: 28, color: "#15803d" },
        { name: "Smartwatch & Wearables", valueLabel: "97,2M", pct: 20, color: "#111827" },
        { name: "Linh kiện & Khác", valueLabel: "48,6M", pct: 10, color: "#94a3b8" }
      ];
    }

    if (countBadge) countBadge.textContent = groups.length + " Nhóm";
    if (topLabel && groups[0]) topLabel.textContent = groups[0].name + " (" + groups[0].pct + "%)";

    const circumference = 2 * Math.PI * 50; // ~314
    let offset = 0;
    const rings = groups.map(function (g) {
      const segLen = Math.max(8, (g.pct / 100) * circumference);
      const circle =
        '<circle cx="66" cy="66" r="50" fill="none" stroke="' + g.color + '" stroke-width="18" ' +
        'stroke-dasharray="' + segLen.toFixed(1) + " " + circumference.toFixed(1) + '" ' +
        'stroke-dashoffset="' + (-offset).toFixed(1) + '" transform="rotate(-90 66 66)"/>';
      offset += segLen;
      return circle;
    }).join("");

    const legend = groups.map(function (g) {
      return (
        '<div class="donut-legend__row">' +
        '<span class="donut-legend__label"><span class="legend-dot" style="background:' + g.color + ';"></span>' + MS.escapeHtml(g.name) + "</span>" +
        "<span>" + MS.escapeHtml(g.valueLabel) + " <strong>" + g.pct + "%</strong></span>" +
        "</div>"
      );
    }).join("");

    wrap.innerHTML =
      '<svg width="132" height="132" viewBox="0 0 132 132" aria-label="Cơ cấu danh mục">' +
      '<circle cx="66" cy="66" r="50" fill="none" stroke="#e5e7eb" stroke-width="18"/>' +
      rings +
      '<text x="66" y="64" text-anchor="middle" font-size="16" font-weight="800" fill="#111827">100%</text>' +
      '<text x="66" y="80" text-anchor="middle" font-size="10.5" fill="#6b7280">Cơ cấu</text>' +
      "</svg>" +
      '<div class="donut-legend">' + legend + "</div>";
  }

  function renderCarriersTable(searchTerm, slaTier) {
    const tbody = document.getElementById("carriersTableBody");
    if (!tbody) return;

    const q = (searchTerm || "").toLowerCase();
    const filtered = CARRIERS.filter(function (c) {
      if (slaTier !== "ALL" && c.tier !== slaTier) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.desc.toLowerCase().includes(q)) return false;
      return true;
    });

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="ms-empty">Không tìm thấy đối tác vận chuyển phù hợp.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(function (c) {
      return (
        "<tr>" +
        "<td><strong>" + MS.escapeHtml(c.name) + '</strong><div class="cell-sub">' + MS.escapeHtml(c.desc) + "</div></td>" +
        "<td><strong>" + MS.escapeHtml(c.orders) + '</strong><div class="cell-sub">' + MS.escapeHtml(c.share) + "</div></td>" +
        "<td><strong>" + MS.escapeHtml(c.avgTime) + '</strong><div class="cell-sub">' + MS.escapeHtml(c.timeNote) + "</div></td>" +
        "<td><strong>" + MS.escapeHtml(c.avgFee) + '</strong><div class="cell-sub" style="color:#15803d;">' + MS.escapeHtml(c.feeNote) + "</div></td>" +
        '<td style="min-width:160px;"><div style="display:flex;justify-content:space-between;margin-bottom:4px;"><strong>' + c.slaPct + '%</strong><span style="color:#15803d;font-size:11.5px;font-weight:700;">' + MS.escapeHtml(c.slaLabel) + '</span></div><div class="kpi-progress"><div class="kpi-progress__bar" style="width:' + c.slaPct + '%;"></div></div></td>' +
        '<td><span class="ms-pill ms-pill--green">' + MS.escapeHtml(c.returnRate) + '</span> <span class="cell-sub">' + MS.escapeHtml(c.returnNote) + "</span></td>" +
        '<td><span class="ms-pill ' + c.ratingPill + '">' + MS.escapeHtml(c.rating) + "</span></td>" +
        "</tr>"
      );
    }).join("");
  }

  async function init() {
    MS.renderSidebar("financial");
    const dataset = await MS.loadMerchantDataset();

    let currentPeriod = "30d";

    function applyPeriod(periodKey) {
      currentPeriod = periodKey;
      const cfg = Object.assign({}, PERIOD_DATA[periodKey] || PERIOD_DATA["30d"]);

      // Nếu có đơn hàng thực từ backend, cập nhật tổng doanh thu & AOV thực tế
      if (dataset.hasLiveOrders && periodKey === "30d") {
        const validOrders = dataset.orders.filter(function (o) { return String(o.status).toUpperCase() !== "CANCELLED"; });
        const cancelledCount = dataset.orders.length - validOrders.length;
        const realRev = validOrders.reduce(function (s, o) { return s + Number(o.total_price || 0); }, 0);
        if (realRev > 0) {
          cfg.revenue = realRev;
          cfg.profit = Math.round(realRev * 0.293);
          cfg.txCount = dataset.orders.length;
          cfg.aov = validOrders.length ? Math.round(realRev / validOrders.length) : 0;
          cfg.cancelRate = dataset.orders.length ? ((cancelledCount / dataset.orders.length) * 100).toFixed(1) + "%" : "0.0%";
        }
      }

      document.getElementById("kpiFinRevenue").textContent = MS.formatVnd(cfg.revenue);
      document.getElementById("kpiFinProfit").textContent = MS.formatVnd(cfg.profit);
      document.getElementById("kpiFinAov").textContent = MS.formatVnd(cfg.aov);
      document.getElementById("kpiFinOrdersCount").textContent = "Tổng " + cfg.txCount + " giao dịch";
      document.getElementById("kpiFinCancelRate").textContent = cfg.cancelRate;
      document.getElementById("finDateRangeBadge").textContent = cfg.range;

      const cogs = Math.round(cfg.revenue - cfg.profit);
      const net = Math.max(0, cfg.profit - 28600000);
      document.getElementById("finCogsVal").textContent = MS.formatVnd(cogs);
      document.getElementById("finNetProfitVal").textContent = MS.formatVnd(net);

      renderComboChart(cfg.weeks);
    }

    applyPeriod("30d");
    renderCategoryDonut(dataset.products, dataset.categories);
    renderCarriersTable("", "ALL");

    document.querySelectorAll("[data-fin-period]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-fin-period]").forEach(function (b) { b.classList.remove("is-active"); });
        btn.classList.add("is-active");
        applyPeriod(btn.getAttribute("data-fin-period"));
      });
    });

    const carrierSearch = document.getElementById("carrierSearchInput");
    const carrierSla = document.getElementById("carrierSlaFilter");
    const refreshCarriers = function () {
      renderCarriersTable(carrierSearch?.value.trim() || "", carrierSla?.value || "ALL");
    };
    carrierSearch?.addEventListener("input", refreshCarriers);
    carrierSla?.addEventListener("change", refreshCarriers);

    document.getElementById("btnDownloadFinCsv")?.addEventListener("click", function () {
      const cfg = PERIOD_DATA[currentPeriod] || PERIOD_DATA["30d"];
      MS.exportCsv(
        "t1shop-financial-report.csv",
        ["KyBaoCao", "ChuKy", "DoanhThuTrieuVND", "LoiNhuanTrieuVND"],
        cfg.weeks.map(function (w) { return [cfg.range, w.label, w.rev, w.prof]; })
      );
    });

    MS.wireHeaderControls(dataset, function (topQuery) {
      if (carrierSearch) carrierSearch.value = topQuery;
      refreshCarriers();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})(window);
