(function (global) {
  "use strict";

  var Guardiao = (global.Guardiao = global.Guardiao || {});

  function hoursAgo(h) {
    return new Date(Date.now() - h * 3600 * 1000).toISOString();
  }

  function daysAgo(d) {
    return hoursAgo(d * 24);
  }

  function buildSeedState() {
    var photo = Guardiao.helpers.makeSamplePhoto;

    return {
      version: 1,
      activePersonaId: "u-raimunda",
      activeTab: "map",
      rainForecastActive: false,
      lastRainAlertAt: null,
      users: [
        {
          id: "u-raimunda",
          name: "Dona Raimunda",
          role: "moradora",
          roleLabel: "Moradora / Guardiã (52 anos)",
          phone: "(98) 98812-3401",
          neighborhood: "Coroadinho",
          street: "Rua da Alegria",
          lgpdConsent: true,
          consecutiveCheckins: 4,
          badgeEarned: true,
          optOutEcoTips: false
        },
        {
          id: "u-carlos",
          name: "Seu Carlos",
          role: "lider",
          roleLabel: "Líder Comunitário (61 anos)",
          phone: "(98) 98744-1092",
          neighborhood: "Coroadinho",
          street: "Av. dos Africanos",
          lgpdConsent: true,
          consecutiveCheckins: 5,
          badgeEarned: true,
          optOutEcoTips: false
        },
        {
          id: "u-ana",
          name: "Ana (Defesa Civil)",
          role: "gestor",
          roleLabel: "Agente da Defesa Civil (34 anos)",
          phone: "(98) 98100-0199",
          neighborhood: "São Luís (Municipal)",
          street: "Centro Operacional",
          lgpdConsent: true,
          consecutiveCheckins: 0,
          badgeEarned: false,
          optOutEcoTips: true
        },
        {
          id: "u-marcia",
          name: "Márcia (Mercearia)",
          role: "moradora",
          roleLabel: "Comércio Local / Apoiadora",
          phone: "(98) 98930-5512",
          neighborhood: "Coroadinho",
          street: "Rua São José",
          lgpdConsent: true,
          consecutiveCheckins: 3,
          badgeEarned: false,
          optOutEcoTips: false
        }
      ],
      points: [
        {
          id: "pt-1",
          title: "Bueiro da Esquina — Rua da Alegria",
          type: "bueiro",
          neighborhood: "Coroadinho",
          street: "Rua da Alegria",
          downstreamStreets: ["Rua São José", "Beco do Canal"],
          mapX: 28,
          mapY: 36,
          lat: -2.5561,
          lng: -44.2742,
          status: "verde",
          condition: "limpo",
          guardianId: "u-raimunda",
          supporterIds: ["u-marcia"],
          recurrenceCount: 4,
          floodingNow: false,
          lastCheckedAt: daysAgo(2),
          lastFloodAt: daysAgo(28),
          attendedAt: null,
          validatedByLeader: true,
          history: [
            {
              id: "h-101",
              kind: "antes",
              condition: "entupido",
              note: "Bueiro coberto por sacolas e folhas antes do mutirão.",
              authorName: "Dona Raimunda",
              createdAt: daysAgo(12),
              photoUrl: photo("entupido", "Antes: bueiro com lixo")
            },
            {
              id: "h-102",
              kind: "depois",
              condition: "limpo",
              note: "Checagem preventiva: grade desobstruída e calçada varrida.",
              authorName: "Dona Raimunda",
              createdAt: daysAgo(2),
              photoUrl: photo("limpo", "Depois: bueiro limpo")
            }
          ]
        },
        {
          id: "pt-2",
          title: "Trecho do Canal do Coroadinho",
          type: "canal",
          neighborhood: "Coroadinho",
          street: "Beco do Canal",
          downstreamStreets: ["Rua Nova"],
          mapX: 52,
          mapY: 54,
          lat: -2.5572,
          lng: -44.2718,
          status: "vermelho",
          condition: "entupido",
          guardianId: "u-carlos",
          supporterIds: ["u-raimunda"],
          recurrenceCount: 7,
          floodingNow: false,
          lastCheckedAt: daysAgo(9),
          lastFloodAt: daysAgo(14),
          attendedAt: null,
          validatedByLeader: true,
          history: [
            {
              id: "h-201",
              kind: "checagem",
              condition: "entupido",
              note: "Garrafas PET e restos de poda travando a passagem da água.",
              authorName: "Seu Carlos",
              createdAt: daysAgo(9),
              photoUrl: photo("entupido", "Canal obstruído por resíduos")
            }
          ]
        },
        {
          id: "pt-3",
          title: "Esquina da Av. dos Africanos c/ Rua São José",
          type: "esquina",
          neighborhood: "Coroadinho",
          street: "Rua São José",
          downstreamStreets: ["Beco do Canal"],
          mapX: 68,
          mapY: 32,
          lat: -2.5554,
          lng: -44.2699,
          status: "amarelo",
          condition: "entulho",
          guardianId: null,
          supporterIds: [],
          recurrenceCount: 5,
          floodingNow: false,
          lastCheckedAt: daysAgo(11),
          lastFloodAt: daysAgo(19),
          attendedAt: null,
          validatedByLeader: true,
          history: [
            {
              id: "h-301",
              kind: "checagem",
              condition: "entulho",
              note: "Sacos de entulho e resto de obra deixados na esquina.",
              authorName: "Márcia (Mercearia)",
              createdAt: daysAgo(11),
              photoUrl: photo("entulho", "Entulho acumulado na esquina")
            }
          ]
        },
        {
          id: "pt-4",
          title: "Terreno Baldio — Vila Embratel",
          type: "terreno",
          neighborhood: "Vila Embratel",
          street: "Rua Principal",
          downstreamStreets: ["Rua da Mangueira"],
          mapX: 20,
          mapY: 74,
          lat: -2.5612,
          lng: -44.2791,
          status: "vermelho",
          condition: "entupido",
          guardianId: null,
          supporterIds: [],
          recurrenceCount: 6,
          floodingNow: false,
          lastCheckedAt: daysAgo(16),
          lastFloodAt: daysAgo(10),
          attendedAt: null,
          validatedByLeader: true,
          history: [
            {
              id: "h-401",
              kind: "checagem",
              condition: "entupido",
              note: "Descarte irregular de móveis escorrendo para a galeria.",
              authorName: "Ana (Defesa Civil)",
              createdAt: daysAgo(16),
              photoUrl: photo("entulho", "Descarte irregular no terreno")
            }
          ]
        },
        {
          id: "pt-5",
          title: "Bueiro da Escola Comunitária — Anil",
          type: "bueiro",
          neighborhood: "Anil",
          street: "Rua do Passeio",
          downstreamStreets: ["Av. Casemiro Júnior"],
          mapX: 80,
          mapY: 70,
          lat: -2.5594,
          lng: -44.2654,
          status: "verde",
          condition: "limpo",
          guardianId: "u-marcia",
          supporterIds: [],
          recurrenceCount: 2,
          floodingNow: false,
          lastCheckedAt: daysAgo(1),
          lastFloodAt: daysAgo(45),
          attendedAt: daysAgo(6),
          validatedByLeader: true,
          history: [
            {
              id: "h-501",
              kind: "atendimento",
              condition: "limpo",
              note: "Equipe de limpeza urbana atendeu solicitação e lavou a caixa.",
              authorName: "Ana (Defesa Civil)",
              createdAt: daysAgo(6),
              photoUrl: photo("atendido", "Atendido pela Limpeza Urbana")
            },
            {
              id: "h-502",
              kind: "checagem",
              condition: "limpo",
              note: "Tudo desobstruído antes das chuvas.",
              authorName: "Márcia (Mercearia)",
              createdAt: daysAgo(1),
              photoUrl: photo("limpo", "Bueiro limpo pela comunidade")
            }
          ]
        }
      ],
      floodAlerts: [],
      bulkPickups: [
        {
          id: "pk-1",
          pointId: "pt-3",
          neighborhood: "Coroadinho",
          street: "Rua São José",
          description: "Sofá velho e 4 sacos de entulho perto da esquina",
          requesterName: "Dona Raimunda",
          status: "pendente",
          scheduledDate: null,
          createdAt: daysAgo(1),
          photoUrl: photo("entulho", "Sofá e entulho para coleta")
        }
      ],
      mutiroes: [
        {
          id: "mt-1",
          title: "Mutirão Pré-Chuva do Canal do Coroadinho",
          date: "2026-12-05",
          time: "08:00",
          location: "Esquina do Beco do Canal c/ Av. dos Africanos",
          neighborhood: "Coroadinho",
          pointIds: ["pt-2", "pt-3"],
          pickupId: "pk-1",
          organizerName: "Seu Carlos",
          confirmedUserIds: ["u-carlos", "u-raimunda"],
          status: "agendado",
          afterPhotoUrl: null
        }
      ],
      microcontents: [
        {
          id: "mc-1",
          title: "Para onde vai a garrafa jogada no canal?",
          text: "Uma garrafa PET leva séculos para sumir e trava a grade do bueiro em segundos. Em chuva forte, 10 garrafas já fazem a água voltar para dentro das casas.",
          audioDuration: "24s"
        },
        {
          id: "mc-2",
          title: "Sofá velho e entulho têm destino certo",
          text: "Não deixe móvel velho na calçada em dia de chuva: a enxurrada arrasta para o canal. Peça a coleta de volumosos pelo WhatsApp em 1 minuto!",
          audioDuration: "22s"
        },
        {
          id: "mc-3",
          title: "Checagem de 2 minutos salva os móveis",
          text: "Olhar a boca do bueiro antes da chuva e tirar folhas acumuladas evita que a água suba até a porta. Chame um vizinho para apoiar seu ponto!",
          audioDuration: "27s"
        }
      ],
      attendanceTimesHours: [38, 24, 19],
      chatSession: {
        step: "menu",
        draft: {}
      },
      chatMessages: [
        {
          id: "m-1",
          sender: "bot",
          text: "Olá! Eu sou o Guardião do Ponto (São Luís – MA). Aqui você cuida dos pontos críticos do bairro sem baixar outro aplicativo. Escolha uma opção abaixo ou digite o que precisa:",
          createdAt: hoursAgo(3),
          quickReplies: [
            "1. Cadastrar morador",
            "2. Marcar ponto crítico",
            "3. Registrar checagem",
            "4. Alagou aqui!",
            "5. Pedir coleta de volumosos"
          ]
        }
      ]
    };
  }

  Guardiao.seed = {
    buildSeedState: buildSeedState
  };
})(window);
