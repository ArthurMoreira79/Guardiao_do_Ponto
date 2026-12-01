(function (global) {
  "use strict";

  var Guardiao = (global.Guardiao = global.Guardiao || {});

  function uid(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
  }

  function conditionToStatus(condition) {
    if (condition === "limpo") return "verde";
    if (condition === "entulho") return "amarelo";
    return "vermelho";
  }

  function getActiveUser(state) {
    return (
      state.users.find(function (u) {
        return u.id === state.activePersonaId;
      }) || state.users[0]
    );
  }

  function getUserById(state, userId) {
    return state.users.find(function (u) {
      return u.id === userId;
    });
  }

  function appendBotNotification(state, text, quickReplies) {
    state.chatMessages.push({
      id: uid("msg"),
      sender: "bot",
      text: text,
      createdAt: new Date().toISOString(),
      quickReplies: quickReplies || []
    });
  }

  function registerResident(payload) {
    var createdUser = null;
    Guardiao.store.updateState(function (state) {
      createdUser = {
        id: uid("u"),
        name: payload.name.trim(),
        role: "moradora",
        roleLabel: "Morador(a) cadastrado(a) via WhatsApp",
        phone: payload.phone || "(98) 98800-" + Math.floor(1000 + Math.random() * 9000),
        neighborhood: payload.neighborhood,
        street: payload.street.trim(),
        lgpdConsent: true,
        consecutiveCheckins: 0,
        badgeEarned: false,
        optOutEcoTips: false
      };
      state.users.push(createdUser);
      state.activePersonaId = createdUser.id;
    });
    return createdUser;
  }

  function checkDuplicatePoint(lat, lng) {
    var state = Guardiao.store.getState();
    return Guardiao.geo.findNearbyDuplicate(state.points, lat, lng, 30);
  }

  function createPoint(payload) {
    var result = { ok: false, duplicate: null, point: null };
    var currentState = Guardiao.store.getState();
    var anchor = Guardiao.geo.neighborhoodAnchor(payload.neighborhood);
    var lat = payload.lat != null ? payload.lat : anchor.lat + (Math.random() - 0.5) * 0.0022;
    var lng = payload.lng != null ? payload.lng : anchor.lng + (Math.random() - 0.5) * 0.0022;

    if (!payload.forceCreate) {
      var dup = Guardiao.geo.findNearbyDuplicate(currentState.points, lat, lng, 30);
      if (dup) {
        result.duplicate = dup;
        return result;
      }
    }

    Guardiao.store.updateState(function (state) {
      var author = getActiveUser(state);
      var initialCondition = payload.condition || "entupido";
      var newPoint = {
        id: uid("pt"),
        title: payload.title.trim(),
        type: payload.type || "bueiro",
        neighborhood: payload.neighborhood,
        street: payload.street.trim(),
        downstreamStreets: payload.downstreamStreets || ["Rua abaixo do canal"],
        mapX: payload.mapX != null ? payload.mapX : Math.min(90, Math.max(10, anchor.mapX + (Math.random() - 0.5) * 24)),
        mapY: payload.mapY != null ? payload.mapY : Math.min(88, Math.max(12, anchor.mapY + (Math.random() - 0.5) * 22)),
        lat: lat,
        lng: lng,
        status: conditionToStatus(initialCondition),
        condition: initialCondition,
        guardianId: payload.adoptNow ? author.id : null,
        supporterIds: [],
        recurrenceCount: 1,
        floodingNow: false,
        lastCheckedAt: new Date().toISOString(),
        lastFloodAt: null,
        attendedAt: null,
        validatedByLeader: author.role === "lider" || author.role === "gestor",
        history: [
          {
            id: uid("h"),
            kind: "antes",
            condition: initialCondition,
            note: payload.note || "Ponto crítico mapeado pela comunidade.",
            authorName: author.name,
            createdAt: new Date().toISOString(),
            photoUrl:
              payload.photoUrl ||
              Guardiao.helpers.makeSamplePhoto(initialCondition, payload.title)
          }
        ]
      };
      state.points.unshift(newPoint);
      result.ok = true;
      result.point = newPoint;
    });

    return result;
  }

  function adoptPoint(pointId, userId) {
    var outcome = { ok: false, message: "" };
    Guardiao.store.updateState(function (state) {
      var pt = state.points.find(function (p) {
        return p.id === pointId;
      });
      var user = getUserById(state, userId || state.activePersonaId);
      if (!pt || !user) return;

      if (!pt.guardianId) {
        pt.guardianId = user.id;
        pt.supporterIds = pt.supporterIds.filter(function (id) {
          return id !== user.id;
        });
        outcome = { ok: true, message: user.name + " agora é guardião(ã) principal deste ponto!" };
      } else if (pt.guardianId === user.id) {
        outcome = { ok: false, message: "Você já é o(a) guardião(ã) principal deste ponto." };
      } else if (pt.supporterIds.indexOf(user.id) !== -1) {
        outcome = { ok: false, message: "Você já participa como apoiador(a) deste ponto." };
      } else if (pt.supporterIds.length >= 5) {
        outcome = { ok: false, message: "Limite máximo de 5 apoiadores atingido neste ponto." };
      } else {
        pt.supporterIds.push(user.id);
        outcome = { ok: true, message: user.name + " entrou como apoiador(a) (" + pt.supporterIds.length + "/5)." };
      }
    });
    return outcome;
  }

  function transferGuardian(pointId, newGuardianId) {
    var outcome = { ok: false, message: "" };
    Guardiao.store.updateState(function (state) {
      var pt = state.points.find(function (p) {
        return p.id === pointId;
      });
      var target = getUserById(state, newGuardianId);
      if (!pt || !target) return;
      pt.guardianId = target.id;
      pt.supporterIds = pt.supporterIds.filter(function (id) {
        return id !== target.id;
      });
      outcome = { ok: true, message: "Guardião transferido para " + target.name + "." };
    });
    return outcome;
  }

  function validatePointByLeader(pointId) {
    Guardiao.store.updateState(function (state) {
      var pt = state.points.find(function (p) {
        return p.id === pointId;
      });
      if (pt) pt.validatedByLeader = true;
    });
  }

  function registerCheckin(pointId, condition, note, photoUrl) {
    var outcome = { ok: false, badgeUnlocked: false, pointTitle: "" };
    Guardiao.store.updateState(function (state) {
      var pt = state.points.find(function (p) {
        return p.id === pointId;
      });
      var user = getActiveUser(state);
      if (!pt || !user) return;

      pt.condition = condition;
      pt.status = conditionToStatus(condition);
      pt.floodingNow = false;
      pt.lastCheckedAt = new Date().toISOString();
      pt.history.unshift({
        id: uid("h"),
        kind: condition === "limpo" ? "depois" : "checagem",
        condition: condition,
        note: note || "Checagem registrada: " + condition + ".",
        authorName: user.name,
        createdAt: new Date().toISOString(),
        photoUrl: photoUrl || Guardiao.helpers.makeSamplePhoto(condition, pt.title)
      });

      user.consecutiveCheckins = (user.consecutiveCheckins || 0) + 1;
      if (user.consecutiveCheckins >= 4 && !user.badgeEarned) {
        user.badgeEarned = true;
        outcome.badgeUnlocked = true;
      }

      outcome.ok = true;
      outcome.pointTitle = pt.title;
    });
    return outcome;
  }

  function reportFlood(pointId, sourceChannel) {
    var outcome = { ok: false, message: "", downstream: [] };
    Guardiao.store.updateState(function (state) {
      var pt = state.points.find(function (p) {
        return p.id === pointId;
      });
      var user = getActiveUser(state);
      if (!pt || !user) return;

      // Cartão 08: anti-spam / duplicate guard within 30 minutes
      if (pt.floodingNow && pt.lastFloodAt) {
        var mins = (Date.now() - new Date(pt.lastFloodAt).getTime()) / 60000;
        if (mins < 30) {
          outcome = {
            ok: false,
            message: "Alerta já registrado há menos de 30 min neste ponto (regra anti-repetição)."
          };
          return;
        }
      }

      var now = new Date().toISOString();
      pt.floodingNow = true;
      pt.status = "vermelho";
      pt.condition = "entupido";
      pt.lastFloodAt = now;
      pt.recurrenceCount = (pt.recurrenceCount || 0) + 1;

      pt.history.unshift({
        id: uid("h"),
        kind: "alagamento",
        condition: "entupido",
        note: "Alerta ALAGOU AQUI via " + (sourceChannel || "WhatsApp") + ".",
        authorName: user.name,
        createdAt: now,
        photoUrl: Guardiao.helpers.makeSamplePhoto("alagado", "Alagamento registrado")
      });

      state.floodAlerts.unshift({
        id: uid("fa"),
        pointId: pt.id,
        pointTitle: pt.title,
        neighborhood: pt.neighborhood,
        street: pt.street,
        downstreamStreets: pt.downstreamStreets || [],
        reportedBy: user.name,
        createdAt: now,
        acknowledged: false
      });

      outcome = {
        ok: true,
        message: "Alerta de alagamento enviado à Defesa Civil e vizinhos de baixo!",
        downstream: pt.downstreamStreets || []
      };
    });
    return outcome;
  }

  function markPointAttended(pointId, resolutionNote, photoUrl) {
    var outcome = { ok: false, guardianNotified: null };
    Guardiao.store.updateState(function (state) {
      var pt = state.points.find(function (p) {
        return p.id === pointId;
      });
      var manager = getActiveUser(state);
      if (!pt) return;

      var now = new Date().toISOString();
      pt.status = "verde";
      pt.condition = "limpo";
      pt.floodingNow = false;
      pt.attendedAt = now;
      pt.lastCheckedAt = now;
      pt.history.unshift({
        id: uid("h"),
        kind: "atendimento",
        condition: "limpo",
        note: resolutionNote || "Limpeza preventiva / atendimento concluído pela Defesa Civil.",
        authorName: manager.name,
        createdAt: now,
        photoUrl: photoUrl || Guardiao.helpers.makeSamplePhoto("atendido", "Atendido pela Prefeitura")
      });

      state.floodAlerts.forEach(function (al) {
        if (al.pointId === pt.id) {
          al.acknowledged = true;
        }
      });

      state.attendanceTimesHours.push(16);

      var guardian = getUserById(state, pt.guardianId);
      if (guardian) {
        outcome.guardianNotified = guardian.name;
        appendBotNotification(
          state,
          "Retorno da Prefeitura/Defesa Civil: o ponto \"" +
            pt.title +
            "\" foi marcado como ATENDIDO e agora está VERDE (Cuidado). Obrigado por cuidar do bairro, " +
            guardian.name +
            "!",
          ["Ver status no mapa", "3. Registrar checagem"]
        );
      }

      outcome.ok = true;
    });
    return outcome;
  }

  function triggerRainForecastAlert() {
    var summary = { totalPoints: 0, needCheckin: 0 };
    Guardiao.store.updateState(function (state) {
      state.rainForecastActive = true;
      state.lastRainAlertAt = new Date().toISOString();
      var user = getActiveUser(state);

      var stalePoints = state.points.filter(function (pt) {
        return Guardiao.helpers.daysSince(pt.lastCheckedAt) >= 7;
      });

      summary.totalPoints = state.points.length;
      summary.needCheckin = stalePoints.length;

      var targetNames = stalePoints
        .slice(0, 3)
        .map(function (p) {
          return "• " + p.title + " (" + Guardiao.helpers.daysSince(p.lastCheckedAt) + " dias sem checagem)";
        })
        .join("\n");

      var ecoTip = "";
      if (!user.optOutEcoTips && state.microcontents.length > 0) {
        var tip = state.microcontents[Math.floor(Math.random() * state.microcontents.length)];
        ecoTip = "\n\nDica ambiental: " + tip.title + " — " + tip.text;
      }

      var msg =
        "ALERTA DE CHUVA FORTE (Previsão oficial — São Luís):\n" +
        (stalePoints.length > 0
          ? "Estes pontos estão há mais de 7 dias sem checagem:\n" +
            targetNames +
            "\n\nPode fazer uma checagem rápida com foto antes da chuva?"
          : "Todos os pontos foram checados nos últimos 7 dias! Continue atento durante a chuva.") +
        ecoTip;

      appendBotNotification(state, msg, [
        "3. Registrar checagem",
        "4. Alagou aqui!",
        "Parar dicas ambientais"
      ]);
    });
    return summary;
  }

  function createBulkPickup(payload) {
    var created = null;
    Guardiao.store.updateState(function (state) {
      var user = getActiveUser(state);
      created = {
        id: uid("pk"),
        pointId: payload.pointId || null,
        neighborhood: payload.neighborhood || user.neighborhood,
        street: payload.street || user.street,
        description: payload.description.trim(),
        requesterName: user.name,
        status: "pendente",
        scheduledDate: null,
        createdAt: new Date().toISOString(),
        photoUrl:
          payload.photoUrl ||
          Guardiao.helpers.makeSamplePhoto("entulho", payload.description.slice(0, 26))
      };
      state.bulkPickups.unshift(created);
    });
    return created;
  }

  function scheduleBulkPickup(pickupId, scheduledDate) {
    Guardiao.store.updateState(function (state) {
      var pk = state.bulkPickups.find(function (item) {
        return item.id === pickupId;
      });
      if (!pk) return;
      pk.status = "agendado";
      pk.scheduledDate = scheduledDate;

      appendBotNotification(
        state,
        "Coleta de volumosos agendada! Seu pedido (\"" +
          pk.description +
          "\" em " +
          pk.street +
          ") tem previsão de coleta para " +
          Guardiao.helpers.formatDate(scheduledDate) +
          ". Não jogue no canal!",
        ["Ver menu"]
      );
    });
  }

  function createMutirao(payload) {
    Guardiao.store.updateState(function (state) {
      var user = getActiveUser(state);
      state.mutiroes.unshift({
        id: uid("mt"),
        title: payload.title.trim(),
        date: payload.date,
        time: payload.time || "08:00",
        location: payload.location.trim(),
        neighborhood: payload.neighborhood,
        pointIds: payload.pointIds || [],
        pickupId: payload.pickupId || null,
        organizerName: user.name,
        confirmedUserIds: [user.id],
        status: "agendado",
        afterPhotoUrl: null
      });
    });
  }

  function toggleMutiraoConfirmation(mutiraoId) {
    Guardiao.store.updateState(function (state) {
      var mt = state.mutiroes.find(function (m) {
        return m.id === mutiraoId;
      });
      var user = getActiveUser(state);
      if (!mt || !user) return;
      var idx = mt.confirmedUserIds.indexOf(user.id);
      if (idx === -1) {
        mt.confirmedUserIds.push(user.id);
      } else {
        mt.confirmedUserIds.splice(idx, 1);
      }
    });
  }

  function completeMutirao(mutiraoId, afterPhotoUrl) {
    Guardiao.store.updateState(function (state) {
      var mt = state.mutiroes.find(function (m) {
        return m.id === mutiraoId;
      });
      var user = getActiveUser(state);
      if (!mt) return;
      mt.status = "concluido";
      mt.afterPhotoUrl =
        afterPhotoUrl || Guardiao.helpers.makeSamplePhoto("limpo", "Depois do mutirão: limpo!");

      mt.pointIds.forEach(function (ptId) {
        var pt = state.points.find(function (p) {
          return p.id === ptId;
        });
        if (!pt) return;
        pt.status = "verde";
        pt.condition = "limpo";
        pt.floodingNow = false;
        pt.lastCheckedAt = new Date().toISOString();
        pt.history.unshift({
          id: uid("h"),
          kind: "depois",
          condition: "limpo",
          note: "Limpo durante o mutirão \"" + mt.title + "\".",
          authorName: user.name,
          createdAt: new Date().toISOString(),
          photoUrl: mt.afterPhotoUrl
        });
      });

      if (mt.pickupId) {
        var pk = state.bulkPickups.find(function (p) {
          return p.id === mt.pickupId;
        });
        if (pk) pk.status = "concluido";
      }
    });
  }

  function toggleEcoTipsOptOut(optOut) {
    Guardiao.store.updateState(function (state) {
      var user = getActiveUser(state);
      if (user) user.optOutEcoTips = optOut;
    });
  }

  function computeStreetRanking(state) {
    var byStreet = {};
    state.points.forEach(function (pt) {
      var key = pt.street + " (" + pt.neighborhood + ")";
      if (!byStreet[key]) {
        byStreet[key] = {
          streetLabel: key,
          cleanPoints: 0,
          activeGuardians: 0,
          totalPoints: 0,
          score: 0
        };
      }
      byStreet[key].totalPoints += 1;
      if (pt.status === "verde") byStreet[key].cleanPoints += 1;
      if (pt.guardianId) byStreet[key].activeGuardians += 1;
      byStreet[key].score = byStreet[key].cleanPoints * 2 + byStreet[key].activeGuardians;
    });

    return Object.keys(byStreet)
      .map(function (k) {
        return byStreet[k];
      })
      .sort(function (a, b) {
        return b.score - a.score;
      });
  }

  Guardiao.domain = {
    getActiveUser: getActiveUser,
    getUserById: getUserById,
    registerResident: registerResident,
    checkDuplicatePoint: checkDuplicatePoint,
    createPoint: createPoint,
    adoptPoint: adoptPoint,
    transferGuardian: transferGuardian,
    validatePointByLeader: validatePointByLeader,
    registerCheckin: registerCheckin,
    reportFlood: reportFlood,
    markPointAttended: markPointAttended,
    triggerRainForecastAlert: triggerRainForecastAlert,
    createBulkPickup: createBulkPickup,
    scheduleBulkPickup: scheduleBulkPickup,
    createMutirao: createMutirao,
    toggleMutiraoConfirmation: toggleMutiraoConfirmation,
    completeMutirao: completeMutirao,
    toggleEcoTipsOptOut: toggleEcoTipsOptOut,
    computeStreetRanking: computeStreetRanking
  };
})(window);
