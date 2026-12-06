# Plano Mestre de Evolução — Dragon Ball Z: Ultimate Saiyajin

Documento mestre consolidado de arquitetura, campanha, auditoria técnica e roadmap (**V16 a V21+**), preservando integralmente a base existente, a compatibilidade de salvamentos antigos (`CURRENT_SAVE_VERSION = 7` com migrações de v1–v6) e a continuidade com **Dragon Ball Z Kai: Capítulos Finais** e a **1ª Temporada da Fanfic (Episódios 1–80)**.

---

## 1. Status Auditado: Implementado (V1–V16) vs. Planejado (V17–V21+)

| Sistema | Estado Real no Código | Observação Técnica |
|---|---|---|
| Motor Canvas 2D & Ciclo de Dia | **Implementado** | Exploração livre, combate em tempo real, iluminação `Manhã → Tarde → Entardecer → Noite`, clima e câmera cinematográfica. |
| 11 Regiões & 10 Interiores | **Implementado** | Escola Estrela Laranja (`esc_predio`, `esc_ginasio`), Cidade Satã, Casa dos Son (`res_casa1`), Bastidores (`trn_arch1`), Nave de Babidi (`bab_nave`) e mais. |
| Combate, Guarda Perfeita & Z-Vanish | **Implementado** | Combos, cancelamentos, flash estilo anime no Z-Vanish, quebra-guarda, voo tático, IA agressiva, equilíbrio de duração de batalhas (HP escalado em lutas reais, fase de pressão aos 50% de HP nos chefes e contra-impulso evasivo contra stunlock) e combates em equipe (`1v1`, `2v1`, `2v2`, `3v1`, `1v2`). |
| Cronologia de Transformações (T1 & T2) | **Implementado (V16 / V16.4)** | **T1 (1–80):** Oozaru (Cap. 25) → SSJ (Cap. 27 / T1 Ep. 76) → SSJ2 (Cap. 29) → SSJ3 (Cap. 47) → Divino Cósmico (Cap. 60). **Marcos Oficiais da 2ª Temporada:** Oozaru Controlado (**Ep. 88**) → **Ikari** (**Ep. 98**, cabelo preto, olhos dourados e aura verde-dourada) → Super Saiyajin (**Ep. 105**) → Super Saiyajin 2 (**Ep. 133**, aura dourada com relâmpagos azuis e instabilidade inicial). |
| Maestria das Transformações (3 Níveis) | **Implementado (V16.1 / V16.4)** | Evolução por treino e combate (**Despertar → Controle → Maestria**) incluindo a forma **Ikari** (`Impulso Primordial`), reduzindo gasto/instabilidade de Ki, acelerando a transformação e liberando técnica própria (`[5]`/`T5`). |
| Animações de Transformação & Cutscenes | **Implementado (V16)** | Buildup com tremor, pilar de Ki e explosão de choque; cutscenes em duas etapas (`animating → dialogue`) e ritmo de leitura escalado. |
| Campanha Principal & Continuação Automática | **Implementado (V16 / V16.4)** | 61 capítulos da 1ª Temporada ligados automaticamente à **2ª Temporada (Ep. 81–135)** via `storyContinuation`, eliminando a parada após o Ep. 61. |
| Roteiros & Jogabilidade da 1ª Temporada (Ep. 1–80) | **Implementado (V16.3)** | Todos os **80/80 episódios jogáveis** (`SEASON1_EPISODES`) com títulos únicos, objetivos, locais, falas próprias (`sceneBeats`), integração aos 61 capítulos e 9 Missões Especiais, além de combates e atividades dedicadas para os **19 episódios extras além dos 61 capítulos**. |
| 2ª Temporada · Daima & Prep. Deuses (Ep. 81–105) | **Implementado (V16.2 / V16.4)** | 25 episódios jogáveis em 5 arcos (`SEASON2_EPISODES`): **Dragon Ball Daima (Ep. 81–100)** com roteiros completos multi-cena nos **Ep. 81–95** (além do marco **Ep. 88 Oozaru Controlado** e **Ep. 98 Ikari**) e **Preparação Batalha dos Deuses (Ep. 101–105)** com roteiros completos nos **Ep. 101–105** (**Ep. 105 Super Saiyajin**). |
| 2ª Temporada Cont. · Batalha dos Deuses & Golden Freeza (Ep. 106–135) | **Implementado (V16.3 / V16.4)** | **30 episódios jogáveis** (`SEASON3_EPISODES`) em 2 arcos: **Saga Batalha dos Deuses (Ep. 106–120)** (todos com 5 cenas) e **Saga Golden Freeza (Ep. 121–135)** (todos com roteiros completos em 5 cenas, marco **SSJ2 instável no Ep. 133** e fechamento jogável no Ep. 135), separados das sagas planejadas (**Ep. 136+**). |
| Galeria de Cutscenes & Replay | **Implementado (V16.3)** | Aba dedicada **Galeria & Cenas** no Menu para reassistir introduções, pós-lutas, cenas de batalha e roteiros das Temporadas 1 (1–80), 2 (81–105) e 3 (106–135), além de jogar ou rejogar todos os capítulos e episódios. |
| Árvore de Habilidades & Bestiário | **Implementado** | Grafo ramificado com custos/pré-requisitos e aba de Bestiário com contagem individual (`defeatedEnemies`) e dicas de fraqueza. |
| Escola Jogável, Suspeita & Atividades | **Implementado (Base)** | Aulas jogáveis (`class_quiz`, `math_quiz`, `pe_run`, `baseball_hit`), contenção de Ki, observação furtiva, rastreamento de Ki, máquina de soco e controle Oozaru. |
| Salvamentos (`CURRENT_SAVE_VERSION = 7`) | **Implementado (V16.3)** | Slots manuais/automáticos preservando versão 7 e migração automática de saves v1–v6 (incluindo Oozaru para quem já passou o Cap. 25, `unlock_ultimate → divino_cosmico`, `completedSeason2EpisodeIds` e `completedSeason3EpisodeIds`). |
| Controles Mobile | **Implementado (Ajustes V20)** | Botões virtuais funcionais; personalização individual de tamanho, opacidade e háptico planejada na V20. |
| Disciplinas Extras, Intervalos & Patrulhas | **Planejado (V17)** | Literatura/Ciências/História, eventos de intervalo, consequências acima de 70% de suspeita e testemunhas em treino secreto. |
| Combate Avançado (Ordens, Beam Struggle) | **Planejado (V18)** | Ordens táticas para aliados, ataque combinado em equipe, choque de feixes interativo e crateras/destruição de cenário. |
| Mundo Expandido & Pós-Jogo | **Planejado (V19)** | Passos por tipo de piso, sons individuais por transformação, viagem rápida por descoberta e missões pós-Cap. 61. |
| Árvore Evolutiva de Transformações | **Planejado (V21+)** | Expansão futura das 6 formas da Temporada 1 para ramos evolutivos (Oozaru/Ikari, SSJ Grades/Full Power, Caminho Divino e linhagem exclusiva de Felipe). |

