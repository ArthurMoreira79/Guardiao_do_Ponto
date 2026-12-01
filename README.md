# Guardião do Ponto — Protótipo Interativo (Etapa 4 · Design Thinking)

Protótipo funcional desenvolvido com **HTML, CSS e JavaScript puro** a partir do documento de Design Thinking do projeto **Guardião do Ponto** (etapas 1 a 3.3.2), rodando integralmente no `localStorage` do navegador (sem backend ou infraestrutura).

## Identidade visual

A marca parte do **azulejo do Centro Histórico de São Luís**: um azulejo em SVG é o logo e forma a faixa sob o cabeçalho.

- **Cores:** Maré `#0E2A47`, Cobalto `#2447A8`, Azulejo claro `#DCE5F5` e Cal `#EEF2F7`. Verde, amarelo e vermelho ficam reservados ao status dos pontos (Cartão 06).
- **Tipografia:** [Archivo](https://fonts.google.com/specimen/Archivo) expandida nos títulos e [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible) no texto, uma fonte pensada para baixa visão (persona *Dona Raimunda*).
- **Responsivo:** no celular, navegação inferior fixa, modais como folha inferior, painel do gestor em cartões e alvos de toque de no mínimo 44 px.

## Como executar

- **Modo direto:** abra o arquivo `index.html` no navegador (funciona via `file://` sem precisar de servidor).
- **Ou com servidor estático local:** `python -m http.server 8000` e acesse `http://localhost:8000`.

## Organização dos arquivos (baixo acoplamento)

- `index.html` — Estrutura semântica do app, ícones SVG e carregamento ordenado dos módulos.
- `assets/` — Azulejo do logo (`azulejo.svg`) e da faixa do cabeçalho (`azulejo-band.svg`).
- `css/`
  - `tokens.css` — Paleta, tipografia, espaçamentos, raios e sombras.
  - `base.css` — Reset, tipografia, acessibilidade e utilitários.
  - `layout.css` — Shell responsivo (mobile first), cabeçalho, navegação e grids.
  - `components.css` — Cartões, mapa colaborativo, simulador do WhatsApp, tabelas e modais.
- `js/`
  - `state/seed.js` — Dados iniciais realistas de São Luís – MA e das personas (*Dona Raimunda*, *Seu Carlos*, *Ana*).
  - `state/storage.js` — Persistência em `localStorage` (`guardiao_do_ponto_state_v1`) com padrão pub/sub.
  - `services/geo.js` — Cálculo de distância em metros (detecção de duplicidade `< 30 m`).
  - `services/domain.js` — Regras de negócio desacopladas do DOM (adoção, checagem, alertas, atendimento, coleta, mutirões e ranking).
  - `services/chatbot.js` — Máquina de estados do chatbot no WhatsApp.
  - `ui/` — Camada de interface dividida por visão (`mapView.js`, `chatView.js`, `managerView.js`, `communityView.js` e `helpers.js`).
  - `main.js` — Inicialização, troca de persona, troca de abas e eventos globais.

## Cobertura das User Stories (Cartões 01 a 12)

- **01 · Cadastro pelo WhatsApp:** consentimento LGPD, coleta de nome/bairro/rua em até 4 mensagens e simulação de áudio.
- **02 · Marcar ponto crítico:** foto (upload ou exemplo), tipo (`bueiro`, `canal`, `esquina`, `terreno`) e aviso de duplicidade a menos de `30 m`.
- **03 · Adotar um ponto:** 1 guardião principal, até 5 apoiadores, destaque para pontos sem guardião, convite WhatsApp e transferência.
- **04 · Alerta de chuva com checagem:** simulação de chuva forte verificando pontos não checados nos últimos 7 dias.
- **05 · Registrar checagem:** escolha entre `limpo`, `entulho` ou `entupido` com foto e atualização imediata.
- **06 · Status público do ponto:** cores Verde/Amarelo/Vermelho, histórico de fotos de antes/depois e aviso ao guardião quando atendido.
- **07 · Painel do gestor:** filtros por bairro/status/tipo, ordenação por recorrência, KPIs do piloto e ação *Marcar como atendido* para perfil autorizado (*Ana*).
- **08 · Avisar "alagou aqui":** comando curto `"alagou"` com aviso às ruas abaixo, painel da Defesa Civil e proteção contra repetição em menos de 30 min.
- **09 · Pedir coleta de lixo volumoso:** solicitação com foto no chatbot e agendamento de data no painel.
- **10 · Organizar mutirão:** criação por liderança, confirmação de presença e conclusão com foto de "depois".
- **11 · Ranking "Bairro Mais Preparado":** pontuação por rua + selo de guardião após 4 checagens seguidas.
- **12 · Microconteúdos ambientais:** dicas curtas com simulação de áudio e opção de parar de receber.

## Equipe

| Integrante | GitHub |
| --- | --- |
| Arthur | [@ArthurMoreira79](https://github.com/ArthurMoreira79) |
| Filipe | [@FiliPGms](https://github.com/FiliPGms) |
| Pedro | [@Pedrwsnk](https://github.com/Pedrwsnk) |
| Pablo | [@pablo891](https://github.com/pablo891) |

## Créditos

O protótipo interativo original foi desenvolvido por **Filipe** ([@FiliPGms](https://github.com/FiliPGms)) no repositório [FiliPGms/Guardiao_do_Ponto](https://github.com/FiliPGms/Guardiao_do_Ponto). Esta versão parte dele e acrescenta a nova identidade visual e o layout responsivo.

## Licença

Distribuído sob a licença MIT. Veja [`LICENSE`](LICENSE).
