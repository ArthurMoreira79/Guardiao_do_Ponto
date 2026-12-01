(function (global) {
  "use strict";

  var Guardiao = (global.Guardiao = global.Guardiao || {});

  function render(container, state) {
    var h = Guardiao.helpers;
    var activeUser = Guardiao.domain.getActiveUser(state);
    var ranking = Guardiao.domain.computeStreetRanking(state);

    var pointOptions = state.points
      .map(function (pt) {
        return '<option value="' + pt.id + '">' + h.escapeHtml(pt.title) + " (" + h.escapeHtml(pt.neighborhood) + ")</option>";
      })
      .join("");

    var pickupOptions = state.bulkPickups
      .filter(function (pk) {
        return pk.status !== "concluido";
      })
      .map(function (pk) {
        return '<option value="' + pk.id + '">' + h.escapeHtml(pk.description.slice(0, 40)) + "</option>";
      })
      .join("");

    container.innerHTML =
      '<div class="view-header">' +
      '  <div>' +
      '    <h2 class="view-title">Mutirões e ranking</h2>' +
      '    <p class="view-desc">Seu Carlos marca o mutirão e vê quem confirmou. As ruas que mais cuidam dos seus pontos sobem no ranking "Bairro mais preparado".</p>' +
      "  </div>" +
      "</div>" +
      '<div class="grid-2">' +
      '  <section class="card">' +
      '    <div class="card-header">' +
      '      <h3 class="card-title">Agenda de mutirões</h3>' +
      '      <span class="badge badge--info">' + state.mutiroes.length + " mutirão(ões)</span>" +
      "    </div>" +
      '    <div class="card-body stack-md">' +
      state.mutiroes
        .map(function (mt) {
          var confirmed = mt.confirmedUserIds.indexOf(activeUser.id) !== -1;
          var volunteerNames = mt.confirmedUserIds
            .map(function (uid) {
              var u = Guardiao.domain.getUserById(state, uid);
              return u ? u.name : "";
            })
            .filter(Boolean);

          return (
            '<article class="point-item">' +
            '  <div class="point-item-top">' +
            "    <div>" +
            '      <div class="fw-bold">' + h.escapeHtml(mt.title) + "</div>" +
            '      <div class="text-xs text-muted">' + h.formatDate(mt.date) + " às " + h.escapeHtml(mt.time) + " · " + h.escapeHtml(mt.location) + "</div>" +
            "    </div>" +
            '    <span class="badge ' + (mt.status === "concluido" ? "badge--green" : "badge--yellow") + '">' + (mt.status === "concluido" ? "Concluído" : "Agendado") + "</span>" +
            "  </div>" +
            '  <div class="text-xs text-muted">Organizador: <strong>' + h.escapeHtml(mt.organizerName) + "</strong> · Confirmados (" + volunteerNames.length + "): " + h.escapeHtml(volunteerNames.join(", ")) + "</div>" +
            (mt.afterPhotoUrl
              ? '<img class="history-thumb history-thumb--wide" src="' + mt.afterPhotoUrl + '" alt="Foto depois do mutirão"/>'
              : "") +
            (mt.status !== "concluido"
              ? '<div class="point-actions">' +
                '  <button type="button" class="btn btn-sm ' + (confirmed ? "btn-outline" : "btn-primary") + '" data-toggle-mutirao="' + mt.id + '">' +
                (confirmed ? "Cancelar minha presença" : "Confirmar presença") +
                "</button>" +
                '  <button type="button" class="btn btn-sm btn-success" data-complete-mutirao="' + mt.id + '">Concluir com foto de "depois"</button>' +
                "</div>"
              : "") +
            "</article>"
          );
        })
        .join("") +
      '      <form id="form-new-mutirao" class="card card--muted">' +
      '        <div class="card-header"><h4 class="card-title">Organizar novo mutirão</h4></div>' +
      '        <div class="card-body stack-sm">' +
      '          <div class="field"><label for="mt-title">Nome do mutirão</label><input id="mt-title" class="input" required placeholder="Ex.: Mutirão da Rua São José"/></div>' +
      '          <div class="grid-2">' +
      '            <div class="field"><label for="mt-date">Data</label><input id="mt-date" type="date" class="input" required value="2026-12-12"/></div>' +
      '            <div class="field"><label for="mt-neighborhood">Bairro</label><select id="mt-neighborhood" class="select"><option>Coroadinho</option><option>Vila Embratel</option><option>Anil</option><option>São Cristóvão</option></select></div>' +
      "          </div>" +
      '          <div class="field"><label for="mt-location">Ponto de encontro</label><input id="mt-location" class="input" required placeholder="Ex.: Em frente à Associação de Moradores"/></div>' +
      '          <div class="grid-2">' +
      '            <div class="field"><label for="mt-point">Ponto vinculado</label><select id="mt-point" class="select">' + pointOptions + "</select></div>" +
      '            <div class="field"><label for="mt-pickup">Puxar coleta (Cartão 09)</label><select id="mt-pickup" class="select"><option value="">Nenhuma</option>' + pickupOptions + "</select></div>" +
      "          </div>" +
      '          <button type="submit" class="btn btn-primary btn-sm">Criar mutirão e convidar guardiões</button>' +
      "        </div>" +
      "      </form>" +
      "    </div>" +
      "  </section>" +
      '  <div class="stack-md">' +
      '    <section class="card">' +
      '      <div class="card-header">' +
      '        <h3 class="card-title">Ranking "Bairro mais preparado"</h3>' +
      '        <span class="badge badge--green">Pré-período chuvoso</span>' +
      "      </div>" +
      '      <div class="table-wrap">' +
      '        <table class="data-table data-table--rank">' +
      "          <thead><tr><th>#</th><th>Rua / Bairro</th><th>Pontos limpos</th><th>Guardiões</th><th>Pontuação</th></tr></thead>" +
      "          <tbody>" +
      ranking
        .map(function (row, idx) {
          return (
            "<tr>" +
            "  <td><strong>" + (idx + 1) + "º</strong></td>" +
            "  <td>" + h.escapeHtml(row.streetLabel) + "</td>" +
            "  <td>" + row.cleanPoints + "/" + row.totalPoints + "</td>" +
            "  <td>" + row.activeGuardians + "</td>" +
            '  <td><span class="badge badge--info">' + row.score + " pts</span></td>" +
            "</tr>"
          );
        })
        .join("") +
      "          </tbody>" +
      "        </table>" +
      "      </div>" +
      '      <div class="card-body">' +
      '        <h4 class="card-title card-title--spaced">Selos de guardião (4 checagens seguidas)</h4>' +
      '        <div class="row-wrap">' +
      state.users
        .filter(function (u) {
          return u.role !== "gestor";
        })
        .map(function (u) {
          return (
            '<span class="badge ' + (u.badgeEarned ? "badge--green" : "badge--neutral") + '">' +
            (u.badgeEarned ? "🏅 " : "⏳ ") +
            h.escapeHtml(u.name) +
            " (" + u.consecutiveCheckins + "/4)" +
            "</span>"
          );
        })
        .join("") +
      "        </div>" +
      "      </div>" +
      "    </section>" +
      '    <section class="card">' +
      '      <div class="card-header">' +
      '        <h3 class="card-title">Microconteúdos de Educação Ambiental (Cartão 12)</h3>' +
      '        <button type="button" class="btn btn-sm btn-outline" id="comm-toggle-tips">' +
      (activeUser.optOutEcoTips ? "Reativar dicas" : "Parar de receber") +
      "</button>" +
      "      </div>" +
      '      <div class="card-body stack-sm">' +
      state.microcontents
        .map(function (mc) {
          return (
            '<article class="point-item">' +
            '  <div class="point-item-top">' +
            '    <strong class="text-sm">' + h.escapeHtml(mc.title) + "</strong>" +
            '    <button type="button" class="btn btn-sm btn-outline" data-play-tip="' + h.escapeHtml(mc.title) + '">🔊 Áudio (' + h.escapeHtml(mc.audioDuration) + ")</button>" +
            "  </div>" +
            '  <p class="text-sm text-muted">' + h.escapeHtml(mc.text) + "</p>" +
            "</article>"
          );
        })
        .join("") +
      "      </div>" +
      "    </section>" +
      "  </div>" +
      "</div>";

    bindEvents(container, activeUser);
  }

  function bindEvents(container, activeUser) {
    var h = Guardiao.helpers;

    container.querySelectorAll("[data-toggle-mutirao]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        Guardiao.domain.toggleMutiraoConfirmation(btn.getAttribute("data-toggle-mutirao"));
        h.showToast("Presença atualizada no mutirão!", "success");
      });
    });

    container.querySelectorAll("[data-complete-mutirao]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        Guardiao.domain.completeMutirao(btn.getAttribute("data-complete-mutirao"));
        h.showToast("Mutirão concluído! Foto de 'depois' salva nos pontos vinculados.", "success");
      });
    });

    container.querySelector("#form-new-mutirao").addEventListener("submit", function (e) {
      e.preventDefault();
      var pointId = container.querySelector("#mt-point").value;
      var pickupId = container.querySelector("#mt-pickup").value;
      Guardiao.domain.createMutirao({
        title: container.querySelector("#mt-title").value,
        date: container.querySelector("#mt-date").value,
        neighborhood: container.querySelector("#mt-neighborhood").value,
        location: container.querySelector("#mt-location").value,
        pointIds: pointId ? [pointId] : [],
        pickupId: pickupId || null
      });
      h.showToast("Mutirão criado e convite enviado aos guardiões!", "success");
    });

    container.querySelector("#comm-toggle-tips").addEventListener("click", function () {
      Guardiao.domain.toggleEcoTipsOptOut(!activeUser.optOutEcoTips);
      h.showToast(
        !activeUser.optOutEcoTips ? "Você pediu para parar de receber dicas." : "Dicas reativadas!",
        "success"
      );
    });

    container.querySelectorAll("[data-play-tip]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        h.showToast("Reproduzindo áudio curto: \"" + btn.getAttribute("data-play-tip") + "\" (simulação).", "success");
      });
    });
  }

  Guardiao.communityView = {
    render: render
  };
})(window);