---

## 2. Fundação Narrativa & Cronologia Corrigida (V16 — Concluída)

### Ordem Cronológica Única das Transformações de Felipe
1. **Forma Normal (`base`)** — Nível 1 (controle de suspeita e conservação de Ki).
2. **Oozaru Controlado (`oozaru`)** — **Capítulo 25** (`ep_25_primeiras_batalhas`, bastidores contra Vegeta) ou **Missão Especial: Controle Lunar Oozaru** (`unlock_oozaru`), antes de SSJ e SSJ2.
3. **Super Saiyajin (`ssj`)** — **Capítulo 27** (`ep_27_felipe_vs_rokan`) unificado ao **Evento Canônico da 1ª Temporada · Episódio 76** (`mission_ep76_despertar_ssj`), mantendo o marco narrativo do Ep. 76 sem duplicar ou contradizer o desbloqueio.
4. **Super Saiyajin 2 (`ssj2`)** — **Capítulo 29** (`ep_29_felipe_vs_dabura`), despertado no duelo em 3 estágios contra Dabura antes do desmaio pós-vitória.
5. **Super Saiyajin 3 (`ssj3`)** — **Capítulo 47** (`ep_47_choque_super_boo`), durante a ruptura dimensional na Sala do Tempo ao lado de Gotenks.
6. **Divino Cósmico (`divino_cosmico`)** — **Capítulo 60** (`ep_60_derrota_kid_boo`), no clímax no Planeta dos Senhores Kaioh.

---

