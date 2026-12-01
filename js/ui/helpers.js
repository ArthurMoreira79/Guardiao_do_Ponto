(function (global) {
  "use strict";

  var Guardiao = (global.Guardiao = global.Guardiao || {});

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDateTime(isoString) {
    if (!isoString) return "—";
    var date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function formatDate(isoString) {
    if (!isoString) return "—";
    var date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("pt-BR");
  }

  function daysSince(isoString) {
    if (!isoString) return 999;
    var diffMs = Date.now() - new Date(isoString).getTime();
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  }

  /**
   * Generates lightweight offline SVG thumbnails (data URI) for demo "antes e depois" photos.
   */
  function makeSamplePhoto(variant, label) {
    var palettes = {
      limpo: { bg: "#dff4ea", accent: "#1e8e5a", icon: "Bueiro desobstruído" },
      entulho: { bg: "#fdf0d5", accent: "#c87b12", icon: "Entulho na calçada" },
      entupido: { bg: "#fce2e2", accent: "#c93b3b", icon: "Canal / bueiro entupido" },
      alagado: { bg: "#d9eaf7", accent: "#1d5c96", icon: "Lâmina de água na rua" },
      atendido: { bg: "#e4f2f7", accent: "#114b5f", icon: "Equipe realizou limpeza" }
    };
    var theme = palettes[variant] || palettes.limpo;
    var safeText = escapeHtml(label || theme.icon).slice(0, 34);
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">' +
      '<rect width="320" height="200" fill="' + theme.bg + '"/>' +
      '<rect x="14" y="14" width="292" height="172" rx="12" fill="none" stroke="' + theme.accent + '" stroke-width="3" stroke-dasharray="6 4"/>' +
      '<circle cx="160" cy="82" r="30" fill="' + theme.accent + '" opacity="0.18"/>' +
      '<path d="M135 96 L154 74 L172 90 L185 78 L202 98 Z" fill="' + theme.accent + '"/>' +
      '<text x="160" y="138" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="14" font-weight="700" fill="' + theme.accent + '">' + safeText + '</text>' +
      '<text x="160" y="160" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="11" fill="#485968">Registro fotográfico (simulação)</text>' +
      "</svg>";
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  function showToast(message, variant) {
    var container = document.getElementById("toast-container");
    if (!container) return;
    var toast = document.createElement("div");
    toast.className = "toast" + (variant ? " toast--" + variant : "");
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(function () {
      toast.remove();
    }, 4200);
  }

  function statusMeta(status) {
    var map = {
      verde: { label: "Cuidado (Limpo)", badge: "badge--green", pin: "map-pin--green" },
      amarelo: { label: "Atenção", badge: "badge--yellow", pin: "map-pin--yellow" },
      vermelho: { label: "Crítico", badge: "badge--red", pin: "map-pin--red" }
    };
    return map[status] || map.amarelo;
  }

  function pointTypeLabel(type) {
    var labels = {
      bueiro: "Bueiro",
      canal: "Trecho de canal",
      esquina: "Esquina",
      terreno: "Terreno baldio"
    };
    return labels[type] || type;
  }

  Guardiao.helpers = {
    escapeHtml: escapeHtml,
    formatDateTime: formatDateTime,
    formatDate: formatDate,
    daysSince: daysSince,
    makeSamplePhoto: makeSamplePhoto,
    showToast: showToast,
    statusMeta: statusMeta,
    pointTypeLabel: pointTypeLabel
  };
})(window);
