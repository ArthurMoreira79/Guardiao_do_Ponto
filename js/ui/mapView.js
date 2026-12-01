(function (global) {
  "use strict";

  var Guardiao = (global.Guardiao = global.Guardiao || {});
  var filters = { neighborhood: "all", status: "all", type: "all", onlyOrphans: false };
  var selectedPointId = null;

  function render(container, state) {
    var h = Guardiao.helpers;
    var activeUser = Guardiao.domain.getActiveUser(state);
    var filtered = filterPoints(state.points);

    if (!selectedPointId && filtered.length > 0) {
      selectedPointId = filtered[0].id;
    }

    var orphanCount = state.points.filter(function (p) {
      return !p.guardianId;
    }).length;

    container.innerHTML =
      '<div class="view-header">' +
      '  <div>' +
      '    <h2 class="view-title">Pontos do bairro</h2>' +
      '    <p class="view-desc">Veja como estão os bueiros, canais, esquinas e terrenos que alagam, e adote um ponto perto de casa. ' +
      orphanCount +
      ' ponto(s) ainda sem guardião.</p>' +
      "  </div>" +
      '  <div class="row-wrap">' +
      '    <button class="btn btn-primary" id="btn-open-new-point">Marcar ponto crítico</button>' +
      "  </div>" +
      "</div>" +
      (state.rainForecastActive
        ? '<div class="alert-banner alert-banner--danger">' +
          "  <span><strong>Alerta de chuva forte:</strong> verifique pontos há mais de 7 dias sem checagem antes da chuva.</span>" +
          '  <button class="btn btn-sm btn-outline" id="btn-goto-chat-alert">Abrir alertas no WhatsApp</button>' +
          "</div>"
        : "") +
      renderFiltersBar(state) +
      '<div class="grid-map-layout">' +
      '  <section class="card">' +
      '    <div class="card-header">' +
      '      <h3 class="card-title">Mapa do piloto</h3>' +
      '      <span class="text-xs text-muted">' +
      filtered.length +
      " ponto(s) exibido(s)</span>" +
      "    </div>" +
      '    <div class="card-body">' +
      renderMapCanvas(filtered, state) +
      '      <div class="map-legend">' +
      '        <span><span class="badge badge--green"><span class="status-dot"></span>Verde: Cuidado</span></span>' +
      '        <span><span class="badge badge--yellow"><span class="status-dot"></span>Amarelo: Atenção</span></span>' +
      '        <span><span class="badge badge--red"><span class="status-dot"></span>Vermelho: Crítico</span></span>' +
      '        <span class="legend-orphan">Contorno tracejado: sem guardião</span>' +
      "      </div>" +
      "    </div>" +
      "  </section>" +
      '  <section class="card">' +
      '    <div class="card-header">' +
      '      <h3 class="card-title">Pontos mapeados</h3>' +
      '      <span class="text-xs text-muted">Perfil: ' +
      h.escapeHtml(activeUser.name) +
      "</span>" +
      "    </div>" +
      '    <div class="card-body">' +
      renderPointsList(filtered, state) +
      "    </div>" +
      "  </section>" +
      "</div>";

    bindEvents(container, state);
  }

  function filterPoints(points) {
    return points.filter(function (pt) {
      if (filters.neighborhood !== "all" && pt.neighborhood !== filters.neighborhood) return false;
      if (filters.status !== "all" && pt.status !== filters.status) return false;
      if (filters.type !== "all" && pt.type !== filters.type) return false;
      if (filters.onlyOrphans && pt.guardianId) return false;
      return true;
    });
  }

  function renderFiltersBar(state) {
    var h = Guardiao.helpers;
    var neighborhoods = Array.from(
      new Set(
        state.points.map(function (p) {
          return p.neighborhood;
        })
      )
    );

    return (
      '<div class="filters-bar" role="region" aria-label="Filtros do mapa">' +
      '  <div class="field">' +
      '    <label for="filter-neighborhood">Bairro</label>' +
      '    <select id="filter-neighborhood" class="select">' +
      '      <option value="all">Todos os bairros</option>' +
      neighborhoods
        .map(function (nb) {
          return (
            '<option value="' +
            h.escapeHtml(nb) +
            '"' +
            (filters.neighborhood === nb ? " selected" : "") +
            ">" +
            h.escapeHtml(nb) +
            "</option>"
          );
        })
        .join("") +
      "    </select>" +
      "  </div>" +
      '  <div class="field">' +
      '    <label for="filter-status">Status</label>' +
      '    <select id="filter-status" class="select">' +
      '      <option value="all">Todos</option>' +
      '      <option value="verde"' + (filters.status === "verde" ? " selected" : "") + ">Verde (Cuidado)</option>" +
      '      <option value="amarelo"' + (filters.status === "amarelo" ? " selected" : "") + ">Amarelo (Atenção)</option>" +
      '      <option value="vermelho"' + (filters.status === "vermelho" ? " selected" : "") + ">Vermelho (Crítico)</option>" +
      "    </select>" +
      "  </div>" +
      '  <div class="field">' +
      '    <label for="filter-type">Tipo</label>' +
      '    <select id="filter-type" class="select">' +
      '      <option value="all">Todos</option>' +
      '      <option value="bueiro"' + (filters.type === "bueiro" ? " selected" : "") + ">Bueiro</option>" +
      '      <option value="canal"' + (filters.type === "canal" ? " selected" : "") + ">Canal</option>" +
      '      <option value="esquina"' + (filters.type === "esquina" ? " selected" : "") + ">Esquina</option>" +
      '      <option value="terreno"' + (filters.type === "terreno" ? " selected" : "") + ">Terreno</option>" +
      "    </select>" +
      "  </div>" +
      '  <label class="check-field text-sm">' +
      '    <input type="checkbox" id="filter-orphans"' + (filters.onlyOrphans ? " checked" : "") + " />" +
      "    <span>Somente sem guardião</span>" +
      "  </label>" +
      "</div>"
    );
  }

  function renderMapCanvas(points) {
    var h = Guardiao.helpers;
    var pins = points
      .map(function (pt) {
        var meta = h.statusMeta(pt.status);
        var cls =
          "map-pin " +
          meta.pin +
          (!pt.guardianId ? " map-pin--orphan" : "") +
          (pt.floodingNow ? " map-pin--flooding" : "") +
          (selectedPointId === pt.id ? " is-selected" : "");
        return (
          '<button type="button" class="' +
          cls +
          '" style="left:' +
          pt.mapX +
          "%; top:" +
          pt.mapY +
          '%;" data-pin-id="' +
          pt.id +
          '" title="' +
          h.escapeHtml(pt.title) +
          '">' +
          '<span class="status-dot"></span>' +
          "<span>" +
          h.escapeHtml(h.pointTypeLabel(pt.type)) +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    return (
      '<div class="map-canvas" aria-label="Mapa esquemático dos bairros alagáveis">' +
      '<svg class="map-svg" viewBox="0 0 800 550" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect width="800" height="550" fill="#E3E9F2"/>' +
      '<g fill="#EDF1F7"><rect x="20" y="80" width="120" height="70" rx="6"/><rect x="20" y="170" width="120" height="90" rx="6"/><rect x="20" y="280" width="120" height="110" rx="6"/><rect x="20" y="430" width="120" height="100" rx="6"/><rect x="180" y="80" width="150" height="70" rx="6"/><rect x="180" y="170" width="150" height="90" rx="6"/><rect x="180" y="280" width="150" height="110" rx="6"/><rect x="180" y="430" width="150" height="100" rx="6"/><rect x="350" y="80" width="170" height="70" rx="6"/><rect x="350" y="170" width="170" height="90" rx="6"/><rect x="350" y="280" width="170" height="110" rx="6"/><rect x="350" y="430" width="170" height="100" rx="6"/><rect x="560" y="80" width="140" height="70" rx="6"/><rect x="560" y="170" width="140" height="90" rx="6"/><rect x="560" y="280" width="140" height="110" rx="6"/><rect x="560" y="430" width="140" height="100" rx="6"/><rect x="720" y="80" width="70" height="70" rx="6"/><rect x="720" y="170" width="70" height="90" rx="6"/><rect x="720" y="280" width="70" height="110" rx="6"/><rect x="720" y="430" width="70" height="100" rx="6"/></g>' +
      '<g stroke="#FFFFFF" stroke-linecap="round">' +
      '<line x1="0" y1="64" x2="800" y2="64" stroke-width="14"/>' +
      '<line x1="160" y1="0" x2="160" y2="550" stroke-width="12"/>' +
      '<line x1="540" y1="0" x2="540" y2="550" stroke-width="12"/>' +
      '<line x1="0" y1="410" x2="800" y2="410" stroke-width="12"/>' +
      '<line x1="340" y1="0" x2="340" y2="550" stroke-width="6"/>' +
      '<line x1="710" y1="0" x2="710" y2="550" stroke-width="6"/>' +
      '</g>' +
      '<path d="M-20 196 C 160 150, 300 170, 440 282 S 700 330, 820 318" fill="none" stroke="#2447A8" stroke-opacity="0.12" stroke-width="70" stroke-linecap="round"/>' +
      '<path d="M-20 196 C 160 150, 300 170, 440 282 S 700 330, 820 318" fill="none" stroke="#7F9BD8" stroke-width="30" stroke-linecap="round"/>' +
      '<path d="M-20 196 C 160 150, 300 170, 440 282 S 700 330, 820 318" fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="2" stroke-dasharray="14 10"/>' +
      '<g font-family="Archivo, Segoe UI, sans-serif" font-stretch="125%" font-weight="800" fill="#0E2A47" fill-opacity="0.55" font-size="24">' +
      '<text x="186" y="112">Coroadinho</text>' +
      '<text x="28" y="462">Vila Embratel</text>' +
      '<text x="580" y="462">Anil</text>' +
      '</g>' +
      '<text x="356" y="236" font-family="Atkinson Hyperlegible, Segoe UI, sans-serif" font-size="16" font-weight="700" fill="#1B3784" transform="rotate(24 356 236)">Canal principal</text>' +
      "  </svg>" +
      pins +
      "</div>"
    );
  }

  function renderPointsList(points, state) {
    var h = Guardiao.helpers;
    if (points.length === 0) {
      return '<p class="text-sm text-muted">Nenhum ponto corresponde aos filtros atuais.</p>';
    }
    return (
      '<div class="point-list">' +
      points
        .map(function (pt) {
          var meta = h.statusMeta(pt.status);
          var guardian = Guardiao.domain.getUserById(state, pt.guardianId);
          var days = h.daysSince(pt.lastCheckedAt);
          return (
            '<article class="point-item' +
            (selectedPointId === pt.id ? " is-selected" : "") +
            '" data-card-point-id="' +
            pt.id +
            '">' +
            '  <div class="point-item-top">' +
            "    <div>" +
            '      <div class="fw-bold">' +
            h.escapeHtml(pt.title) +
            "</div>" +
            '      <div class="text-xs text-muted">' +
            h.escapeHtml(pt.neighborhood) +
            " · " +
            h.escapeHtml(pt.street) +
            " · " +
            h.pointTypeLabel(pt.type) +
            "</div>" +
            "    </div>" +
            '    <span class="badge ' +
            meta.badge +
            '"><span class="status-dot"></span>' +
            meta.label +
            "</span>" +
            "  </div>" +
            '  <div class="row-wrap text-xs text-muted">' +
            (guardian
              ? "<span>Guardião: <strong>" + h.escapeHtml(guardian.name) + "</strong> (+" + pt.supporterIds.length + "/5 apoiadores)</span>"
              : '<span class="badge badge--yellow">Sem guardião</span>') +
            "    <span>· Checado há " + days + " dia(s)</span>" +
            "    <span>· Recorrência: " + pt.recurrenceCount + "x</span>" +
            (pt.floodingNow ? '<span class="badge badge--red">Alagando agora</span>' : "") +
            "  </div>" +
            '  <div class="point-actions">' +
            '    <button type="button" class="btn btn-sm btn-primary" data-detail-id="' + pt.id + '">Ver histórico</button>' +
            '    <button type="button" class="btn btn-sm btn-outline" data-adopt-id="' + pt.id + '">' +
            (guardian ? "Apoiar ponto" : "Adotar ponto") +
            "</button>" +
            '    <button type="button" class="btn btn-sm btn-danger" data-flood-id="' + pt.id + '">Alagou aqui</button>' +
            "  </div>" +
            "</article>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function openPointModal(pointId) {
    var state = Guardiao.store.getState();
    var pt = state.points.find(function (p) {
      return p.id === pointId;
    });
    if (!pt) return;

    var h = Guardiao.helpers;
    var meta = h.statusMeta(pt.status);
    var guardian = Guardiao.domain.getUserById(state, pt.guardianId);
    var activeUser = Guardiao.domain.getActiveUser(state);
    var supporters = pt.supporterIds
      .map(function (id) {
        var u = Guardiao.domain.getUserById(state, id);
        return u ? u.name : "";
      })
      .filter(Boolean);

    var transferOptions = state.users
      .filter(function (u) {
        return u.id !== pt.guardianId;
      })
      .map(function (u) {
        return '<option value="' + u.id + '">' + h.escapeHtml(u.name) + "</option>";
      })
      .join("");

    var modalRoot = document.getElementById("modal-root");
    modalRoot.innerHTML =
      '<div class="modal-backdrop" id="point-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-point-title">' +
      '  <div class="modal-panel">' +
      '    <div class="modal-header">' +
      "      <div>" +
      '        <h3 id="modal-point-title" class="card-title">' + h.escapeHtml(pt.title) + "</h3>" +
      '        <p class="text-xs text-muted">' + h.escapeHtml(pt.neighborhood) + " · " + h.escapeHtml(pt.street) + " · " + h.pointTypeLabel(pt.type) + "</p>" +
      "      </div>" +
      '      <button type="button" class="btn btn-sm btn-outline" id="btn-close-modal">Fechar</button>' +
      "    </div>" +
      '    <div class="modal-body">' +
      '      <div class="row-wrap">' +
      '        <span class="badge ' + meta.badge + '"><span class="status-dot"></span>' + meta.label + "</span>" +
      '        <span class="badge badge--info">Recorrência: ' + pt.recurrenceCount + " alagamento(s)</span>" +
      (pt.validatedByLeader
        ? '<span class="badge badge--green">Validado por liderança</span>'
        : '<span class="badge badge--yellow">Aguardando validação</span>') +
      "      </div>" +
      '      <div class="card">' +
      '        <div class="card-body stack-sm">' +
      '          <div class="text-sm"><strong>Guardião principal:</strong> ' +
      (guardian ? h.escapeHtml(guardian.name) : "Nenhum ainda (ponto aberto para adoção)") +
      "</div>" +
      '          <div class="text-sm"><strong>Apoiadores (' + supporters.length + "/5):</strong> " +
      (supporters.length ? h.escapeHtml(supporters.join(", ")) : "Nenhum apoiador ainda") +
      "</div>" +
      '          <div class="row-wrap">' +
      '            <button type="button" class="btn btn-sm btn-primary" id="modal-adopt-btn">' +
      (guardian ? "Entrar como apoiador" : "Adotar este ponto") +
      "</button>" +
      '            <button type="button" class="btn btn-sm btn-outline" id="modal-invite-btn">Copiar convite WhatsApp</button>' +
      (activeUser.role === "lider" && !pt.validatedByLeader
        ? '<button type="button" class="btn btn-sm btn-success" id="modal-validate-btn">Validar ponto (Líder)</button>'
        : "") +
      "          </div>" +
      (guardian && (guardian.id === activeUser.id || activeUser.role === "lider")
        ? '<div class="row-wrap transfer-row">' +
          '  <select id="modal-transfer-select" class="select">' + transferOptions + "</select>" +
          '  <button type="button" class="btn btn-sm btn-outline" id="modal-transfer-btn">Passar ponto para outra pessoa</button>' +
          "</div>"
        : "") +
      "        </div>" +
      "      </div>" +
      '      <form id="modal-checkin-form" class="card">' +
      '        <div class="card-header"><h4 class="card-title">Registrar checagem com foto</h4></div>' +
      '        <div class="card-body stack-sm">' +
      '          <div class="grid-2">' +
      '            <div class="field">' +
      '              <label for="checkin-condition">Estado atual</label>' +
      '              <select id="checkin-condition" class="select">' +
      '                <option value="limpo">Limpo (Verde)</option>' +
      '                <option value="entulho">Com entulho (Amarelo)</option>' +
      '                <option value="entupido">Entupido (Vermelho)</option>' +
      "              </select>" +
      "            </div>" +
      '            <div class="field">' +
      '              <label for="checkin-file">Foto (opcional — usa exemplo se vazio)</label>' +
      '              <input id="checkin-file" type="file" accept="image/*" class="input"/>' +
      "            </div>" +
      "          </div>" +
      '          <div class="field">' +
      '            <label for="checkin-note">Observação rápida</label>' +
      '            <input id="checkin-note" type="text" class="input" placeholder="Ex.: Grade desobstruída antes da chuva"/>' +
      "          </div>" +
      '          <div class="row-wrap">' +
      '            <button type="submit" class="btn btn-success btn-sm">Salvar checagem</button>' +
      '            <button type="button" class="btn btn-danger btn-sm" id="modal-flood-btn">Acionar "Alagou aqui"</button>' +
      "          </div>" +
      "        </div>" +
      "      </form>" +
      '      <div>' +
      '        <h4 class="card-title card-title--spaced">Histórico de antes e depois</h4>' +
      '        <div class="history-list">' +
      pt.history
        .map(function (item) {
          return (
            '<div class="history-item">' +
            '  <img class="history-thumb" src="' + item.photoUrl + '" alt="Foto do ponto"/>' +
            '  <div class="stack-sm">' +
            '    <div class="row-wrap">' +
            '      <span class="badge badge--neutral">' + h.escapeHtml(item.kind.charAt(0).toUpperCase() + item.kind.slice(1)) + "</span>" +
            '      <span class="text-xs text-muted">' + h.formatDateTime(item.createdAt) + " · " + h.escapeHtml(item.authorName) + "</span>" +
            "    </div>" +
            '    <p class="text-sm">' + h.escapeHtml(item.note) + "</p>" +
            "  </div>" +
            "</div>"
          );
        })
        .join("") +
      "        </div>" +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      "</div>";

    document.getElementById("btn-close-modal").addEventListener("click", closeModal);
    document.getElementById("point-modal-backdrop").addEventListener("click", function (e) {
      if (e.target.id === "point-modal-backdrop") closeModal();
    });

    document.getElementById("modal-adopt-btn").addEventListener("click", function () {
      var res = Guardiao.domain.adoptPoint(pt.id);
      h.showToast(res.message, res.ok ? "success" : "");
      openPointModal(pt.id);
    });

    document.getElementById("modal-invite-btn").addEventListener("click", function () {
      var link = "https://wa.me/?text=" + encodeURIComponent("Oi vizinho! Vamos cuidar juntos do ponto \"" + pt.title + "\" no Guardião do Ponto?");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).catch(function () {});
      }
      h.showToast("Link de convite do WhatsApp copiado para chamar vizinhos!", "success");
    });

    var validateBtn = document.getElementById("modal-validate-btn");
    if (validateBtn) {
      validateBtn.addEventListener("click", function () {
        Guardiao.domain.validatePointByLeader(pt.id);
        h.showToast("Ponto validado pela liderança comunitária!", "success");
        openPointModal(pt.id);
      });
    }

    var transferBtn = document.getElementById("modal-transfer-btn");
    if (transferBtn) {
      transferBtn.addEventListener("click", function () {
        var targetId = document.getElementById("modal-transfer-select").value;
        var res = Guardiao.domain.transferGuardian(pt.id, targetId);
        h.showToast(res.message, "success");
        openPointModal(pt.id);
      });
    }

    document.getElementById("modal-flood-btn").addEventListener("click", function () {
      var res = Guardiao.domain.reportFlood(pt.id, "Mapa Público");
      h.showToast(res.message, res.ok ? "danger" : "");
      openPointModal(pt.id);
    });

    document.getElementById("modal-checkin-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var condition = document.getElementById("checkin-condition").value;
      var note = document.getElementById("checkin-note").value;
      var fileInput = document.getElementById("checkin-file");

      function finish(photoDataUrl) {
        var res = Guardiao.domain.registerCheckin(pt.id, condition, note, photoDataUrl);
        h.showToast(
          res.badgeUnlocked
            ? "Checagem salva! Você ganhou o Selo de Guardião (4 checagens)!"
            : "Checagem registrada e status atualizado!",
          "success"
        );
        openPointModal(pt.id);
      }

      if (fileInput.files && fileInput.files[0]) {
        var reader = new FileReader();
        reader.onload = function () {
          finish(reader.result);
        };
        reader.readAsDataURL(fileInput.files[0]);
      } else {
        finish(null);
      }
    });
  }

  function openNewPointModal() {
    var h = Guardiao.helpers;
    var modalRoot = document.getElementById("modal-root");
    modalRoot.innerHTML =
      '<div class="modal-backdrop" id="new-point-backdrop" role="dialog" aria-modal="true" aria-labelledby="new-point-title">' +
      '  <div class="modal-panel">' +
      '    <div class="modal-header">' +
      '      <h3 id="new-point-title" class="card-title">Marcar ponto crítico</h3>' +
      '      <button type="button" class="btn btn-sm btn-outline" id="btn-close-modal">Fechar</button>' +
      "    </div>" +
      '    <form id="new-point-form" class="modal-body">' +
      '      <div class="grid-2">' +
      '        <div class="field">' +
      '          <label for="np-type">Tipo do ponto</label>' +
      '          <select id="np-type" class="select">' +
      '            <option value="bueiro">Bueiro</option>' +
      '            <option value="canal">Canal</option>' +
      '            <option value="esquina">Esquina</option>' +
      '            <option value="terreno">Terreno baldio</option>' +
      "          </select>" +
      "        </div>" +
      '        <div class="field">' +
      '          <label for="np-neighborhood">Bairro</label>' +
      '          <select id="np-neighborhood" class="select">' +
      '            <option value="Coroadinho">Coroadinho</option>' +
      '            <option value="Vila Embratel">Vila Embratel</option>' +
      '            <option value="Anil">Anil</option>' +
      '            <option value="São Cristóvão">São Cristóvão</option>' +
      "          </select>" +
      "        </div>" +
      "      </div>" +
      '      <div class="field">' +
      '        <label for="np-street">Rua ou referência</label>' +
      '        <input id="np-street" class="input" required placeholder="Ex.: Rua da Palmeira, esquina com travessa 2"/>' +
      "      </div>" +
      '      <div class="field">' +
      '        <label for="np-condition">Condição observada</label>' +
      '        <select id="np-condition" class="select">' +
      '          <option value="entupido">Entupido / Crítico (Vermelho)</option>' +
      '          <option value="entulho">Com entulho / Atenção (Amarelo)</option>' +
      '          <option value="limpo">Limpo / Preventivo (Verde)</option>' +
      "        </select>" +
      "      </div>" +
      '      <div class="field">' +
      '        <label for="np-file">Foto do ponto (opcional)</label>' +
      '        <input id="np-file" type="file" accept="image/*" class="input"/>' +
      "      </div>" +
      '      <label class="row-wrap text-sm">' +
      '        <input type="checkbox" id="np-adopt" checked/>' +
      "        <span>Quero adotar este ponto como guardião(ã)</span>" +
      "      </label>" +
      '      <div class="row-wrap">' +
      '        <button type="submit" class="btn btn-primary">Salvar ponto no mapa</button>' +
      '        <button type="button" class="btn btn-outline" id="np-test-dup">Simular ponto &lt;30m (duplicado)</button>' +
      "      </div>" +
      "    </form>" +
      "  </div>" +
      "</div>";

    document.getElementById("btn-close-modal").addEventListener("click", closeModal);
    document.getElementById("new-point-backdrop").addEventListener("click", function (e) {
      if (e.target.id === "new-point-backdrop") closeModal();
    });

    document.getElementById("np-test-dup").addEventListener("click", function () {
      var dup = Guardiao.domain.checkDuplicatePoint(-2.55615, -44.27422);
      if (dup) {
        h.showToast(
          "Duplicidade detectada: \"" + dup.point.title + "\" fica a " + dup.distanceMeters + "m (< 30m).",
          "danger"
        );
      }
    });

    document.getElementById("new-point-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var type = document.getElementById("np-type").value;
      var neighborhood = document.getElementById("np-neighborhood").value;
      var street = document.getElementById("np-street").value;
      var condition = document.getElementById("np-condition").value;
      var adoptNow = document.getElementById("np-adopt").checked;
      var fileInput = document.getElementById("np-file");

      function submitPoint(photoDataUrl) {
        var res = Guardiao.domain.createPoint({
          title: h.pointTypeLabel(type) + " — " + street,
          type: type,
          neighborhood: neighborhood,
          street: street,
          condition: condition,
          adoptNow: adoptNow,
          photoUrl: photoDataUrl
        });
        if (!res.ok && res.duplicate) {
          h.showToast("Ponto similar a " + res.duplicate.distanceMeters + "m encontrado!", "danger");
          return;
        }
        selectedPointId = res.point.id;
        closeModal();
        h.showToast("Novo ponto crítico adicionado ao mapa!", "success");
      }

      if (fileInput.files && fileInput.files[0]) {
        var reader = new FileReader();
        reader.onload = function () {
          submitPoint(reader.result);
        };
        reader.readAsDataURL(fileInput.files[0]);
      } else {
        submitPoint(null);
      }
    });
  }

  function closeModal() {
    var modalRoot = document.getElementById("modal-root");
    if (modalRoot) modalRoot.innerHTML = "";
  }

  function bindEvents(container) {
    var h = Guardiao.helpers;

    container.querySelector("#filter-neighborhood").addEventListener("change", function (e) {
      filters.neighborhood = e.target.value;
      Guardiao.app.rerender();
    });
    container.querySelector("#filter-status").addEventListener("change", function (e) {
      filters.status = e.target.value;
      Guardiao.app.rerender();
    });
    container.querySelector("#filter-type").addEventListener("change", function (e) {
      filters.type = e.target.value;
      Guardiao.app.rerender();
    });
    container.querySelector("#filter-orphans").addEventListener("change", function (e) {
      filters.onlyOrphans = e.target.checked;
      Guardiao.app.rerender();
    });

    var newBtn = container.querySelector("#btn-open-new-point");
    if (newBtn) newBtn.addEventListener("click", openNewPointModal);

    var alertChatBtn = container.querySelector("#btn-goto-chat-alert");
    if (alertChatBtn) {
      alertChatBtn.addEventListener("click", function () {
        Guardiao.app.switchTab("chat");
      });
    }

    container.querySelectorAll("[data-pin-id]").forEach(function (pin) {
      pin.addEventListener("click", function () {
        selectedPointId = pin.getAttribute("data-pin-id");
        openPointModal(selectedPointId);
      });
    });

    container.querySelectorAll("[data-detail-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectedPointId = btn.getAttribute("data-detail-id");
        openPointModal(selectedPointId);
      });
    });

    container.querySelectorAll("[data-adopt-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var res = Guardiao.domain.adoptPoint(btn.getAttribute("data-adopt-id"));
        h.showToast(res.message, res.ok ? "success" : "");
      });
    });

    container.querySelectorAll("[data-flood-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var res = Guardiao.domain.reportFlood(btn.getAttribute("data-flood-id"), "Mapa Público");
        h.showToast(res.message, res.ok ? "danger" : "");
      });
    });
  }

  Guardiao.mapView = {
    render: render
  };
})(window);