## 3. Roadmap Oficial de Evolução (V16 a V21+)

### V16 / V16.1 — Fundação Narrativa & Estabilização Técnica (Concluída)
- Correção cronológica `Oozaru (25) → SSJ (27 / T1 Ep. 76) → SSJ2 (29) → SSJ3 (47) → Divino Cósmico (60)`.
- Reconstrução dos **80 roteiros individuais** da 1ª Temporada (`SEASON1_EPISODES`) ligados aos 61 capítulos e às 9 Missões Especiais.
- Galeria dedicada de Cutscenes, roteiros e capítulos rejogáveis (`Galeria & Cenas`).
- Preservação de `CURRENT_SAVE_VERSION = 7` com migrações reforçadas de saves v1–v6, sincronização integral do `README.md` e suíte automatizada `tests/v16_1.test.ts` validando as 6 formas, 61 capítulos, 80 episódios, galeria/replay e 9 missões especiais.

### V16.2 / V16.4 — 2ª Temporada · Parte 1: Dragon Ball Daima & Preparação (Ep. 81–105) (Concluída)
- Alinhamento dos **25 episódios jogáveis (Ep. 81–105)** em **5 arcos** preservando integralmente os 80 episódios da 1ª Temporada, os 61 capítulos da campanha, a ordem das 6 transformações e `CURRENT_SAVE_VERSION = 7` (`completedSeason2EpisodeIds`):
  - **Arco 1 — Daima · Início da Jornada (Ep. 81–85):** Descoberta da energia interdimensional, plano de Gomah, encontro com Glorio, travessia no Reino Demoníaco e chegada de Panzy (roteiros multi-cena completos).
  - **Arco 2 — Daima · Os Guardiões Tamagami (Ep. 86–90):** Explicação das Esferas Demoníacas, primeiro teste contra o Tamagami, segredos de Glorio, emboscada no Segundo Mundo e leitura de defesa do guardião (roteiros multi-cena completos).
  - **Arco 3 — Daima · Segredos e Majins (Ep. 91–95):** Terceiro Mundo, verdade sobre as Esferas, plano de Arinsu e estreia de Majin Kuu e Majin Duu (roteiros multi-cena completos).
  - **Arco 4 — Daima · Batalha Final do Reino (Ep. 96–100):** Segredo de Neva, invasão à fortaleza com Degesu, Terceira Esfera, batalha decisiva contra Gomah e nova paz entre os mundos.
  - **Arco 5 — Preparação para Batalha dos Deuses (Ep. 101–105):** Retorno à Terra, sonho do Deus da Destruição, treinamento com Senhor Kaioh, chegada dos visitantes, invocação de Shenlong e festa antes da tempestade (roteiros multi-cena completos).
- Novos personagens no elenco, retratos SVG, sprites Canvas 2D e Bestiário: `glorio`, `panzy`, `gomah`, `tamagami`, `arinsu`, `majin_kuu`, `majin_duu`, `neva`, `degesu`, `soldado_demonio`, `android18`, `sr_kaioh` e `shenlong`.

### V16.3 / V16.4 — Continuação Pós-Cap. 61, 2ª Temporada (Ep. 81–135), Transformações & Duração de Batalha (Concluída)
- **Avanço Contínuo após o Cap. 61:** `storyContinuation.ts` conecta o término do Capítulo 61 diretamente aos **Ep. 81–105** e **Ep. 106–135**, diferenciando episódios implementados no jogo (`Ep. 1–135`) dos episódios de expansão planejados (`Ep. 136+`).
- **Progressão Oficial de Transformações de Felipe na 2ª Temporada:**
  - **Ep. 88 (Daima):** **Oozaru Controlado** (`unlock_oozaru`)
  - **Ep. 98 (Daima):** **Ikari** (`unlock_ikari`) — forma ancestral mantendo cabelo preto, olhos dourados e aura verde-dourada (`Impulso Primordial`)
  - **Ep. 105 (Prep. Deuses):** **Super Saiyajin** (`unlock_ssj`)
  - **Ep. 133 (Golden Freeza):** **Super Saiyajin 2** (`unlock_ssj2`) — aura dourada com relâmpagos azuis e controle inicial instável
