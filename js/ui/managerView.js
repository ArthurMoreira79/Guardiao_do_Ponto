(function (global) {
  "use strict";

  var Guardiao = (global.Guardiao = global.Guardiao || {});
  var mgrFilters = { neighborhood: "all", status: "all", type: "all" };

  function render(container, state) {
    var h = Guardiao.helpers;
    var activeUser = Guardiao.domain.getActiveUser(state);
    var isAuthorized = activeUser.role === "gestor";

    var totalPoints = state.points.length;
    var withGuardian = state.points.filter(function (p) {
      return Boolean(p.guardianId);
    }).length;
    var checked7d = state.points.filter(function (p) {
      return h.daysSince(p.lastCheckedAt) <= 7;
    }).length;
    var avgHours = state.attendanceTimesHours.length
      ? Math.round(
          state.attendanceTimesHours.reduce(function (a, b) {
            return a + b;
          }, 0) / state.attendanceTimesHours.length
        )
      : 0;

    var openFloodAlerts = state.floodAlerts.filter(function (a) {
      return !a.acknowledged;
    });

    var sortedPoints = state.points
      .filter(function (pt) {
        if (mgrFilters.neighborhood !== "all" && pt.neighborhood !== mgrFilters.neighborhood) return false;
        if (mgrFilters.status !== "all" && pt.status !== mgrFilters.status) return false;
        if (mgrFilters.type !== "all" && pt.type !== mgrFilters.type) return false;
        return true;
      })
      .slice()
      .sort(function (a, b) {
        if (a.floodingNow !== b.floodingNow) return a.floodingNow ? -1 : 1;
        return b.recurrenceCount - a.recurrenceCount;
      });

    var neighborhoods = Array.from(
      new Set(
        state.points.map(function (p) {
          return p.neighborhood;
        })
      )
    );

    container.innerHTML =
      '<div class="view-header">' +
      '  <div>' +
      '    <h2 class="view-title">Painel do Gestor · Defesa Civil & Limpeza Urbana</h2>' +
      '    <p class="view-desc">Priorização preventiva baseada em dados de recorrência, checagens recentes e guardiões ativos (Cartão 07).</p>' +
      "  </div>" +
      '  <div class="row-wrap">' +
      '    <button type="button" class="btn btn-accent" id="mgr-rain-btn">Disparar Alerta de Chuva Forte</button>' +
      "  </div>" +
      "</div>" +
      (!isAuthorized
        ? '<div class="alert-banner">' +
          "  <span><strong>Acesso restrito a usuários autorizados (Cartão 07):</strong> você está visualizando como <em>" +
          h.escapeHtml(activeUser.name) +
          "</em>. Troque para <strong>Ana (Defesa Civil)</strong> para marcar pontos como atendidos e agendar coletas.</span>" +
          '  <button type="button" class="btn btn-sm btn-primary" id="mgr-switch-ana">Entrar como Ana (Defesa Civil)</button>' +
          "</div>"
        : "") +
      '<div class="grid-kpis">' +
      '  <div class="kpi-card"><div class="kpi-value">' + totalPoints + '</div><div class="kpi-label">Pontos mapeados</div></div>' +
      '  <div class="kpi-card kpi-card--green"><div class="kpi-value">' + withGuardian + "/" + totalPoints + '</div><div class="kpi-label">Pontos com guardião ativo</div></div>' +
      '  <div class="kpi-card kpi-card--accent"><div class="kpi-value">' + checked7d + "/" + totalPoints + '</div><div class="kpi-label">Checagens nos últimos 7 dias</div></div>' +
      '  <div class="kpi-card kpi-card--red"><div class="kpi-value">' + avgHours + 'h</div><div class="kpi-label">Tempo médio até atendimento</div></div>' +
      "</div>" +
      (openFloodAlerts.length > 0
        ? '<section class="card" style="margin-bottom:1.25rem; border-color: var(--status-red);">' +
          '  <div class="card-header" style="background: var(--status-red-bg);">' +
          '    <h3 class="card-title" style="color: var(--status-red);">Alertas "Alagou Aqui" Ativos (' + openFloodAlerts.length + ")</h3>" +
          "  </div>" +
          '  <div class="card-body stack-sm">' +
          openFloodAlerts
            .map(function (al) {
              return (
                '<div class="row-wrap" style="justify-content:space-between; border-bottom:1px solid var(--color-border); padding-bottom:0.5rem;">' +
                "  <div>" +
                '    <strong>' + h.escapeHtml(al.pointTitle) + "</strong> · " + h.escapeHtml(al.neighborhood) +
                '    <div class="text-xs text-muted">Reportado por ' + h.escapeHtml(al.reportedBy) + " em " + h.formatDateTime(al.createdAt) +
                " · Ruas abaixo avisadas: " + h.escapeHtml(al.downstreamStreets.join(", ")) + "</div>" +
                "  </div>" +
                (isAuthorized
                  ? '<button type="button" class="btn btn-sm btn-success" data-attend-id="' + al.pointId + '">Marcar como atendido</button>'
                  : "") +
                "</div>"
              );
            })
            .join("") +
          "  </div>" +
          "</section>"
        : "") +
      '<div class="filters-bar">' +
      '  <div class="field">' +
      '    <label for="mgr-filter-nb">Bairro</label>' +
      '    <select id="mgr-filter-nb" class="select">' +
      '      <option value="all">Todos</option>' +
      neighborhoods
        .map(function (nb) {
          return '<option value="' + h.escapeHtml(nb) + '"' + (mgrFilters.neighborhood === nb ? " selected" : "") + ">" + h.escapeHtml(nb) + "</option>";
        })
        .join("") +
      "    </select>" +
      "  </div>" +
      '  <div class="field">' +
      '    <label for="mgr-filter-status">Status</label>' +
      '    <select id="mgr-filter-status" class="select">' +
      '      <option value="all">Todos</option>' +
      '      <option value="vermelho"' + (mgrFilters.status === "vermelho" ? " selected" : "") + ">Crítico</option>" +
      '      <option value="amarelo"' + (mgrFilters.status === "amarelo" ? " selected" : "") + ">Atenção</option>" +
      '      <option value="verde"' + (mgrFilters.status === "verde" ? " selected" : "") + ">Cuidado</option>" +
      "    </select>" +
      "  </div>" +
      '  <div class="field">' +
      '    <label for="mgr-filter-type">Tipo</label>' +
      '    <select id="mgr-filter-type" class="select">' +
      '      <option value="all">Todos</option>' +
      '      <option value="bueiro"' + (mgrFilters.type === "bueiro" ? " selected" : "") + ">Bueiro</option>" +
      '      <option value="canal"' + (mgrFilters.type === "canal" ? " selected" : "") + ">Canal</option>" +
      '      <option value="esquina"' + (mgrFilters.type === "esquina" ? " selected" : "") + ">Esquina</option>" +
      '      <option value="terreno"' + (mgrFilters.type === "terreno" ? " selected" : "") + ">Terreno</option>" +
      "    </select>" +
      "  </div>" +
      "</div>" +
      '<section class="card" style="margin-bottom:1.25rem;">' +
      '  <div class="card-header">' +
      '    <h3 class="card-title">Pontos Ordenados por Recorrência de Alagamento</h3>' +
      '    <span class="text-xs text-muted">Priorização orientada por dados</span>' +
      "  </div>" +
      '  <div class="table-wrap">' +
      '    <table class="data-table">' +
      "      <thead><tr><th>Ponto / Bairro</th><th>Tipo</th><th>Status</th><th>Recorrência</th><th>Guardião</th><th>Última checagem</th><th>Ação</th></tr></thead>" +
      "      <tbody>" +
      sortedPoints
        .map(function (pt) {
          var meta = h.statusMeta(pt.status);
          var guardian = Guardiao.domain.getUserById(state, pt.guardianId);
          return (
            "<tr>" +
            "  <td><strong>" + h.escapeHtml(pt.title) + '</strong><div class="text-xs text-muted">' + h.escapeHtml(pt.neighborhood) + " · " + h.escapeHtml(pt.street) + "</div></td>" +
            "  <td>" + h.pointTypeLabel(pt.type) + "</td>" +
            '  <td><span class="badge ' + meta.badge + '">' + meta.label + "</span></td>" +
            "  <td><strong>" + pt.recurrenceCount + "x</strong></td>" +
            "  <td>" + (guardian ? h.escapeHtml(guardian.name) : '<span class="badge badge--yellow">Sem guardião</span>') + "</td>" +
            "  <td>" + h.daysSince(pt.lastCheckedAt) + " dia(s) atrás</td>" +
            "  <td>" +
            (isAuthorized
              ? '<button type="button" class="btn btn-sm btn-success" data-attend-id="' + pt.id + '">Marcar atendido</button>'
              : '<span class="text-xs text-muted">Somente Ana</span>') +
            "  </td>" +
            "</tr>"
          );
        })
        .join("") +
      "      </tbody>" +
      "    </table>" +
      "  </div>" +
      "</section>" +
      '<section class="card">' +
      '  <div class="card-header">' +
      '    <h3 class="card-title">Solicitações de Coleta de Lixo Volumoso (Cartão 09)</h3>' +
      '    <span class="text-xs text-muted">Integração com limpeza urbana</span>' +
      "  </div>" +
      '  <div class="card-body stack-md">' +
      (state.bulkPickups.length === 0
        ? '<p class="text-sm text-muted">Nenhuma solicitação no momento.</p>'
        : state.bulkPickups
            .map(function (pk) {
              return (
                '<div class="history-item">' +
                '  <img class="history-thumb" src="' + pk.photoUrl + '" alt="Foto do item para coleta"/>' +
                '  <div class="stack-sm">' +
                '    <div class="row-wrap" style="justify-content:space-between;">' +
                "      <strong>" + h.escapeHtml(pk.description) + "</strong>" +
                '      <span class="badge ' + (pk.status === "pendente" ? "badge--yellow" : "badge--green") + '">' + h.escapeHtml(pk.status.toUpperCase()) + "</span>" +
                "    </div>" +
                '    <div class="text-xs text-muted">' + h.escapeHtml(pk.neighborhood) + " · " + h.escapeHtml(pk.street) + " · Pedido por " + h.escapeHtml(pk.requesterName) + "</div>" +
                (pk.scheduledDate
                  ? '<div class="text-xs fw-semibold" style="color: var(--status-green);">Coleta prevista: ' + h.formatDate(pk.scheduledDate) + "</div>"
                  : isAuthorized
                  ? '<div class="row-wrap">' +
                    '  <input type="date" class="input" style="max-width:170px;" id="pk-date-' + pk.id + '" value="2026-12-03"/>' +
                    '  <button type="button" class="btn btn-sm btn-primary" data-schedule-pk="' + pk.id + '">Agendar e avisar morador</button>' +
                    "</div>"
                  : '<div class="text-xs text-muted">Aguardando agendamento da limpeza urbana.</div>') +
                "  </div>" +
                "</div>"
              );
            })
            .join("")) +
      "  </div>" +
      "</section>";

    bindEvents(container);
  }

  function bindEvents(container) {
    var h = Guardiao.helpers;

    var switchBtn = container.querySelector("#mgr-switch-ana");
    if (switchBtn) {
      switchBtn.addEventListener("click", function () {
        Guardiao.app.setPersona("u-ana");
      });
    }

    container.querySelector("#mgr-rain-btn").addEventListener("click", function () {
      var res = Guardiao.domain.triggerRainForecastAlert();
      h.showToast("Alerta de chuva enviado para " + res.needCheckin + " ponto(s) sem checagem recente!", "danger");
    });

    container.querySelector("#mgr-filter-nb").addEventListener("change", function (e) {
      mgrFilters.neighborhood = e.target.value;
      Guardiao.app.rerender();
    });
    container.querySelector("#mgr-filter-status").addEventListener("change", function (e) {
      mgrFilters.status = e.target.value;
      Guardiao.app.rerender();
    });
    container.querySelector("#mgr-filter-type").addEventListener("change", function (e) {
      mgrFilters.type = e.target.value;
      Guardiao.app.rerender();
    });

    container.querySelectorAll("[data-attend-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var ptId = btn.getAttribute("data-attend-id");
        var res = Guardiao.domain.markPointAttended(
          ptId,
          "Equipe de limpeza realizou desobstrução e retirada de resíduos."
        );
        h.showToast(
          res.guardianNotified
            ? "Ponto marcado como atendido! " + res.guardianNotified + " recebeu retorno no WhatsApp."
            : "Ponto marcado como atendido!",
          "success"
        );
      });
    });

    container.querySelectorAll("[data-schedule-pk]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var pkId = btn.getAttribute("data-schedule-pk");
        var dateInput = container.querySelector("#pk-date-" + pkId);
        var dateVal = dateInput ? dateInput.value : "2026-12-03";
        Guardiao.domain.scheduleBulkPickup(pkId, dateVal);
        h.showToast("Coleta agendada e morador notificado no WhatsApp!", "success");
      });
    });
  }

  Guardiao.managerView = {
    render: render
  };
})(window);
