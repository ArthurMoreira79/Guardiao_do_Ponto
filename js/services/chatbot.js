(function (global) {
  "use strict";

  var Guardiao = (global.Guardiao = global.Guardiao || {});

  function uid(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
  }

  var MENU_REPLIES = [
    "1. Cadastrar morador",
    "2. Marcar ponto crítico",
    "3. Registrar checagem",
    "4. Alagou aqui!",
    "5. Pedir coleta de volumosos"
  ];

  function pushMessage(sender, text, options) {
    var opts = options || {};
    Guardiao.store.updateState(function (state) {
      state.chatMessages.push({
        id: uid("msg"),
        sender: sender,
        text: text,
        isAudio: Boolean(opts.isAudio),
        photoUrl: opts.photoUrl || null,
        createdAt: new Date().toISOString(),
        quickReplies: opts.quickReplies || []
      });
    });
  }

  function setSession(step, draft) {
    Guardiao.store.updateState(function (state) {
      state.chatSession = { step: step, draft: draft || {} };
    });
  }

  function botReply(text, quickReplies) {
    pushMessage("bot", text, { quickReplies: quickReplies || [] });
  }

  function handleUserInput(rawText, options) {
    var opts = options || {};
    var text = (rawText || "").trim();
    if (!text && !opts.photoUrl) return;

    pushMessage("user", text || "Foto enviada pelo WhatsApp", {
      isAudio: Boolean(opts.isAudio),
      photoUrl: opts.photoUrl || null
    });

    var lower = text.toLowerCase();
    var state = Guardiao.store.getState();
    var session = state.chatSession || { step: "menu", draft: {} };

    // Global shortcuts
    if (lower === "menu" || lower === "ver menu" || lower === "cancelar") {
      setSession("menu", {});
      botReply("Menu principal do Guardião do Ponto. Como posso ajudar agora?", MENU_REPLIES);
      return;
    }

    if (lower.indexOf("parar dicas") !== -1) {
      Guardiao.domain.toggleEcoTipsOptOut(true);
      botReply("Tudo certo! Você não receberá mais dicas ambientais nos alertas.", MENU_REPLIES);
      return;
    }

    if (lower === "alagou" || lower.indexOf("4. alagou") !== -1 || lower === "alagou aqui!") {
      startFloodFlow(state);
      return;
    }

    // Route active step
    switch (session.step) {
      case "menu":
        routeMenuChoice(lower, state);
        break;
      case "reg_lgpd":
        handleRegLgpd(lower);
        break;
      case "reg_name":
        handleRegName(text, session.draft);
        break;
      case "reg_neighborhood":
        handleRegNeighborhood(text, session.draft);
        break;
      case "reg_street":
        handleRegStreet(text, session.draft);
        break;
      case "mark_type":
        handleMarkType(lower, session.draft);
        break;
      case "mark_street":
        handleMarkStreet(text, session.draft);
        break;
      case "mark_photo":
        handleMarkPhoto(text, opts.photoUrl, session.draft);
        break;
      case "mark_duplicate_confirm":
        handleMarkDuplicateConfirm(lower, session.draft);
        break;
      case "check_point":
        handleCheckPointSelect(text, state);
        break;
      case "check_condition":
        handleCheckCondition(lower, session.draft);
        break;
      case "check_photo":
        handleCheckPhoto(text, opts.photoUrl, session.draft);
        break;
      case "flood_point":
        handleFloodPoint(text, state);
        break;
      case "pickup_desc":
        handlePickupDesc(text, session.draft);
        break;
      case "pickup_photo":
        handlePickupPhoto(text, opts.photoUrl, session.draft);
        break;
      default:
        setSession("menu", {});
        botReply("Não entendi o comando. Escolha uma opção do menu:", MENU_REPLIES);
    }
  }

  function routeMenuChoice(lower, state) {
    if (lower.startsWith("1") || lower.indexOf("cadastr") !== -1) {
      setSession("reg_lgpd", {});
      botReply(
        "Para começar (LGPD): você autoriza guardar seu nome, telefone e localização apenas para alertas de chuva e cuidado do bairro?",
        ["Sim, autorizo", "Não autorizo"]
      );
      return;
    }
    if (lower.startsWith("2") || lower.indexOf("marcar") !== -1) {
      setSession("mark_type", {});
      botReply("Vamos marcar um ponto crítico no mapa! Qual é o tipo do ponto?", [
        "bueiro",
        "canal",
        "esquina",
        "terreno"
      ]);
      return;
    }
    if (lower.startsWith("3") || lower.indexOf("checa") !== -1) {
      var list = state.points
        .slice(0, 5)
        .map(function (p, i) {
          return i + 1 + ". " + p.title;
        })
        .join("\n");
      setSession("check_point", {});
      botReply(
        "Qual ponto você quer checar agora? Digite o número ou nome:\n" + list,
        state.points.slice(0, 4).map(function (p, i) {
          return String(i + 1) + " - " + p.title.slice(0, 22);
        })
      );
      return;
    }
    if (lower.startsWith("5") || lower.indexOf("coleta") !== -1 || lower.indexOf("volum") !== -1) {
      setSession("pickup_desc", {});
      botReply(
        "Pedido de coleta de lixo volumoso (móveis/entulho). Descreva o item e a rua (pode enviar por texto ou áudio):"
      );
      return;
    }
    botReply("Escolha uma das ações abaixo ou digite \"alagou\" em emergência:", MENU_REPLIES);
  }

  // --- Cartão 01: Cadastro (<= 4 mensagens, texto ou áudio, LGPD) ---
  function handleRegLgpd(lower) {
    if (lower.indexOf("não") !== -1 || lower.indexOf("nao") !== -1) {
      setSession("menu", {});
      botReply(
        "Sem problemas! Sem o consentimento LGPD não salvamos seus dados pessoais. Você ainda pode consultar o mapa público.",
        MENU_REPLIES
      );
      return;
    }
    setSession("reg_name", {});
    botReply("1/3 · Qual é o seu nome? (pode responder em texto ou simular áudio)");
  }

  function handleRegName(name, draft) {
    draft.name = name;
    setSession("reg_neighborhood", draft);
    botReply("2/3 · Em qual bairro de São Luís você mora?", [
      "Coroadinho",
      "Vila Embratel",
      "Anil",
      "São Cristóvão"
    ]);
  }

  function handleRegNeighborhood(neighborhood, draft) {
    draft.neighborhood = neighborhood;
    setSession("reg_street", draft);
    botReply("3/3 · Qual é a sua rua? (Ex.: Rua da Alegria)");
  }

  function handleRegStreet(street, draft) {
    var created = Guardiao.domain.registerResident({
      name: draft.name,
      neighborhood: draft.neighborhood,
      street: street
    });
    setSession("menu", {});
    botReply(
      "Cadastro confirmado, " +
        created.name +
        "! Bairro: " +
        created.neighborhood +
        ", " +
        created.street +
        ". Você já aparece como perfil ativo no protótipo e receberá alertas antes da chuva.",
      MENU_REPLIES
    );
  }

  // --- Cartão 02: Marcar ponto crítico (foto + localização + duplicado <30m) ---
  function handleMarkType(lower, draft) {
    var valid = ["bueiro", "canal", "esquina", "terreno"];
    var chosen = valid.find(function (t) {
      return lower.indexOf(t) !== -1;
    });
    if (!chosen) {
      botReply("Escolha um tipo válido: bueiro, canal, esquina ou terreno.", valid);
      return;
    }
    draft.type = chosen;
    setSession("mark_street", draft);
    botReply("Qual o nome da rua/referência e bairro? Ex.: Rua da Alegria, Coroadinho", [
      "Rua da Alegria, Coroadinho (testar <30m)",
      "Rua do Arame, Coroadinho"
    ]);
  }

  function handleMarkStreet(text, draft) {
    var parts = text.split(",");
    var street = parts[0].trim();
    var neighborhood = parts[1] ? parts[1].trim() : "Coroadinho";
    draft.street = street;
    draft.neighborhood = neighborhood;
    draft.title =
      Guardiao.helpers.pointTypeLabel(draft.type) + " — " + street;

    if (text.toLowerCase().indexOf("testar <30m") !== -1) {
      draft.lat = -2.55615;
      draft.lng = -44.27422;
      draft.street = "Rua da Alegria";
      draft.title = Guardiao.helpers.pointTypeLabel(draft.type) + " — Rua da Alegria";
    }

    setSession("mark_photo", draft);
    botReply(
      "Agora envie uma foto do local pelo botão da câmera abaixo (ou escolha \"Usar foto de exemplo\").",
      ["Usar foto de exemplo"]
    );
  }

  function handleMarkPhoto(text, photoUrl, draft) {
    draft.photoUrl =
      photoUrl ||
      Guardiao.helpers.makeSamplePhoto("entupido", draft.title);

    var res = Guardiao.domain.createPoint({
      title: draft.title,
      type: draft.type,
      neighborhood: draft.neighborhood,
      street: draft.street,
      photoUrl: draft.photoUrl,
      lat: draft.lat,
      lng: draft.lng,
      condition: "entupido",
      adoptNow: true
    });

    if (!res.ok && res.duplicate) {
      setSession("mark_duplicate_confirm", draft);
      botReply(
        "Atenção: já existe um ponto cadastrado a " +
          res.duplicate.distanceMeters +
          "m daqui (\"" +
          res.duplicate.point.title +
          "\"). Deseja criar um ponto novo mesmo assim?",
        ["Sim, criar mesmo assim", "Não, cancelar"]
      );
      return;
    }

    setSession("menu", {});
    botReply(
      "Ponto marcado no mapa! \"" +
        res.point.title +
        "\" foi salvo no armazenamento do navegador e você já é o(a) guardião(ã) dele.",
      MENU_REPLIES
    );
  }

  function handleMarkDuplicateConfirm(lower, draft) {
    if (lower.indexOf("sim") !== -1) {
      draft.forceCreate = true;
      var res = Guardiao.domain.createPoint({
        title: draft.title,
        type: draft.type,
        neighborhood: draft.neighborhood,
        street: draft.street,
        photoUrl: draft.photoUrl,
        lat: draft.lat,
        lng: draft.lng,
        condition: "entupido",
        adoptNow: true,
        forceCreate: true
      });
      setSession("menu", {});
      botReply("Ponto \"" + res.point.title + "\" criado no mapa!", MENU_REPLIES);
    } else {
      setSession("menu", {});
      botReply("Certo! Evitamos ponto duplicado no mapa.", MENU_REPLIES);
    }
  }

  // --- Cartão 05: Registrar checagem ---
  function handleCheckPointSelect(text, state) {
    var num = parseInt(text, 10);
    var pt = null;
    if (!Number.isNaN(num) && state.points[num - 1]) {
      pt = state.points[num - 1];
    } else {
      var q = text.toLowerCase();
      pt = state.points.find(function (p) {
        return p.title.toLowerCase().indexOf(q) !== -1;
      });
    }
    if (!pt) {
      botReply("Não encontrei esse ponto. Digite o número de 1 a " + Math.min(5, state.points.length) + ".");
      return;
    }
    setSession("check_condition", { pointId: pt.id, pointTitle: pt.title });
    botReply("Como está o ponto \"" + pt.title + "\" agora?", [
      "limpo",
      "com entulho",
      "entupido"
    ]);
  }

  function handleCheckCondition(lower, draft) {
    var cond = "limpo";
    if (lower.indexOf("entulho") !== -1) cond = "entulho";
    else if (lower.indexOf("entup") !== -1) cond = "entupido";

    draft.condition = cond;
    setSession("check_photo", draft);
    botReply(
      "Envie a foto da checagem (botão 📷 abaixo) ou clique em \"Enviar foto rápida\":",
      ["Enviar foto rápida"]
    );
  }

  function handleCheckPhoto(text, photoUrl, draft) {
    var res = Guardiao.domain.registerCheckin(
      draft.pointId,
      draft.condition,
      "Checagem via WhatsApp: " + draft.condition,
      photoUrl
    );
    setSession("menu", {});
    var msg =
      "Checagem salva! O status público de \"" +
      res.pointTitle +
      "\" foi atualizado na hora.";
    if (res.badgeUnlocked) {
      msg += "\n\nParabéns! Você completou 4 checagens seguidas e ganhou o Selo de Guardião!";
    }
    botReply(msg, MENU_REPLIES);
  }

  // --- Cartão 08: Alagou aqui ---
  function startFloodFlow(state) {
    var user = Guardiao.domain.getActiveUser(state);
    var ownPoint = state.points.find(function (p) {
      return p.guardianId === user.id;
    });
    if (ownPoint) {
      var res = Guardiao.domain.reportFlood(ownPoint.id, "WhatsApp");
      setSession("menu", {});
      botReply(
        res.ok
          ? "ALERTA REGISTRADO em \"" +
              ownPoint.title +
              "\"! Vizinhos das ruas abaixo (" +
              (res.downstream.join(", ") || "entorno") +
              ") e a Defesa Civil foram avisados."
          : res.message,
        MENU_REPLIES
      );
      return;
    }

    setSession("flood_point", {});
    botReply(
      "Qual ponto está alagando agora? Escolha abaixo:",
      state.points.slice(0, 4).map(function (p, i) {
        return String(i + 1) + " - " + p.title.slice(0, 22);
      })
    );
  }

  function handleFloodPoint(text, state) {
    var num = parseInt(text, 10);
    var pt = !Number.isNaN(num) ? state.points[num - 1] : state.points[0];
    if (!pt) {
      setSession("menu", {});
      botReply("Ponto não encontrado.", MENU_REPLIES);
      return;
    }
    var res = Guardiao.domain.reportFlood(pt.id, "WhatsApp");
    setSession("menu", {});
    botReply(
      res.ok
        ? "ALERTA REGISTRADO em \"" +
            pt.title +
            "\"! Vizinhos das ruas abaixo (" +
            (res.downstream.join(", ") || "entorno") +
            ") e a Defesa Civil foram avisados."
        : res.message,
      MENU_REPLIES
    );
  }

  // --- Cartão 09: Coleta de lixo volumoso ---
  function handlePickupDesc(text, draft) {
    draft.description = text;
    setSession("pickup_photo", draft);
    botReply(
      "Ótimo! Agora envie uma foto do item para a limpeza urbana (botão 📷 ou \"Enviar foto rápida\"):",
      ["Enviar foto rápida"]
    );
  }

  function handlePickupPhoto(text, photoUrl, draft) {
    var created = Guardiao.domain.createBulkPickup({
      description: draft.description,
      photoUrl: photoUrl
    });
    setSession("menu", {});
    botReply(
      "Pedido registrado! A limpeza urbana recebeu sua solicitação (\"" +
        created.description +
        "\"). Assim que o gestor definir a data prevista da coleta, você será avisado(a) aqui.",
      MENU_REPLIES
    );
  }

  Guardiao.chatbot = {
    handleUserInput: handleUserInput,
    MENU_REPLIES: MENU_REPLIES
  };
})(window);