- **Roteiros em 5 Cenas na Saga Golden Freeza (Ep. 121–135):** Implementação integral de *O retorno de um antigo inimigo* (Ep. 121) até *O fim de Golden Freeza* (Ep. 135), somando-se aos Ep. 106–120 (Batalha dos Deuses).
- **Reequilíbrio de Duração das Batalhas:** Multiplicadores reais de combate para chefes/equipes no `GameEngine`, fase de pressão aos 50% de HP nos chefes e contra-impulso evasivo após 5 acertos seguidos sem bloqueio.
- **80/80 Episódios Jogáveis da 1ª Temporada:** Os **19 episódios além dos 61 capítulos** (incluindo episódios escolares, treinamentos e clímax divididos como Ep. 27, 29–33, 41, 43–44, 54–55, 60, 70–75, 77–80) possuem batalhas/minigames próprios e lançamento direto pelo menu de Missões e pela Galeria & Cenas.

### V17 — Escola Viva & Vida Cotidiana (Prioridade Alta)
- Disciplinas jogáveis extras: **Literatura, Ciências e História Mundial**.
- Intervalos com eventos aleatórios no pátio, conversas dinâmicas com Erasa, Sharpener, Videl e Gohan, além de missões de entrega de trabalhos e materiais escolares.
- Consequências narrativas e alertas reais para **Suspeita acima de 70%**.
- Patrulhas e testemunhas durante treinos secretos fora da escola e novas atividades na Casa dos Son dentro do ciclo `Manhã → Intervalo → Tarde → Treino`.

### V18 — Combate Avançado (Prioridade Alta)
- Comandos táticos para aliados em equipe (`Pressionar`, `Proteger`, `Recarregar Ki`).
- Medidor de equipe e ataques combinados sincronizados.
- **Beam Struggle** interativo quando Felipe e um chefe dispararem feixes simultaneamente.
- Crateras persistentes, destruição de rochas/pilares na arena, IA específica por chefe, animações de entrada/vitória em equipe e calibração entre dificuldades.

### V19 — Mundo Expandido & Imersão (Prioridade Média)
- Efeitos sonoros exclusivos para cada transformação e sons de passos distintos por piso (madeira, tatame, rocha alienígena).
- Mapa-múndi com pontos de interesse interativos e viagem rápida progressiva por exploração.
- Missões secundárias dinâmicas pós-Capítulo 61 (Bulma, Mr. Satan, Kuririn, Goten e Trunks) e desafios especiais de pós-jogo.

### V20 — Polimento, Acessibilidade & Desempenho (Prioridade Média)
- Ajuste de tamanho e opacidade individual dos botões mobile, além de feedback háptico opcional.
- Tutoriais contextuais não intrusivos e otimizações de renderização no Canvas 2D.
- Bateria completa de testes de colisão, câmera, interiores, transições e telas menores.

### V21+ — Próximas Sagas Planejadas (Ep. 136 em diante) & Árvore Evolutiva de Transformações
- Continuação cronológica pós-Episódio 135 (`PLANNED_FUTURE_SAGAS`):
  1. **Torneio do Universo 6** *(Ep. 136 em diante · Pendente)* — Competição entre os Universos 6 e 7 contra Hit, Cabba, Frost e Magetta.
  2. **Saga Goku Black** *(Depois · Pendente)* — Fenda temporal do futuro ao lado de Trunks contra Goku Black e Zamasu.
  3. **Torneio do Poder** *(Depois · Pendente)* — Batalha de sobrevivência entre universos no Reino do Vazio.
  4. **Conteúdos Posteriores (Broly & Super Hero)** *(Depois · A planejar)* — Eventos posteriores da linha Dragon Ball Super.
- Evolução da aba **Transformações** para uma **Árvore Ramificada** (mantendo as 6 formas da 1ª Temporada intactas durante o arco inicial) com seletor de ciclo rápido na tecla `[T]`:
  - **Ramo Primitivo:** `Saiyajin Base → Oozaru → Ikari → Ikari Super Saiyajin`
  - **Ramo Super Saiyajin:** `Saiyajin Base → Super Saiyajin → Grade 2 / Grade 3 / Full Power / SSJ2 → SSJ3`
  - **Ramo Caminho Divino:** `Saiyajin Base → Super Saiyajin Deus → Super Saiyajin Blue → Blue Evolution`
  - **Caminho Exclusivo do Felipe:** `Divino Cósmico → Divino Cósmico 2 / Primitivo Supremo`


