(function (global) {
  "use strict";

  var Guardiao = (global.Guardiao = global.Guardiao || {});

  function renderPersonaSelect(state) {
    var select = document.getElementById("persona-select");
    if (!select) return;
    select.innerHTML = state.users
      .map(function (u) {
        return (
          '<option value="' +
          u.id +
          '"' +
          (u.id === state.activePersonaId ? " selected" : "") +
          ">" +
          Guardiao.helpers.escapeHtml(u.name + " · " + u.roleLabel) +
          "</option>"
        );
      })
      .join("");
  }

  function renderTabs(state) {
    document.querySelectorAll("[data-tab]").forEach(function (btn) {
      var isSelected = btn.getAttribute("data-tab") === state.activeTab;
      btn.setAttribute("aria-selected", isSelected ? "true" : "false");
    });
  }

  function renderActiveView(state) {
    var container = document.getElementById("view-root");
    if (!container) return;

    switch (state.activeTab) {
      case "chat":
        Guardiao.chatView.render(container, state);
        break;
      case "manager":
        Guardiao.managerView.render(container, state);
        break;
      case "community":
        Guardiao.communityView.render(container, state);
        break;
      case "map":
      default:
        Guardiao.mapView.render(container, state);
        break;
    }
  }

  function renderAll(state) {
    renderPersonaSelect(state);
    renderTabs(state);
    renderActiveView(state);
  }

  function switchTab(tabName) {
    Guardiao.store.updateState(function (state) {
      state.activeTab = tabName;
    });
  }

  function setPersona(userId) {
    Guardiao.store.updateState(function (state) {
      state.activePersonaId = userId;
    });
  }

  function rerender() {
    renderAll(Guardiao.store.getState());
  }

  function init() {
    Guardiao.store.subscribe(renderAll);

    document.querySelectorAll("[data-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.getAttribute("data-tab"));
      });
    });

    document.getElementById("persona-select").addEventListener("change", function (e) {
      setPersona(e.target.value);
      Guardiao.helpers.showToast("Perfil ativo alterado!", "success");
    });

    document.getElementById("btn-header-rain").addEventListener("click", function () {
      var res = Guardiao.domain.triggerRainForecastAlert();
      Guardiao.helpers.showToast(
        "Alerta de chuva disparado! " + res.needCheckin + " ponto(s) precisam de checagem.",
        "danger"
      );
    });

    document.getElementById("btn-reset-demo").addEventListener("click", function () {
      Guardiao.store.resetState();
      Guardiao.helpers.showToast("Dados do protótipo restaurados no localStorage.", "success");
    });

    renderAll(Guardiao.store.getState());
  }

  Guardiao.app = {
    switchTab: switchTab,
    setPersona: setPersona,
    rerender: rerender
  };

  document.addEventListener("DOMContentLoaded", init);
})(window);
