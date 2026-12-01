(function (global) {
  "use strict";

  var Guardiao = (global.Guardiao = global.Guardiao || {});

  function render(container, state) {
    var h = Guardiao.helpers;
    var activeUser = Guardiao.domain.getActiveUser(state);
    var lastMsg = state.chatMessages[state.chatMessages.length - 1];
    var quickReplies = (lastMsg && lastMsg.quickReplies) || Guardiao.chatbot.MENU_REPLIES;

    container.innerHTML =
      '<div class="view-header">' +
      '  <div>' +
      '    <h2 class="view-title">Simulador de Chatbot no WhatsApp</h2>' +
      '    <p class="view-desc">Canal principal de Dona Raimunda e moradores: funciona sem instalar aplicativo novo, aceita texto ou áudio e atualiza o mapa e o painel em tempo real.</p>' +
      "  </div>" +
      '  <div class="row-wrap">' +
      '    <button type="button" class="btn btn-accent" id="btn-chat-rain">Simular Alerta de Chuva Forte</button>' +
      '    <button type="button" class="btn btn-outline" id="btn-chat-menu">Reiniciar Menu</button>' +
      "  </div>" +
      "</div>" +
      '<div class="grid-chat-layout">' +
      '  <section class="wa-phone" aria-label="Simulador de conversa no WhatsApp">' +
      '    <div class="wa-header">' +
      '      <div class="wa-contact">' +
      '        <div class="wa-avatar" aria-hidden="true">GP</div>' +
      "        <div>" +
      '          <div class="fw-bold text-sm">Guardião do Ponto · SLZ</div>' +
      '          <div class="text-xs" style="opacity:0.85;">Atendendo: ' + h.escapeHtml(activeUser.name) + "</div>" +
      "        </div>" +
      "      </div>" +
      '      <span class="badge badge--green">Online</span>' +
      "    </div>" +
      '    <div class="wa-messages" id="wa-messages-scroll">' +
      state.chatMessages
        .map(function (msg) {
          var isOut = msg.sender === "user";
          return (
            '<div class="wa-bubble ' + (isOut ? "wa-bubble--out" : "wa-bubble--in") + '">' +
            (msg.isAudio ? '<div class="text-xs fw-bold" style="color:#075e54;">🎤 Áudio (0:08) · transcrito</div>' : "") +
            '<div style="white-space:pre-line;">' + h.escapeHtml(msg.text) + "</div>" +
            (msg.photoUrl ? '<img class="wa-photo" src="' + msg.photoUrl + '" alt="Foto enviada no chat"/>' : "") +
            '<span class="wa-meta">' + h.formatDateTime(msg.createdAt) + "</span>" +
            "</div>"
          );
        })
        .join("") +
      "    </div>" +
      '    <div class="wa-quick-replies">' +
      quickReplies
        .map(function (qr) {
          return '<button type="button" class="wa-chip" data-quick-reply="' + h.escapeHtml(qr) + '">' + h.escapeHtml(qr) + "</button>";
        })
        .join("") +
      "    </div>" +
      '    <form class="wa-composer" id="wa-composer-form">' +
      '      <input type="file" id="wa-photo-input" accept="image/*" class="hidden"/>' +
      '      <button type="button" class="wa-icon-btn wa-icon-btn--secondary" id="wa-photo-btn" title="Enviar foto" aria-label="Enviar foto">📷</button>' +
      '      <button type="button" class="wa-icon-btn wa-icon-btn--secondary" id="wa-audio-btn" title="Simular áudio" aria-label="Simular envio de áudio">🎤</button>' +
      '      <input type="text" id="wa-text-input" class="wa-input" placeholder="Digite sua mensagem ou \"alagou\"..." autocomplete="off"/>' +
      '      <button type="submit" class="wa-icon-btn" title="Enviar" aria-label="Enviar mensagem">➤</button>' +
      "    </form>" +
      "  </section>" +
      '  <aside class="stack-md">' +
      '    <div class="card">' +
      '      <div class="card-header"><h3 class="card-title">Fluxos disponíveis para validação</h3></div>' +
      '      <div class="card-body stack-sm text-sm">' +
      "        <p><strong>Cartão 01 · Cadastro (até 4 msgs):</strong> clique em <em>1. Cadastrar morador</em>, aceite o termo LGPD e envie nome, bairro e rua (por texto ou botão 🎤).</p>" +
      "        <p><strong>Cartão 02 · Marcar ponto crítico:</strong> escolha <em>2. Marcar ponto crítico</em>, selecione tipo, rua e foto. Use a opção de teste <em>&lt;30m</em> para validar a prevenção de duplicados.</p>" +
      "        <p><strong>Cartão 04 · Alerta de chuva:</strong> clique em <em>Simular Alerta de Chuva Forte</em> para notificar pontos há +7 dias sem checagem e enviar microconteúdo (Cartão 12).</p>" +
      "        <p><strong>Cartão 05 · Registrar checagem:</strong> registre <em>limpo</em>, <em>com entulho</em> ou <em>entupido</em> com foto e atualize o mapa na hora.</p>" +
      "        <p><strong>Cartão 08 · Comando curto \"alagou\":</strong> digite <code>alagou</code> para disparar alerta imediato às ruas abaixo e ao Painel da Defesa Civil.</p>" +
      "        <p><strong>Cartão 09 · Coleta de volumosos:</strong> solicite remoção de sofá/entulho com foto e acompanhe no Painel do Gestor.</p>" +
      "      </div>" +
      "    </div>" +
      '    <div class="card">' +
      '      <div class="card-header"><h3 class="card-title">Preferências do morador (Cartão 12)</h3></div>' +
      '      <div class="card-body row-wrap" style="justify-content:space-between;">' +
      '        <span class="text-sm">Microconteúdos ambientais nos alertas (máx. 1/semana): <strong>' +
      (activeUser.optOutEcoTips ? "Desativado" : "Ativo") +
      "</strong></span>" +
      '        <button type="button" class="btn btn-sm btn-outline" id="btn-toggle-ecotips">' +
      (activeUser.optOutEcoTips ? "Reativar dicas" : "Parar de receber") +
      "</button>" +
      "      </div>" +
      "    </div>" +
      "  </aside>" +
      "</div>";

    var scrollEl = container.querySelector("#wa-messages-scroll");
    if (scrollEl) {
      scrollEl.scrollTop = scrollEl.scrollHeight;
    }

    bindEvents(container, activeUser);
  }

  function bindEvents(container, activeUser) {
    var h = Guardiao.helpers;

    container.querySelectorAll("[data-quick-reply]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        Guardiao.chatbot.handleUserInput(btn.getAttribute("data-quick-reply"));
      });
    });

    container.querySelector("#wa-composer-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var input = container.querySelector("#wa-text-input");
      var value = input.value.trim();
      if (!value) return;
      input.value = "";
      Guardiao.chatbot.handleUserInput(value);
    });

    var photoInput = container.querySelector("#wa-photo-input");
    container.querySelector("#wa-photo-btn").addEventListener("click", function () {
      photoInput.click();
    });

    photoInput.addEventListener("change", function () {
      if (!photoInput.files || !photoInput.files[0]) return;
      var reader = new FileReader();
      reader.onload = function () {
        Guardiao.chatbot.handleUserInput("Foto enviada", { photoUrl: reader.result });
      };
      reader.readAsDataURL(photoInput.files[0]);
    });

    container.querySelector("#wa-audio-btn").addEventListener("click", function () {
      var step = Guardiao.store.getState().chatSession.step;
      var sampleByStep = {
        reg_name: "Maria José da Silva",
        reg_neighborhood: "Coroadinho",
        reg_street: "Rua da Esperança",
        pickup_desc: "Geladeira velha e 3 sacos de entulho na Rua da Alegria",
        menu: "alagou"
      };
      var spoken = sampleByStep[step] || global.prompt("Simular fala no áudio do WhatsApp:", "Rua da Alegria, Coroadinho");
      if (spoken) {
        Guardiao.chatbot.handleUserInput(spoken, { isAudio: true });
      }
    });

    container.querySelector("#btn-chat-rain").addEventListener("click", function () {
      var res = Guardiao.domain.triggerRainForecastAlert();
      h.showToast(
        "Alerta de chuva enviado! " + res.needCheckin + " ponto(s) sem checagem nos últimos 7 dias.",
        "danger"
      );
    });

    container.querySelector("#btn-chat-menu").addEventListener("click", function () {
      Guardiao.chatbot.handleUserInput("menu");
    });

    container.querySelector("#btn-toggle-ecotips").addEventListener("click", function () {
      Guardiao.domain.toggleEcoTipsOptOut(!activeUser.optOutEcoTips);
      h.showToast(
        !activeUser.optOutEcoTips ? "Dicas ambientais silenciadas." : "Dicas ambientais reativadas.",
        "success"
      );
    });
  }

  Guardiao.chatView = {
    render: render
  };
})(window);
