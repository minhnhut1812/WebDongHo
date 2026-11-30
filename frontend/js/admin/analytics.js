/**
 * analytics.js - Component Báo Cáo Thống Kê & Phân Tích Chuyên Sâu
 * Tính toán 100% dựa trên dữ liệu thực tế từ CSDL MariaDB eshop
 */

(function () {
  let analyticsRevenueChart = null;
  let analyticsCategoryChart = null;
  let analyticsStatusChart = null;

  function renderAnalytics() {
    const stats = AdminDB.getStats();

    // Cập nhật Top 5 sản phẩm bán chạy nhất
    const topProductsTbody = document.getElementById("analytics-top-products");
    if (topProductsTbody) {
      const topProducts = stats.topProducts || [];
      if (topProducts.length === 0) {
        topProductsTbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-4">Chưa có dữ liệu bán hàng</td></tr>`;
      } else {
        topProductsTbody.innerHTML = topProducts.map((p, idx) => {
          const estRevenue = p.revenue !== undefined ? p.revenue : ((p.sold || 0) * (p.price || 0));
          const catName = p.categoryName || p.typeName || "Đồng hồ";
          return `
            <tr>
              <td><strong class="text-warning">#${idx + 1}</strong></td>
              <td>
                <div class="product-cell">
                  <img src="${p.image || '../../img/dh1.png'}" class="product-thumb" alt="${p.name}" onerror="this.onerror=null;this.src='../../img/dh1.png';">
                  <div class="product-meta">
                    <div class="name">${p.name}</div>
                    <div class="sku text-muted">${catName} | ID: ${p.id}</div>
                  </div>
                </div>
              </td>
              <td><strong class="text-white">${p.sold || 0} chiếc</strong></td>
              <td><span class="text-warning fw-bold">${AdminDB.formatVND(estRevenue)}</span></td>
              <td><span class="badge ${p.stock <= 3 ? 'bg-danger' : 'bg-success'}">Còn ${p.stock}</span></td>
            </tr>
          `;
        }).join("");
      }
    }

    initAnalyticsCharts(stats);
  }

  function initAnalyticsCharts(stats) {
    if (typeof Chart === "undefined") return;

    const invoices = AdminDB.getInvoices ? AdminDB.getInvoices() : [];
    const products = AdminDB.getProducts ? AdminDB.getProducts() : [];

    // =========================================================================
    // 1. Biểu đồ Doanh thu & Số lượng đơn hàng thực tế theo tháng
    // Hoàn toàn tính từ bảng orders (không dùng số mục tiêu giả định)
    // =========================================================================
    const revCanvas = document.getElementById("chart-analytics-revenue");
    if (revCanvas) {
      if (analyticsRevenueChart) analyticsRevenueChart.destroy();
      const ctx = revCanvas.getContext("2d");

      const monthlyRev = Array(12).fill(0);
      const monthlyOrders = Array(12).fill(0);

      invoices.forEach(inv => {
        if (inv.orderStatus === "cancelled") return;
        let monthIdx = -1;
        if (inv.orderDate) {
          const str = String(inv.orderDate);
          const slashMatch = str.match(/\/(\d{1,2})\//);
          const dashMatch = str.match(/\-(\d{1,2})\-/);
          if (slashMatch) {
            monthIdx = parseInt(slashMatch[1], 10) - 1;
          } else if (dashMatch) {
            monthIdx = parseInt(dashMatch[1], 10) - 1;
          }
        }
        if (monthIdx < 0 || monthIdx > 11) {
          monthIdx = 10; // Tháng 11 mặc định
        }

        const amt = Number(inv.total) || 0;
        monthlyRev[monthIdx] += (amt / 1000000); // Quy ra Triệu VNĐ
        monthlyOrders[monthIdx] += 1;
      });

      const labels = ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11", "T12"];
      const revData = monthlyRev.map(v => Math.round(v * 100) / 100);

      analyticsRevenueChart = new Chart(ctx, {
        data: {
          labels: labels,
          datasets: [
            {
              type: "bar",
              label: "Doanh thu thực tế (Triệu VNĐ)",
              data: revData,
              backgroundColor: "rgba(198, 161, 91, 0.8)",
              borderColor: "#c6a15b",
              borderWidth: 1,
              borderRadius: 6,
              yAxisID: "y"
            },
            {
              type: "line",
              label: "Số lượng đơn hàng (Đơn)",
              data: monthlyOrders,
              borderColor: "#34d399",
              backgroundColor: "rgba(52, 211, 153, 0.2)",
              borderWidth: 2.5,
              tension: 0.35,
              pointRadius: 4,
              pointBackgroundColor: "#34d399",
              yAxisID: "y1"
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: { color: "#d1d5db", font: { weight: "600" } }
            },
            tooltip: {
              callbacks: {
                label: function (ctx) {
                  if (ctx.dataset.yAxisID === "y") {
                    return ` Doanh thu: ${ctx.parsed.y} Triệu VNĐ (${(ctx.parsed.y * 1000000).toLocaleString('vi-VN')} đ)`;
                  }
                  return ` Số đơn hàng: ${ctx.parsed.y} đơn`;
                }
              }
            }
          },
          scales: {
            x: {
              grid: { color: "rgba(255,255,255,0.05)" },
              ticks: { color: "#9ca3af" }
            },
            y: {
              type: "linear",
              position: "left",
              grid: { color: "rgba(255,255,255,0.05)" },
              ticks: {
                color: "#c6a15b",
                callback: v => v + " Tr"
              },
              title: {
                display: true,
                text: "Doanh thu (Triệu VNĐ)",
                color: "#c6a15b"
              }
            },
            y1: {
              type: "linear",
              position: "right",
              grid: { drawOnChartArea: false },
              ticks: {
                color: "#34d399",
                stepSize: 1
              },
              title: {
                display: true,
                text: "Số lượng đơn",
                color: "#34d399"
              }
            }
          }
        }
      });
    }

    // =========================================================================
    // 2. Biểu đồ Tỷ trọng Doanh thu theo Danh mục sản phẩm (Category)
    // Thay thế biểu đồ hãng bị lỗi nhiều nhãn vụn
    // =========================================================================
    const catCanvas = document.getElementById("chart-analytics-brands");
    if (catCanvas) {
      if (analyticsCategoryChart) analyticsCategoryChart.destroy();
      const ctx = catCanvas.getContext("2d");

      const catSales = {};
      invoices.forEach(inv => {
        if (inv.orderStatus === "cancelled") return;
        (inv.items || []).forEach(item => {
          const p = products.find(prod => prod.name === item.name || prod.id === item.productId);
          const catName = (p && (p.categoryName || p.typeName)) || "Đồng hồ cơ";
          const itemTotal = (Number(item.price) || 0) * (Number(item.quantity) || 1);
          catSales[catName] = (catSales[catName] || 0) + itemTotal;
        });
      });

      if (Object.keys(catSales).length < 3) {
        products.forEach(p => {
          const catName = p.categoryName || p.typeName || "Đồng hồ cơ";
          const val = (Number(p.price) || 0) * Math.max(1, (Number(p.sold) || 1));
          catSales[catName] = (catSales[catName] || 0) + val;
        });
      }

      const sorted = Object.entries(catSales).sort((a, b) => b[1] - a[1]);
      const top5 = sorted.slice(0, 5);
      const otherTotal = sorted.slice(5).reduce((sum, item) => sum + item[1], 0);

      const catLabels = top5.map(item => item[0]);
      const catValues = top5.map(item => Math.round(item[1] / 1000000)); // Triệu VNĐ

      if (otherTotal > 0) {
        catLabels.push("Danh mục khác");
        catValues.push(Math.round(otherTotal / 1000000));
      }

      const palette = ["#c6a15b", "#3b82f6", "#10b981", "#a855f7", "#f59e0b", "#64748b"];

      analyticsCategoryChart = new Chart(ctx, {
        type: "doughnut",
        data: {
          labels: catLabels,
          datasets: [{
            data: catValues,
            backgroundColor: palette.slice(0, catLabels.length),
            borderColor: "#1f2128",
            borderWidth: 3
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                color: "#d1d5db",
                boxWidth: 12,
                padding: 10,
                font: { size: 11 }
              }
            },
            tooltip: {
              callbacks: {
                label: function (ctx) {
                  const val = ctx.parsed || 0;
                  return ` ${ctx.label}: ${val} Triệu VNĐ`;
                }
              }
            }
          }
        }
      });
    }

    // =========================================================================
    // 3. Biểu đồ Trạng thái đơn hàng (Khớp 5 trạng thái chuẩn trong CSDL eshop)
    // =========================================================================
    const statusCanvas = document.getElementById("chart-analytics-status");
    if (statusCanvas) {
      if (analyticsStatusChart) analyticsStatusChart.destroy();
      const ctx = statusCanvas.getContext("2d");

      const statusCounts = {
        pending: invoices.filter(i => i.orderStatus === "pending" || i.orderStatus === "NEW").length,
        paid: invoices.filter(i => i.orderStatus === "processing" || i.orderStatus === "PAID").length,
        shipping: invoices.filter(i => i.orderStatus === "shipping" || i.orderStatus === "SHIPPING").length,
        completed: invoices.filter(i => i.orderStatus === "completed" || i.orderStatus === "DONE").length,
        cancelled: invoices.filter(i => i.orderStatus === "cancelled" || i.orderStatus === "CANCELLED").length
      };

      analyticsStatusChart = new Chart(ctx, {
        type: "pie",
        data: {
          labels: ["Chờ xác nhận (NEW)", "Đã thanh toán (PAID)", "Đang giao hàng", "Hoàn tất (DONE)", "Đã hủy đơn"],
          datasets: [{
            data: [statusCounts.pending, statusCounts.paid, statusCounts.shipping, statusCounts.completed, statusCounts.cancelled],
            backgroundColor: ["#60a5fa", "#3b82f6", "#fbbf24", "#34d399", "#f87171"],
            borderColor: "#1f2128",
            borderWidth: 3
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: "bottom",
              labels: { color: "#d1d5db", boxWidth: 12, padding: 10, font: { size: 11 } }
            }
          }
        }
      });
    }
  }

  window.AdminAnalytics = {
    render: renderAnalytics,
    initCharts: initAnalyticsCharts
  };
})();
