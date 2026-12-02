const ENERGIA_ATAQUE_COMUM = 30;
const ENERGIA_ATAQUE_PESADO = 50;
const HABILIDADES = {
  queimadura: {
    nome: "Golpe Ardente", pontos: 10, energia: 15, cooldown: 3,
    dot: { dano: 10, turnos: 3 },
    desc: "Ataque normal + 10 de dano por turno durante 3 turnos."
  },
  espelho: {
    nome: "Espelho", pontos: 15, energia: 25, cooldown: 4,
    refletir: true,
    desc: "O próximo ataque do inimigo é devolvido contra ele. Fica guardado até ser usado."
  },
  paralisia: {
    nome: "Paralisia", pontos: 20, energia: 35, cooldown: 6,
    atordoar: 2,
    desc: "O inimigo perde os próximos 2 turnos."
  }
};
HABILIDADES.adaptar = {
  nome: "ADAPTAR", exclusivo: 493, pontos: 99, energia: 30, cooldown: 6,
  fx: { adaptar: 6 },
  desc: "EXCLUSIVA DO ARCEUS. Por 5 turnos: NÃO leva dano nenhum (imune; só quem está em MEGA consegue feri-lo, com 10% do dano) e TODOS os ataques dele são super eficazes (2×, ignorando resistência e imunidade) e causam +25% de dano. Enquanto dura, ele fica sem tipo (???) e a raridade aparece como ???."
};
HABILIDADES.transforma = {
  nome: "Trasforma", exclusivo: 132, soSolo: true, pontos: 99, energia: 30, cooldown: 0,
  fx: { transforma: 7 },
  desc: "EXCLUSIVA DO DITTO. Escolha um dos últimos 10 Pokémon que ele enfrentou (deu pelo menos 1 ataque) e vire ele por 6 turnos: copia a forma (visual, tipo e força base) e a habilidade. Só o level não é copiado."
};
const EXCLUSIVAS_ESPECIE = { 132: "transforma", 493: "adaptar" };
const ORDEM_HABILIDADES = []; // nenhuma habilidade é mais desbloqueada com pontos de UP


Object.assign(HABILIDADES, {"golpeForte": {"nome": "Golpe Forte", "pontos": 8, "energia": 15, "cooldown": 2, "fx": {"dano": 1.8}, "desc": "Um golpe com 1,8× o dano de um ataque normal."}, "golpeDuplo": {"nome": "Golpe Duplo", "pontos": 10, "energia": 20, "cooldown": 3, "fx": {"dano": 0.9, "hits": 2}, "desc": "Acerta 2 vezes, cada uma com 0,9× do dano normal."}, "golpeTriplo": {"nome": "Golpe Triplo", "pontos": 14, "energia": 28, "cooldown": 4, "fx": {"dano": 0.75, "hits": 3}, "desc": "Acerta 3 vezes, cada uma com 0,75× do dano normal."}, "rajada": {"nome": "Rajada", "pontos": 20, "energia": 38, "cooldown": 5, "fx": {"dano": 0.5, "hits": 5}, "desc": "Acerta 5 vezes, cada uma com metade do dano normal."}, "golpeCritico": {"nome": "Golpe Crítico", "pontos": 12, "energia": 18, "cooldown": 3, "fx": {"dano": 1.1, "crit": 0.6}, "desc": "60% de chance de causar o dobro de dano."}, "execucao": {"nome": "Execução", "pontos": 18, "energia": 25, "cooldown": 4, "fx": {"dano": 1, "exec": {"abaixo": 0.3, "mult": 3}}, "desc": "Dano triplo se o inimigo estiver com menos de 30% de vida."}, "certeiro": {"nome": "Golpe Certeiro", "pontos": 10, "energia": 20, "cooldown": 3, "fx": {"dano": 1.2, "ignoraResist": true}, "desc": "Ignora a resistência de tipo do inimigo (nunca fica 'pouco eficaz')."}, "perfurante": {"nome": "Garra Perfurante", "pontos": 16, "energia": 22, "cooldown": 3, "fx": {"dano": 1.3, "perfura": true}, "desc": "Ignora escudo, defesa e esquiva ativos do inimigo."}, "golpeSeco": {"nome": "Golpe Seco", "pontos": 12, "energia": 15, "cooldown": 3, "fx": {"fixoForca": 0.6}, "desc": "Dano fixo de 60% da sua força. Ignora tipo e defesa especial."}, "mordidaVital": {"nome": "Mordida Vital", "pontos": 22, "energia": 30, "cooldown": 5, "fx": {"pctMax": 0.12}, "desc": "Tira 12% da vida MÁXIMA do inimigo. Ignora tipo e defesa especial."}, "esmagar": {"nome": "Esmagar", "pontos": 25, "energia": 30, "cooldown": 5, "fx": {"pctAtual": 0.18}, "desc": "Tira 18% da vida ATUAL do inimigo. Ignora tipo e defesa especial."}, "vinganca": {"nome": "Vingança", "pontos": 18, "energia": 25, "cooldown": 4, "fx": {"dano": 1, "vinganca": 2}, "desc": "Quanto menos vida você tem, mais forte: até 3× o dano com vida quase zerada."}, "explosao": {"nome": "Explosão de Energia", "pontos": 24, "energia": 20, "cooldown": 5, "fx": {"dano": 1, "explosao": 0.6}, "desc": "Gasta TODA a energia que sobrar: +0,6 de dano por ponto de energia (o bônus é limitado a 30% da vida máxima do alvo)."}, "drenoVida": {"nome": "Dreno de Vida", "pontos": 14, "energia": 25, "cooldown": 4, "fx": {"dano": 1, "drena": 0.5}, "desc": "Ataque normal que cura 50% do dano causado."}, "beijoVampiro": {"nome": "Beijo Vampiro", "pontos": 18, "energia": 20, "cooldown": 4, "fx": {"dano": 0.6, "drena": 1}, "desc": "Ataque fraco que cura 100% do dano causado."}, "sedeSangue": {"nome": "Sede de Sangue", "pontos": 24, "energia": 35, "cooldown": 5, "fx": {"dano": 1.5, "drena": 0.35}, "desc": "1,5× o dano e cura 35% do que causar."}, "investida": {"nome": "Investida Imprudente", "pontos": 12, "energia": 20, "cooldown": 3, "fx": {"dano": 2.4, "recuo": 0.25}, "desc": "2,4× o dano, mas você sofre 25% do dano causado (nunca te derrota)."}, "sacrificio": {"nome": "Sacrifício", "pontos": 20, "energia": 30, "cooldown": 5, "fx": {"dano": 3.6, "recuo": 0.4}, "desc": "3,6× o dano, mas você sofre 40% do dano causado (nunca te derrota)."}, "corteSangrento": {"nome": "Corte Sangrento", "pontos": 16, "energia": 25, "cooldown": 5, "fx": {"dano": 1, "dotPct": {"p": 5, "t": 3}}, "desc": "Ataque normal + sangramento de 5% da vida máxima do inimigo por 3 turnos."}, "toxina": {"nome": "Toxina", "pontos": 18, "energia": 22, "cooldown": 5, "fx": {"dano": 0.5, "dotPct": {"p": 2, "t": 8}}, "desc": "Metade do dano + veneno de 2% da vida máxima por 8 turnos."}, "desarmar": {"nome": "Golpe Desarmante", "pontos": 14, "energia": 22, "cooldown": 4, "fx": {"dano": 1, "fraco": {"p": 30, "t": 3}}, "desc": "Ataque normal. O inimigo causa 30% menos dano nos próximos 3 ataques."}, "desequilibrar": {"nome": "Desequilibrar", "pontos": 14, "energia": 22, "cooldown": 4, "fx": {"dano": 1, "vuln": {"p": 25, "t": 3}}, "desc": "Ataque normal. O inimigo recebe 25% a mais de dano nos próximos 3 golpes."}, "marcaCaca": {"nome": "Marca da Caça", "pontos": 20, "energia": 28, "cooldown": 5, "fx": {"dano": 0.5, "vuln": {"p": 40, "t": 4}}, "desc": "Meio dano. O inimigo recebe 40% a mais de dano nos próximos 4 golpes."}, "areiaOlhos": {"nome": "Areia nos Olhos", "pontos": 12, "energia": 20, "cooldown": 4, "fx": {"dano": 0.4, "errar": {"p": 50, "t": 3}}, "desc": "Pouco dano. Cada um dos próximos 3 ataques do inimigo tem 50% de chance de errar."}, "golpeRevigorante": {"nome": "Golpe Revigorante", "pontos": 14, "energia": 25, "cooldown": 4, "fx": {"dano": 1, "curar": 0.08}, "desc": "Ataque normal e você recupera 8% da vida máxima."}, "intimidar": {"nome": "Intimidar", "pontos": 12, "energia": 20, "cooldown": 5, "fx": {"fraco": {"p": 40, "t": 3}}, "desc": "O inimigo causa 40% menos dano nos próximos 3 ataques."}, "quebraGuarda": {"nome": "Quebra-Guarda", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"vuln": {"p": 40, "t": 3}}, "desc": "O inimigo recebe 40% a mais de dano nos próximos 3 golpes."}, "fumaca": {"nome": "Cortina de Fumaça", "pontos": 16, "energia": 25, "cooldown": 6, "fx": {"errar": {"p": 40, "t": 3}, "esq": {"p": 25, "t": 3}}, "desc": "40% de chance do inimigo errar (3 ataques) e +25% de esquiva para você."}, "esgotar": {"nome": "Esgotar", "pontos": 12, "energia": 25, "cooldown": 5, "fx": {"dano": 1, "drenaEnergiaPct": 50}, "desc": "Um golpe com 1× o dano de um ataque normal e o inimigo perde 50% da energia que tem."}, "roubarEnergia": {"nome": "Roubar Energia", "pontos": 14, "energia": 15, "cooldown": 4, "fx": {"roubaEnergia": 12}, "desc": "Rouba 12% da energia máxima do inimigo (no máximo o que ele tiver) e você fica com até 12% da sua energia máxima."}, "meditacao": {"nome": "Meditação", "pontos": 14, "energia": 30, "cooldown": 6, "fx": {"curar": 0.25}, "desc": "Recupera 25% da vida máxima."}, "descansoRapido": {"nome": "Descanso Rápido", "pontos": 10, "energia": 10, "cooldown": 4, "fx": {"curar": 0.12, "energia": 12}, "desc": "Recupera 12% da vida e 12% da energia máxima."}, "recarga": {"nome": "Recarga", "pontos": 8, "energia": 5, "cooldown": 5, "fx": {"energia": 20}, "desc": "Recupera 20% da energia máxima."}, "regeneracao": {"nome": "Regeneração", "pontos": 16, "energia": 25, "cooldown": 6, "fx": {"regen": {"p": 6, "t": 4}}, "desc": "Recupera 6% da vida máxima no fim de cada um dos próximos 4 turnos."}, "oferenda": {"nome": "Oferenda", "pontos": 14, "energia": 0, "cooldown": 5, "fx": {"custoVida": 0.15, "energia": 25}, "desc": "Paga 15% da vida máxima (não te derrota) e ganha 25% da energia máxima."}, "segundoFolego": {"nome": "Segundo Fôlego", "pontos": 22, "energia": 20, "cooldown": 8, "fx": {"curarBaixo": {"abaixo": 0.35, "pct": 0.4, "senao": 0.08}}, "desc": "Com menos de 35% de vida recupera 40%; senão recupera só 8%."}, "furia": {"nome": "Fúria", "pontos": 12, "energia": 20, "cooldown": 5, "fx": {"atk": {"p": 60, "t": 3}}, "desc": "Seus próximos 3 ataques causam 60% a mais de dano."}, "poseGuerra": {"nome": "Pose de Guerra", "pontos": 16, "energia": 25, "cooldown": 6, "fx": {"atk": {"p": 30, "t": 3}, "def": {"p": 20, "t": 3}}, "desc": "+30% de dano nos próximos 3 ataques e -20% de dano recebido nos próximos 3 golpes."}, "adrenalina": {"nome": "Adrenalina", "pontos": 14, "energia": 15, "cooldown": 6, "fx": {"atk": {"p": 25, "t": 2}, "energia": 10}, "desc": "+25% de dano nos próximos 2 ataques e recupera 10% da energia máxima."}, "muralha": {"nome": "Muralha", "pontos": 12, "energia": 20, "cooldown": 5, "fx": {"def": {"p": 50, "t": 3}}, "desc": "Você recebe 50% menos dano nos próximos 3 golpes."}, "cascoFerro": {"nome": "Casco de Ferro", "pontos": 16, "energia": 25, "cooldown": 6, "fx": {"def": {"p": 30, "t": 5}}, "desc": "Você recebe 30% menos dano nos próximos 5 golpes."}, "escudoEnergia": {"nome": "Escudo de Energia", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"escudo": 0.2}, "desc": "Cria um escudo que absorve dano igual a 20% da sua vida máxima."}, "barreira": {"nome": "Barreira Maciça", "pontos": 22, "energia": 40, "cooldown": 7, "fx": {"escudo": 0.4}, "desc": "Cria um escudo que absorve dano igual a 40% da sua vida máxima."}, "passoLeve": {"nome": "Passo Leve", "pontos": 12, "energia": 20, "cooldown": 5, "fx": {"esq": {"p": 50, "t": 3}}, "desc": "50% de chance de esquivar dos próximos 3 ataques do inimigo."}, "armaduraEspinhosa": {"nome": "Armadura Espinhosa", "pontos": 16, "energia": 20, "cooldown": 5, "fx": {"espinho": {"p": 50, "t": 3}}, "desc": "Nos próximos 3 golpes recebidos, devolve 50% do dano ao inimigo."}, "concentracao": {"nome": "Concentração", "pontos": 12, "energia": 15, "cooldown": 4, "fx": {"atk": {"p": 100, "t": 1}}, "desc": "Seu próximo ataque causa o DOBRO de dano."}, "contraGolpe": {"nome": "Contra-Golpe", "pontos": 18, "energia": 25, "cooldown": 5, "fx": {"dano": 0.8, "def": {"p": 35, "t": 2}}, "desc": "0,8× o dano e -35% de dano recebido nos próximos 2 golpes."}, "dancaLamina": {"nome": "Dança da Lâmina", "pontos": 16, "energia": 25, "cooldown": 6, "fx": {"atk": {"p": 35, "t": 3}, "esq": {"p": 30, "t": 3}}, "desc": "+35% de dano nos próximos 3 ataques e 30% de esquiva nos próximos 3 ataques recebidos."}, "golpeFantasma": {"nome": "Golpe Fantasma", "pontos": 18, "energia": 28, "cooldown": 5, "fx": {"dano": 1.3, "esq": {"p": 40, "t": 2}}, "desc": "1,3× o dano e 40% de esquiva contra os próximos 2 ataques."}, "ataqueTotal": {"nome": "Ataque Total", "pontos": 28, "energia": 45, "cooldown": 7, "fx": {"dano": 2, "vuln": {"p": 20, "t": 2}, "atk": {"p": 20, "t": 2}}, "desc": "2× o dano e +20% de dano nos seus próximos 2 ataques, mas o inimigo também recebe +20% nos próximos 2 golpes."}});
const HABILIDADES_LOJA = ["queimadura", "espelho", "golpeForte", "golpeDuplo", "golpeTriplo", "rajada", "golpeCritico", "execucao", "certeiro", "perfurante", "golpeSeco", "mordidaVital", "esmagar", "vinganca", "explosao", "drenoVida", "beijoVampiro", "sedeSangue", "investida", "sacrificio", "corteSangrento", "toxina", "desarmar", "desequilibrar", "marcaCaca", "areiaOlhos", "golpeRevigorante", "intimidar", "quebraGuarda", "fumaca", "esgotar", "roubarEnergia", "meditacao", "descansoRapido", "recarga", "regeneracao", "oferenda", "segundoFolego", "furia", "poseGuerra", "adrenalina", "muralha", "cascoFerro", "escudoEnergia", "barreira", "passoLeve", "armaduraEspinhosa", "concentracao", "contraGolpe", "dancaLamina", "golpeFantasma", "ataqueTotal"];

const FX_BUFFS = ["atk", "def", "esq", "regen", "espinho", "crit", "extra", "vampiro", "fluxo", "cresc", "teto", "armReativa", "cargaEst", "sobrevive", "defEnergia", "regenEn", "curaTardia"];
const FX_DEBUFFS = ["fraco", "vuln", "errar", "cansaco", "dor", "selo"];
function fxContar(fx, lista, comEscudo) { let n = 0; if (!fx) return 0; lista.forEach((k) => { if (fx[k] && fx[k].t > 0) n++; }); if (comEscudo && fx.escudo > 0) n++; return n; }
const H2 = (nome, pontos, energia, cooldown, fx, desc) => ({ nome, pontos, energia, cooldown, fx, desc });
const NOVAS_HABILIDADES_2 = {
  golpeInaugural: H2("Golpe Inaugural", 12, 20, 4, { dano: 1, cheia: { acima: 0.9, mult: 2.5 } }, "Dano ×2,5 se o inimigo estiver com 90% ou mais da vida."),
  golpeVazio: H2("Golpe no Vazio", 12, 18, 4, { dano: 1, vazio: { abaixo: 0.25, mult: 2.5 } }, "Dano ×2,5 se o inimigo tiver menos de 25% da energia máxima."),
  punicao: H2("Punição", 14, 22, 4, { dano: 1, porEnergiaAlvo: 1 }, "Quanto mais energia o inimigo tem, mais forte o golpe: até 2× o dano."),
  combustivel: H2("Combustível", 14, 22, 4, { dano: 1, porEnergiaPropria: 0.8 }, "Usa a sua energia como força: até +80% de dano com a energia cheia (sem gastá-la)."),
  forcaVital: H2("Força Vital", 14, 22, 4, { dano: 1, forcaVital: 1 }, "Quanto MAIS vida você tem, mais forte: até 2× o dano com a vida cheia."),
  cacadorGigantes: H2("Caçador de Gigantes", 10, 18, 3, { dano: 1, gigante: 0.8 }, "+80% de dano se a vida máxima do inimigo for maior que a sua."),
  retaliacao: H2("Retaliação", 18, 26, 5, { dano: 0.6, eco: { de: "ultRec", mult: 1.2 } }, "Devolve 120% do último golpe que você recebeu (ignora tipo e defesas). Se ainda não levou golpe, causa 0,6× o dano normal."),
  roleta: H2("Roleta", 8, 15, 2, { dano: 1, roleta: [0.4, 2.6] }, "Dano sorteado entre 0,4× e 2,6× o de um ataque normal."),
  pesoCorpo: H2("Peso do Corpo", 16, 25, 4, { pctMaxPropria: 0.07 }, "Dano fixo de 7% da SUA vida máxima. Ignora tipo e defesa especial."),
  feridaAberta: H2("Ferida Aberta", 18, 28, 5, { dano: 0.5, pctFalta: 0.3 }, "0,5× o dano + 30% da vida que o inimigo já perdeu."),
  explorarFraqueza: H2("Explorar Fraqueza", 10, 18, 3, { dano: 1, bonusSuper: 0.8 }, "+80% de dano se o golpe for super eficaz contra o inimigo."),
  contraMare: H2("Contra a Maré", 8, 15, 3, { dano: 1, bonusResist: 1.8 }, "Se o inimigo resistir ao tipo do golpe, o dano é ×1,8 para compensar."),
  oportunista: H2("Oportunista", 12, 20, 3, { dano: 1, sobDebuff: 0.3 }, "+30% de dano para cada efeito negativo ativo no inimigo."),
  estilhacar: H2("Estilhaçar", 16, 24, 4, { dano: 0.8, estilhaca: true }, "0,8× o dano, destrói o escudo do inimigo e o valor dele vira dano extra."),
  segundoImpacto: H2("Segundo Impacto", 16, 25, 5, { dano: 0.8, eco: { de: "ultCaus", mult: 1 } }, "Repete o dano do seu último golpe (ignora tipo e defesas). Sem golpe anterior, causa 0,8× o dano normal."),
  cacadaTriunfal: H2("Caçada Triunfal", 14, 22, 4, { dano: 1.2, abate: { cura: 0.4, energia: 0.4 } }, "1,2× o dano. Se derrotar o inimigo, recupera 40% da vida e 40% da energia."),
  sinergia: H2("Sinergia", 14, 20, 4, { dano: 1, sinergia: 0.25 }, "+25% de dano para cada efeito positivo ativo em você."),
  pulsoRevigorante: H2("Pulso Revigorante", 18, 28, 5, { pctMaxPropria: 0.12, drena: 1 }, "Dano fixo de 12% da sua vida máxima e você cura o mesmo valor."),
  escudoExplosivo: H2("Escudo Explosivo", 18, 25, 5, { dano: 0.4, explodeEscudo: 1.5 }, "0,4× o dano e gasta o seu escudo: ele vira 1,5× em dano extra no inimigo."),
  dissipar: H2("Dissipar", 14, 22, 4, { dano: 0.7, dissipa: true }, "0,7× o dano e remove todos os efeitos positivos do inimigo (escudo, bônus, regeneração...)."),
  rouboBonus: H2("Roubo de Bônus", 20, 30, 6, { rouba: true }, "Rouba os efeitos positivos do inimigo e passa para você."),
  focoMortal: H2("Foco Mortal", 14, 20, 5, { crit: { p: 40, t: 3 } }, "Seus próximos 3 ataques têm 40% de chance de causar o dobro de dano."),
  laminaVenenosa: H2("Lâmina Venenosa", 18, 25, 6, { extra: { p: 4, t: 3 } }, "Seus próximos 3 ataques causam +4% da vida máxima do inimigo como dano extra."),
  laminaVampirica: H2("Lâmina Vampírica", 16, 22, 5, { vampiro: { p: 25, t: 3 } }, "Seus próximos 3 ataques curam 25% do dano causado."),
  fluxoEnergia: H2("Fluxo de Energia", 12, 20, 5, { fluxo: { p: 6, t: 3 } }, "Cada um dos seus próximos 3 ataques devolve 6% da energia máxima."),
  crescendo: H2("Crescendo", 20, 28, 6, { cresc: { p: 12, t: 4, k: 0 } }, "Seus próximos 4 ataques ficam cada vez mais fortes: +12%, +24%, +36% e +48% de dano."),
  armadilhaDor: H2("Armadilha de Dor", 14, 22, 5, { dor: { p: 7, t: 2 } }, "Cada um dos próximos 2 ataques do inimigo custa 7% da vida máxima DELE (nunca o derrota)."),
  maldicaoCansaco: H2("Maldição do Cansaço", 12, 20, 5, { cansaco: { p: 6, t: 3 } }, "Cada um dos próximos 3 ataques do inimigo faz ele perder 6% da energia máxima."),
  peleDura: H2("Pele Dura", 20, 30, 6, { teto: { p: 10, t: 3 } }, "Nos próximos 3 golpes, cada um tira no máximo 10% da sua vida máxima."),
  armaduraReativa: H2("Armadura Reativa", 14, 22, 5, { armReativa: { p: 35, t: 3 } }, "Nos próximos 3 golpes que você receber, 35% do dano vira escudo para você."),
  cargaEstatica: H2("Carga Estática", 10, 15, 4, { cargaEst: { p: 5, t: 3 } }, "Cada um dos próximos 3 golpes que você receber te dá 5% da energia máxima."),
  resistir: H2("Resistir", 22, 30, 8, { sobrevive: { t: 5 } }, "Por 4 turnos, se um golpe fosse te derrotar, você fica com 1 de vida (1 vez só)."),
  seloCura: H2("Selo de Cura", 12, 20, 5, { selo: { t: 4 } }, "Por 4 turnos o inimigo não consegue se curar (habilidades, regeneração e drenos)."),
  fonteEnergia: H2("Fonte de Energia", 14, 15, 6, { regenEn: { p: 5, t: 4 } }, "Recupera 5% da energia máxima no fim de cada um dos próximos 4 turnos."),
  armaduraEnergia: H2("Armadura de Energia", 16, 22, 5, { defEnergia: { t: 3 } }, "Nos próximos 3 golpes você recebe menos dano conforme a sua energia: até -60% com a energia cheia."),
  sementeCura: H2("Semente Curativa", 14, 20, 6, { curaTardia: { p: 35, t: 3 } }, "Daqui a 2 turnos você recupera 35% da vida máxima."),
  transmutacao: H2("Transmutação", 14, 5, 6, { converteEnergia: 0.4 }, "Gasta TODA a energia que sobrar e converte em vida: até 40% da vida máxima (proporcional à energia)."),
  equilibrioVital: H2("Equilíbrio Vital", 26, 40, 9, { equilibraVida: true }, "A porcentagem de vida dos dois vira a média das duas (ninguém morre com isso)."),
  trocaEnergia: H2("Troca de Energia", 12, 10, 6, { trocaEnergia: true }, "Você e o inimigo trocam a porcentagem de energia que cada um tem."),
  purificacao: H2("Purificação", 12, 20, 5, { purifica: true, curar: 0.08 }, "Remove todos os seus efeitos negativos e recupera 8% da vida."),
  transferirMal: H2("Transferir Mal", 16, 22, 5, { transfereDebuff: true }, "Passa todos os seus efeitos negativos para o inimigo."),
  armaduraViva: H2("Armadura Viva", 16, 25, 4, { dano: 0.8, escudoDano: 0.6 }, "0,8× o dano e ganha escudo igual a 60% do dano causado."),
  golpeEnergizante: H2("Golpe Energizante", 12, 22, 4, { dano: 1, energiaPct: 12 }, "Ataque normal e recupera 12% da energia máxima."),
  bencaoVital: H2("Bênção Vital", 16, 30, 6, { curar: 0.15, escudo: 0.1 }, "Recupera 15% da vida e cria um escudo de 10% da vida máxima."),
  corrosao: H2("Corrosão", 16, 24, 5, { dano: 0.6, dotAtual: { p: 6, t: 4 } }, "0,6× o dano + corrói 6% da vida ATUAL do inimigo por 4 turnos."),
  brasaPersistente: H2("Brasa Persistente", 14, 22, 4, { dano: 0.5, dotForca: { p: 35, t: 4 } }, "0,5× o dano + dano contínuo de 35% da sua força por 4 turnos."),
  maldicaoAncestral: H2("Maldição Ancestral", 18, 28, 6, { dotPropria: { p: 4, t: 5 } }, "O inimigo sofre 4% da SUA vida máxima por 5 turnos."),
  prolongar: H2("Prolongar", 12, 15, 5, { prolonga: 2 }, "Todos os seus efeitos positivos ativos duram +2 turnos/golpes."),
  aprofundar: H2("Aprofundar", 10, 15, 4, { aprofunda: 2 }, "Todos os efeitos negativos no inimigo duram +2 turnos/golpes."),
  escudoDuplo: H2("Escudo Duplo", 14, 20, 5, { escudoDobra: true }, "Dobra o seu escudo atual. Sem escudo, cria um de 10% da vida máxima.")
};
Object.assign(HABILIDADES, NOVAS_HABILIDADES_2);
HABILIDADES_LOJA.push(...Object.keys(NOVAS_HABILIDADES_2));
// ===== 150 novas habilidades: 50 de ataque (slot 1), 50 de pressão/controle (slot 2) e 50 de suporte (slot 3) =====
const NOVAS_HABILIDADES_3 = {
  // ATAQUE
  xRelampagoCortante: {"nome": "Relâmpago Cortante", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"dano": 1.4, "crit": 0.35}, "desc": "1,4× o dano, 35% de chance de dano dobrado."},
  xMartelada: {"nome": "Martelada", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dano": 2.1, "recuo": 0.15}, "desc": "2,1× o dano, você sofre 15% do dano causado (nunca te derrota)."},
  xLaminaGemeaVampira: {"nome": "Lâmina Gêmea Vampira", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 0.9, "hits": 2, "drena": 0.25}, "desc": "Acerta 2x, cada uma com 0,9× do dano, cura 25% do dano causado."},
  xCorteSombrio: {"nome": "Corte Sombrio", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dano": 1.2, "crit": 0.5}, "desc": "1,2× o dano, 50% de chance de dano dobrado."},
  xImpactoSismico: {"nome": "Impacto Sísmico", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 1.1, "pctFalta": 0.15}, "desc": "1,1× o dano, +15% da vida que o inimigo já perdeu."},
  xFuriaSelvagem: {"nome": "Fúria Selvagem", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 1.5, "vinganca": 1.5}, "desc": "1,5× o dano, mais forte com pouca vida (até +150%)."},
  xQuebraCranio: {"nome": "Quebra-Crânio", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 1, "cheia": {"acima": 0.8, "mult": 2.2}}, "desc": "Ataque normal, dano ×2,2 se o inimigo tiver 80% ou mais de vida."},
  xTrovaoFinal: {"nome": "Trovão Final", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"dano": 1, "exec": {"abaixo": 0.4, "mult": 2.4}}, "desc": "Ataque normal, dano ×2,4 se o inimigo tiver menos de 40% de vida."},
  xPredadorDeElite: {"nome": "Predador de Elite", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"dano": 1.2, "gigante": 1.2}, "desc": "1,2× o dano, +120% de dano se a vida máxima do inimigo for maior que a sua."},
  xPresaParasita: {"nome": "Presa Parasita", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 1.2, "drena": 0.4}, "desc": "1,2× o dano, cura 40% do dano causado."},
  xChuvaDeEstacas: {"nome": "Chuva de Estacas", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"dano": 0.6, "hits": 4}, "desc": "Acerta 4x, cada uma com 0,6× do dano."},
  xGolpeSismografico: {"nome": "Golpe Sismográfico", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dano": 1, "bonusSuper": 1.2}, "desc": "Ataque normal, +120% se for super eficaz."},
  xBoteVenenoso: {"nome": "Bote Venenoso", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 1.1, "dotPct": {"p": 3, "t": 3}}, "desc": "1,1× o dano. Sangra 3% da vida máxima do inimigo por 3 turnos."},
  xLancaDeGelo: {"nome": "Lança de Gelo", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dano": 1.3, "fraco": {"p": 20, "t": 2}}, "desc": "1,3× o dano. Inimigo causa 20% menos dano nos próximos 2 ataques."},
  xMachadoCarrasco: {"nome": "Machado Carrasco", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"dano": 1.4, "vuln": {"p": 30, "t": 2}}, "desc": "1,4× o dano. Inimigo recebe 30% a mais de dano nos próximos 2 golpes."},
  xDisparoPreciso: {"nome": "Disparo Preciso", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"dano": 1.1, "ignoraResist": true, "crit": 0.25}, "desc": "1,1× o dano, 25% de chance de dano dobrado, ignora resistência de tipo."},
  xRompeMuralha: {"nome": "Rompe-Muralha", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"dano": 1.2, "perfura": true, "pctFalta": 0.1}, "desc": "1,2× o dano, +10% da vida que o inimigo já perdeu, ignora escudo, defesa e esquiva."},
  xMeteoroMenor: {"nome": "Meteoro Menor", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"dano": 2.6, "recuo": 0.3}, "desc": "2,6× o dano, você sofre 30% do dano causado (nunca te derrota)."},
  xGarraVoraz: {"nome": "Garra Voraz", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dano": 1.3, "drena": 0.3}, "desc": "1,3× o dano, cura 30% do dano causado."},
  xGolpeDaSorte: {"nome": "Golpe da Sorte", "pontos": 10, "energia": 20, "cooldown": 4, "fx": {"dano": 1, "roleta": [0.3, 3.2]}, "desc": "Ataque normal, dano sorteado entre 0,3× e 3,2×."},
  xSocoTectonico: {"nome": "Soco Tectônico", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"pctMax": 0.1, "dano": 1.0}, "desc": "Ataque normal, +10% da vida máxima do inimigo em dano."},
  xDilacerar: {"nome": "Dilacerar", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"pctAtual": 0.14, "dano": 0.9}, "desc": "0,9× o dano, +14% da vida atual do inimigo em dano."},
  xFimDaLinha: {"nome": "Fim da Linha", "pontos": 22, "energia": 33, "cooldown": 6, "fx": {"dano": 1.2, "exec": {"abaixo": 0.25, "mult": 3.5}}, "desc": "1,2× o dano, dano ×3,5 se o inimigo tiver menos de 25% de vida."},
  xTriploSilvo: {"nome": "Triplo Silvo", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 0.7, "hits": 3, "drena": 0.15}, "desc": "Acerta 3x, cada uma com 0,7× do dano, cura 15% do dano causado."},
  xFogoCruzado: {"nome": "Fogo Cruzado", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"dano": 0.55, "hits": 5, "crit": 0.2}, "desc": "Acerta 5x, cada uma com 0,55× do dano, 20% de chance de dano dobrado."},
  xChoqueDissolvente: {"nome": "Choque Dissolvente", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 1.1, "porEnergiaAlvo": 1.2}, "desc": "1,1× o dano, até +120% de dano conforme a energia do inimigo."},
  xPressaoTotal: {"nome": "Pressão Total", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 1, "porEnergiaPropria": 1.2}, "desc": "Ataque normal, até +120% de dano conforme a sua energia."},
  xUltimoSuspiro: {"nome": "Último Suspiro", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"dano": 1.2, "vinganca": 2.5}, "desc": "1,2× o dano, mais forte com pouca vida (até +250%)."},
  xGolpeVigoroso: {"nome": "Golpe Vigoroso", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dano": 1, "forcaVital": 1.5}, "desc": "Ataque normal, mais forte com muita vida (até +150%)."},
  xVeredito: {"nome": "Veredito", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"dano": 1.2, "sobDebuff": 0.45}, "desc": "1,2× o dano, +45% por efeito negativo no inimigo."},
  xRessonancia: {"nome": "Ressonância", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 1, "sinergia": 0.4}, "desc": "Ataque normal, +40% por efeito positivo em você."},
  xImpulsoHeroico: {"nome": "Impulso Heroico", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dano": 1.3, "energiaPct": 15}, "desc": "1,3× o dano, recupera 15% da energia máxima."},
  xGolpeEscudeiro: {"nome": "Golpe Escudeiro", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 0.9, "escudoDano": 0.5}, "desc": "0,9× o dano, ganha escudo de 50% do dano causado."},
  xCeifador: {"nome": "Ceifador", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"dano": 1.3, "abate": {"cura": 0.5, "energia": 0.5}}, "desc": "1,3× o dano, se derrotar o inimigo, recupera 50% da vida e 50% da energia."},
  xChicoteIgneo: {"nome": "Chicote Ígneo", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dano": 1.2, "dotPct": {"p": 4, "t": 2}}, "desc": "1,2× o dano. Sangra 4% da vida máxima do inimigo por 2 turnos."},
  xMordidaCongelante: {"nome": "Mordida Congelante", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 1.3, "errar": {"p": 25, "t": 2}}, "desc": "1,3× o dano. Inimigo erra 25% dos ataques por 2 ataques."},
  xGolpeCorrosivo: {"nome": "Golpe Corrosivo", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"dano": 1.1, "dotAtual": {"p": 5, "t": 3}}, "desc": "1,1× o dano. Corrói 5% da vida atual do inimigo por 3 turnos."},
  xBrasaRancorosa: {"nome": "Brasa Rancorosa", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 1, "dotForca": {"p": 30, "t": 3}}, "desc": "Ataque normal. Dano contínuo de 30% da sua força por 3 turnos."},
  xCargaFeroz: {"nome": "Carga Feroz", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"dano": 1.8, "recuo": 0.2, "crit": 0.15}, "desc": "1,8× o dano, 15% de chance de dano dobrado, você sofre 20% do dano causado (nunca te derrota)."},
  xEstilhacoCristalino: {"nome": "Estilhaço Cristalino", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 1.1, "bonusSuper": 0.6, "crit": 0.2}, "desc": "1,1× o dano, 20% de chance de dano dobrado, +60% se for super eficaz."},
  xContraMareBrutal: {"nome": "Contra-Maré Brutal", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"dano": 1.1, "bonusResist": 2.2}, "desc": "1,1× o dano, ×2,2 se o inimigo resistir ao tipo."},
  xPunhoReciclador: {"nome": "Punho Reciclador", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"dano": 1.2, "drena": 0.2, "energiaPct": 8}, "desc": "1,2× o dano, cura 20% do dano causado, recupera 8% da energia máxima."},
  xLaminaDoEclipse: {"nome": "Lâmina do Eclipse", "pontos": 22, "energia": 33, "cooldown": 6, "fx": {"dano": 1.5, "perfura": true, "crit": 0.3}, "desc": "1,5× o dano, 30% de chance de dano dobrado, ignora escudo, defesa e esquiva."},
  xGolpeTitanico: {"nome": "Golpe Titânico", "pontos": 24, "energia": 35, "cooldown": 6, "fx": {"dano": 2.3, "vuln": {"p": 15, "t": 1}}, "desc": "2,3× o dano. Inimigo recebe 15% a mais de dano nos próximos 1 golpes."},
  xRajadaSelvagem: {"nome": "Rajada Selvagem", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"dano": 0.8, "hits": 4, "fraco": {"p": 15, "t": 2}}, "desc": "Acerta 4x, cada uma com 0,8× do dano. Inimigo causa 15% menos dano nos próximos 2 ataques."},
  xPisaoSinistro: {"nome": "Pisão Sinistro", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dano": 1.4, "pctFalta": 0.2}, "desc": "1,4× o dano, +20% da vida que o inimigo já perdeu."},
  xPancadaDoCacador: {"nome": "Pancada do Caçador", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 1.2, "gigante": 0.6, "crit": 0.3}, "desc": "1,2× o dano, 30% de chance de dano dobrado, +60% de dano se a vida máxima do inimigo for maior que a sua."},
  xFulgorMortal: {"nome": "Fulgor Mortal", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"dano": 1.3, "cheia": {"acima": 0.9, "mult": 1.8}, "drena": 0.2}, "desc": "1,3× o dano, dano ×1,8 se o inimigo tiver 90% ou mais de vida, cura 20% do dano causado."},
  xGolpeDourado: {"nome": "Golpe Dourado", "pontos": 26, "energia": 37, "cooldown": 6, "fx": {"dano": 2.0, "drena": 0.3, "energiaPct": 10}, "desc": "2,0× o dano, cura 30% do dano causado, recupera 10% da energia máxima."},
  xApocalipseMenor: {"nome": "Apocalipse Menor", "pontos": 28, "energia": 39, "cooldown": 7, "fx": {"dano": 2.8, "recuo": 0.35, "vuln": {"p": 20, "t": 2}}, "desc": "2,8× o dano, você sofre 35% do dano causado (nunca te derrota). Inimigo recebe 20% a mais de dano nos próximos 2 golpes."},
  // PRESSÃO
  xOlharIntimidador: {"nome": "Olhar Intimidador", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"fraco": {"p": 35, "t": 3}}, "desc": "Inimigo causa 35% menos dano nos próximos 3 ataques."},
  xMarcacaoFatal: {"nome": "Marcação Fatal", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"vuln": {"p": 35, "t": 3}}, "desc": "Inimigo recebe 35% a mais de dano nos próximos 3 golpes."},
  xNevoaDensa: {"nome": "Névoa Densa", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"errar": {"p": 45, "t": 3}}, "desc": "Inimigo erra 45% dos ataques por 3 ataques."},
  xSifaoDeEnergia: {"nome": "Sifão de Energia", "pontos": 10, "energia": 20, "cooldown": 4, "fx": {"drenaEnergiaPct": 40}, "desc": "Inimigo perde 40% da energia que tem."},
  xSaqueVoraz: {"nome": "Saque Voraz", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"roubaEnergia": 30}, "desc": "Rouba 30% da energia do inimigo."},
  xFeridaPsiquica: {"nome": "Ferida Psíquica", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dor": {"p": 9, "t": 2}}, "desc": "Cada um dos próximos 2 ataques do inimigo custa 9% da vida dele."},
  xPesoEsmagador: {"nome": "Peso Esmagador", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"cansaco": {"p": 8, "t": 3}}, "desc": "Cada um dos próximos 3 ataques do inimigo gasta 8% da energia dele."},
  xBloqueioDeCura: {"nome": "Bloqueio de Cura", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"selo": {"t": 5}}, "desc": "Inimigo não consegue se curar por 4 turnos."},
  xQuebraDeMagia: {"nome": "Quebra de Magia", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dano": 0.5, "dissipa": true}, "desc": "0,5× o dano. Remove os efeitos positivos do inimigo."},
  xTormentoProlongado: {"nome": "Tormento Prolongado", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"aprofunda": 3}, "desc": "Efeitos negativos do inimigo duram +3."},
  xContagio: {"nome": "Contágio", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"transfereDebuff": true, "fraco": {"p": 15, "t": 2}}, "desc": "Inimigo causa 15% menos dano nos próximos 2 ataques. Passa seus efeitos negativos para o inimigo."},
  xVenenoLento: {"nome": "Veneno Lento", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dotPct": {"p": 3, "t": 6}}, "desc": "Sangra 3% da vida máxima do inimigo por 6 turnos."},
  xPodridao: {"nome": "Podridão", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dotAtual": {"p": 8, "t": 4}}, "desc": "Corrói 8% da vida atual do inimigo por 4 turnos."},
  xChamaOpressora: {"nome": "Chama Opressora", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dotForca": {"p": 45, "t": 4}}, "desc": "Dano contínuo de 45% da sua força por 4 turnos."},
  xPragaAncestral: {"nome": "Praga Ancestral", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"dotPropria": {"p": 5, "t": 5}}, "desc": "O inimigo sofre 5% da SUA vida máxima por 5 turnos."},
  xTeiaPegajosa: {"nome": "Teia Pegajosa", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"fraco": {"p": 25, "t": 2}, "errar": {"p": 25, "t": 2}}, "desc": "Inimigo causa 25% menos dano nos próximos 2 ataques. Inimigo erra 25% dos ataques por 2 ataques."},
  xRuptura: {"nome": "Ruptura", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"vuln": {"p": 25, "t": 2}, "fraco": {"p": 20, "t": 2}}, "desc": "Inimigo causa 20% menos dano nos próximos 2 ataques. Inimigo recebe 25% a mais de dano nos próximos 2 golpes."},
  xExaustaoTotal: {"nome": "Exaustão Total", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"drenaEnergiaPct": 30, "cansaco": {"p": 5, "t": 3}}, "desc": "Inimigo perde 30% da energia que tem. Cada um dos próximos 3 ataques do inimigo gasta 5% da energia dele."},
  xMaldicaoDupla: {"nome": "Maldição Dupla", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"dor": {"p": 6, "t": 2}, "cansaco": {"p": 5, "t": 2}}, "desc": "Cada um dos próximos 2 ataques do inimigo custa 6% da vida dele. Cada um dos próximos 2 ataques do inimigo gasta 5% da energia dele."},
  xSoproGelido: {"nome": "Sopro Gélido", "pontos": 10, "energia": 20, "cooldown": 4, "fx": {"dano": 0.4, "fraco": {"p": 30, "t": 2}}, "desc": "0,4× o dano. Inimigo causa 30% menos dano nos próximos 2 ataques."},
  xPoSonifero: {"nome": "Pó Sonífero", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"dano": 0.3, "errar": {"p": 40, "t": 2}}, "desc": "0,3× o dano. Inimigo erra 40% dos ataques por 2 ataques."},
  xPancadaFraturante: {"nome": "Pancada Fraturante", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"dano": 0.6, "vuln": {"p": 30, "t": 2}}, "desc": "0,6× o dano. Inimigo recebe 30% a mais de dano nos próximos 2 golpes."},
  xMordidaPeconhenta: {"nome": "Mordida Peçonhenta", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dano": 0.5, "dotPct": {"p": 3, "t": 5}}, "desc": "0,5× o dano. Sangra 3% da vida máxima do inimigo por 5 turnos."},
  xGarraSangrenta: {"nome": "Garra Sangrenta", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 0.6, "dotAtual": {"p": 6, "t": 3}}, "desc": "0,6× o dano. Corrói 6% da vida atual do inimigo por 3 turnos."},
  xFurtoSutil: {"nome": "Furto Sutil", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dano": 0.5, "roubaEnergia": 20}, "desc": "0,5× o dano. Rouba 20% da energia do inimigo."},
  xDrenoMental: {"nome": "Dreno Mental", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"dano": 0.4, "drenaEnergia": 25}, "desc": "0,4× o dano. Inimigo perde 25 de energia."},
  xSilencio: {"nome": "Silêncio", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dano": 0.5, "selo": {"t": 4}}, "desc": "0,5× o dano. Inimigo não consegue se curar por 3 turnos."},
  xDesmantelar: {"nome": "Desmantelar", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"dano": 0.7, "dissipa": true, "fraco": {"p": 15, "t": 2}}, "desc": "0,7× o dano. Inimigo causa 15% menos dano nos próximos 2 ataques. Remove os efeitos positivos do inimigo."},
  xGrilhoesDeDor: {"nome": "Grilhões de Dor", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"dano": 0.4, "dor": {"p": 6, "t": 3}}, "desc": "0,4× o dano. Cada um dos próximos 3 ataques do inimigo custa 6% da vida dele."},
  xAuraOpressiva: {"nome": "Aura Opressiva", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"fraco": {"p": 20, "t": 4}, "cansaco": {"p": 4, "t": 4}}, "desc": "Inimigo causa 20% menos dano nos próximos 4 ataques. Cada um dos próximos 4 ataques do inimigo gasta 4% da energia dele."},
  xOlharHipnotico: {"nome": "Olhar Hipnótico", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"errar": {"p": 35, "t": 4}}, "desc": "Inimigo erra 35% dos ataques por 4 ataques."},
  xSentenca: {"nome": "Sentença", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"vuln": {"p": 45, "t": 2}}, "desc": "Inimigo recebe 45% a mais de dano nos próximos 2 golpes."},
  xVenenoMortal: {"nome": "Veneno Mortal", "pontos": 22, "energia": 33, "cooldown": 6, "fx": {"dotPct": {"p": 2, "t": 10}}, "desc": "Sangra 2% da vida máxima do inimigo por 10 turnos."},
  xFerraoCorrosivo: {"nome": "Ferrão Corrosivo", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 0.5, "dotForca": {"p": 40, "t": 3}}, "desc": "0,5× o dano. Dano contínuo de 40% da sua força por 3 turnos."},
  xMaldicaoRaiz: {"nome": "Maldição Raiz", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"dotPropria": {"p": 3, "t": 7}}, "desc": "O inimigo sofre 3% da SUA vida máxima por 7 turnos."},
  xCercoProlongado: {"nome": "Cerco Prolongado", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"dano": 0.4, "aprofunda": 2, "fraco": {"p": 15, "t": 2}}, "desc": "0,4× o dano. Inimigo causa 15% menos dano nos próximos 2 ataques. Efeitos negativos do inimigo duram +2."},
  xTrocaMaldita: {"nome": "Troca Maldita", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"transfereDebuff": true, "vuln": {"p": 20, "t": 2}}, "desc": "Inimigo recebe 20% a mais de dano nos próximos 2 golpes. Passa seus efeitos negativos para o inimigo."},
  xSaqueador: {"nome": "Saqueador", "pontos": 22, "energia": 33, "cooldown": 6, "fx": {"rouba": true, "drenaEnergia": 10}, "desc": "Inimigo perde 10 de energia. Rouba os efeitos positivos do inimigo."},
  xPesadelo: {"nome": "Pesadelo", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"dor": {"p": 8, "t": 2}, "errar": {"p": 25, "t": 2}}, "desc": "Inimigo erra 25% dos ataques por 2 ataques. Cada um dos próximos 2 ataques do inimigo custa 8% da vida dele."},
  xSombraPesada: {"nome": "Sombra Pesada", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"fraco": {"p": 45, "t": 2}}, "desc": "Inimigo causa 45% menos dano nos próximos 2 ataques."},
  xOndaEsgotante: {"nome": "Onda Esgotante", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"drenaEnergia": 35}, "desc": "Inimigo perde 35 de energia."},
  xInterdicao: {"nome": "Interdição", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"selo": {"t": 6}, "fraco": {"p": 10, "t": 2}}, "desc": "Inimigo causa 10% menos dano nos próximos 2 ataques. Inimigo não consegue se curar por 5 turnos."},
  xEstigma: {"nome": "Estigma", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"dano": 0.6, "vuln": {"p": 20, "t": 3}, "dotPct": {"p": 2, "t": 3}}, "desc": "0,6× o dano. Sangra 2% da vida máxima do inimigo por 3 turnos. Inimigo recebe 20% a mais de dano nos próximos 3 golpes."},
  xNevoaToxica: {"nome": "Névoa Tóxica", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"dano": 0.3, "errar": {"p": 30, "t": 2}, "dotPct": {"p": 2, "t": 4}}, "desc": "0,3× o dano. Sangra 2% da vida máxima do inimigo por 4 turnos. Inimigo erra 30% dos ataques por 2 ataques."},
  xFomeInsaciavel: {"nome": "Fome Insaciável", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"roubaEnergia": 15, "cansaco": {"p": 4, "t": 3}}, "desc": "Rouba 15% da energia do inimigo. Cada um dos próximos 3 ataques do inimigo gasta 4% da energia dele."},
  xTorturaLenta: {"nome": "Tortura Lenta", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"dotAtual": {"p": 4, "t": 6}}, "desc": "Corrói 4% da vida atual do inimigo por 6 turnos."},
  xBrasaMaldita: {"nome": "Brasa Maldita", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"dotForca": {"p": 25, "t": 6}}, "desc": "Dano contínuo de 25% da sua força por 6 turnos."},
  xDecretoSombrio: {"nome": "Decreto Sombrio", "pontos": 24, "energia": 35, "cooldown": 6, "fx": {"vuln": {"p": 30, "t": 3}, "fraco": {"p": 25, "t": 3}}, "desc": "Inimigo causa 25% menos dano nos próximos 3 ataques. Inimigo recebe 30% a mais de dano nos próximos 3 golpes."},
  xEclipseOpressor: {"nome": "Eclipse Opressor", "pontos": 26, "energia": 37, "cooldown": 6, "fx": {"fraco": {"p": 30, "t": 3}, "errar": {"p": 30, "t": 3}, "cansaco": {"p": 4, "t": 3}}, "desc": "Inimigo causa 30% menos dano nos próximos 3 ataques. Inimigo erra 30% dos ataques por 3 ataques. Cada um dos próximos 3 ataques do inimigo gasta 4% da energia dele."},
  xColapsoMental: {"nome": "Colapso Mental", "pontos": 24, "energia": 35, "cooldown": 6, "fx": {"drenaEnergiaPct": 50, "dor": {"p": 5, "t": 2}}, "desc": "Inimigo perde 50% da energia que tem. Cada um dos próximos 2 ataques do inimigo custa 5% da vida dele."},
  // SUPORTE
  xCuraSerena: {"nome": "Cura Serena", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"curar": 0.2}, "desc": "Recupera 20% da vida."},
  xBanhoDeLuz: {"nome": "Banho de Luz", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"curar": 0.35}, "desc": "Recupera 35% da vida."},
  xToqueRestaurador: {"nome": "Toque Restaurador", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"curar": 0.1, "energia": 10}, "desc": "Recupera 10% da vida. Recupera 10% da energia máxima."},
  xFonteDaVida: {"nome": "Fonte da Vida", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"regen": {"p": 5, "t": 6}}, "desc": "Regenera 5% da vida por 6 turnos."},
  xBrisaRevigorante: {"nome": "Brisa Revigorante", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"energia": 30}, "desc": "Recupera 30% da energia máxima."},
  xMareDeEnergia: {"nome": "Maré de Energia", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"regenEn": {"p": 7, "t": 4}}, "desc": "Recupera 7% da energia por 4 turnos."},
  xFuriaCrescente: {"nome": "Fúria Crescente", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"atk": {"p": 45, "t": 3}}, "desc": "+45% de dano nos próximos 3 ataques."},
  xPosturaDeFerro: {"nome": "Postura de Ferro", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"def": {"p": 40, "t": 4}}, "desc": "40% menos dano recebido nos próximos 4 golpes."},
  xVeuDeNevoa: {"nome": "Véu de Névoa", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"esq": {"p": 60, "t": 3}}, "desc": "60% de esquiva nos próximos 3 ataques recebidos."},
  xPeleDeEspinhos: {"nome": "Pele de Espinhos", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"espinho": {"p": 70, "t": 2}}, "desc": "Devolve 70% do dano nos próximos 2 golpes."},
  xEscudoBrilhante: {"nome": "Escudo Brilhante", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"escudo": 0.25}, "desc": "Escudo de 25% da vida máxima."},
  xCupulaSagrada: {"nome": "Cúpula Sagrada", "pontos": 26, "energia": 37, "cooldown": 6, "fx": {"escudo": 0.5}, "desc": "Escudo de 50% da vida máxima."},
  xMiraAgucada: {"nome": "Mira Aguçada", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"crit": {"p": 50, "t": 3}}, "desc": "Próximos 3 ataques: 50% de chance de dano dobrado."},
  xVenenoNasLaminas: {"nome": "Veneno nas Lâminas", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"extra": {"p": 5, "t": 3}}, "desc": "Próximos 3 ataques: +5% da vida máxima do alvo em dano."},
  xSedeCrescente: {"nome": "Sede Crescente", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"vampiro": {"p": 35, "t": 3}}, "desc": "Próximos 3 ataques curam 35% do dano."},
  xRitmoConstante: {"nome": "Ritmo Constante", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"fluxo": {"p": 8, "t": 3}}, "desc": "Próximos 3 ataques devolvem 8% da energia."},
  xEscaladaDePoder: {"nome": "Escalada de Poder", "pontos": 22, "energia": 33, "cooldown": 6, "fx": {"cresc": {"p": 15, "t": 3, "k": 0}}, "desc": "Próximos 3 ataques ficam 15% mais fortes a cada golpe."},
  xCouracaDePedra: {"nome": "Couraça de Pedra", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"teto": {"p": 8, "t": 4}}, "desc": "Próximos 4 golpes tiram no máximo 8% da sua vida máxima."},
  xArmaduraAbsorvente: {"nome": "Armadura Absorvente", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"armReativa": {"p": 45, "t": 3}}, "desc": "Próximos 3 golpes: 45% do dano vira escudo."},
  xParaRaios: {"nome": "Pára-Raios", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"cargaEst": {"p": 7, "t": 4}}, "desc": "Cada um dos próximos 4 golpes recebidos dá 7% de energia."},
  xVontadeDeFerro: {"nome": "Vontade de Ferro", "pontos": 24, "energia": 35, "cooldown": 6, "fx": {"sobrevive": {"t": 4}}, "desc": "Por 3 turnos, um golpe fatal te deixa com 1 de vida (1 vez)."},
  xGuardaEnergetica: {"nome": "Guarda Energética", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"defEnergia": {"t": 4}}, "desc": "Próximos 4 golpes: até -60% de dano com energia cheia."},
  xBrotoDaEsperanca: {"nome": "Broto da Esperança", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"curaTardia": {"p": 45, "t": 3}}, "desc": "Daqui a 2 turnos recupera 45% da vida."},
  xConversaoVital: {"nome": "Conversão Vital", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"converteEnergia": 0.55}, "desc": "Converte toda a energia em até 55% de vida."},
  xLimpezaInterior: {"nome": "Limpeza Interior", "pontos": 12, "energia": 23, "cooldown": 4, "fx": {"purifica": true, "energia": 8}, "desc": "Recupera 8% da energia máxima. Remove seus efeitos negativos."},
  xEcoDePoder: {"nome": "Eco de Poder", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"prolonga": 3}, "desc": "Seus efeitos positivos duram +3."},
  xMuralhaDobrada: {"nome": "Muralha Dobrada", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"escudoDobra": true, "def": {"p": 15, "t": 2}}, "desc": "15% menos dano recebido nos próximos 2 golpes. Dobra o seu escudo (sem escudo, cria um de 10%)."},
  xUltimaChance: {"nome": "Última Chance", "pontos": 22, "energia": 33, "cooldown": 6, "fx": {"curarBaixo": {"abaixo": 0.3, "pct": 0.5, "senao": 0.1}}, "desc": "Com menos de 30% de vida recupera 50%; senão 10%."},
  xPactoDeSangue: {"nome": "Pacto de Sangue", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"custoVida": 0.2, "energia": 35}, "desc": "Paga 20% da vida máxima (não te derrota). Recupera 35% da energia máxima."},
  xDancaDosVentos: {"nome": "Dança dos Ventos", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"esq": {"p": 40, "t": 4}, "atk": {"p": 20, "t": 3}}, "desc": "+20% de dano nos próximos 3 ataques. 40% de esquiva nos próximos 4 ataques recebidos."},
  xPosturaGuerreira: {"nome": "Postura Guerreira", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"atk": {"p": 35, "t": 3}, "def": {"p": 25, "t": 3}}, "desc": "+35% de dano nos próximos 3 ataques. 25% menos dano recebido nos próximos 3 golpes."},
  xBencaoDoGuardiao: {"nome": "Bênção do Guardião", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"curar": 0.12, "def": {"p": 25, "t": 3}}, "desc": "Recupera 12% da vida. 25% menos dano recebido nos próximos 3 golpes."},
  xAuraRevigorante: {"nome": "Aura Revigorante", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"regen": {"p": 4, "t": 4}, "regenEn": {"p": 4, "t": 4}}, "desc": "Regenera 4% da vida por 4 turnos. Recupera 4% da energia por 4 turnos."},
  xEscudoEspinhoso: {"nome": "Escudo Espinhoso", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"escudo": 0.15, "espinho": {"p": 40, "t": 3}}, "desc": "Devolve 40% do dano nos próximos 3 golpes. Escudo de 15% da vida máxima."},
  xFocoTotal: {"nome": "Foco Total", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"crit": {"p": 30, "t": 3}, "atk": {"p": 20, "t": 2}}, "desc": "+20% de dano nos próximos 2 ataques. Próximos 3 ataques: 30% de chance de dano dobrado."},
  xPassoSombrio: {"nome": "Passo Sombrio", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"esq": {"p": 35, "t": 3}, "crit": {"p": 25, "t": 3}}, "desc": "35% de esquiva nos próximos 3 ataques recebidos. Próximos 3 ataques: 25% de chance de dano dobrado."},
  xPulsoVampirico: {"nome": "Pulso Vampírico", "pontos": 18, "energia": 29, "cooldown": 5, "fx": {"vampiro": {"p": 20, "t": 3}, "atk": {"p": 15, "t": 3}}, "desc": "+15% de dano nos próximos 3 ataques. Próximos 3 ataques curam 20% do dano."},
  xFortalezaViva: {"nome": "Fortaleza Viva", "pontos": 24, "energia": 35, "cooldown": 6, "fx": {"escudo": 0.2, "curar": 0.1}, "desc": "Recupera 10% da vida. Escudo de 20% da vida máxima."},
  xRecargaTotal: {"nome": "Recarga Total", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"energia": 45, "curar": 0.05}, "desc": "Recupera 5% da vida. Recupera 45% da energia máxima."},
  xMeditacaoProfunda: {"nome": "Meditação Profunda", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"curar": 0.1, "regen": {"p": 3, "t": 4}}, "desc": "Recupera 10% da vida. Regenera 3% da vida por 4 turnos."},
  xColheitaEnergetica: {"nome": "Colheita Energética", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"fluxo": {"p": 5, "t": 4}, "energia": 8}, "desc": "Recupera 8% da energia máxima. Próximos 4 ataques devolvem 5% da energia."},
  xPreceAntiga: {"nome": "Prece Antiga", "pontos": 22, "energia": 33, "cooldown": 6, "fx": {"curaTardia": {"p": 30, "t": 2}, "escudo": 0.1}, "desc": "Daqui a 1 turnos recupera 30% da vida. Escudo de 10% da vida máxima."},
  xRevestimento: {"nome": "Revestimento", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"def": {"p": 20, "t": 6}}, "desc": "20% menos dano recebido nos próximos 6 golpes."},
  xInstintoSelvagem: {"nome": "Instinto Selvagem", "pontos": 14, "energia": 25, "cooldown": 5, "fx": {"atk": {"p": 25, "t": 4}, "esq": {"p": 20, "t": 3}}, "desc": "+25% de dano nos próximos 4 ataques. 20% de esquiva nos próximos 3 ataques recebidos."},
  xBarreiraReativa: {"nome": "Barreira Reativa", "pontos": 20, "energia": 31, "cooldown": 5, "fx": {"escudo": 0.15, "armReativa": {"p": 30, "t": 3}}, "desc": "Escudo de 15% da vida máxima. Próximos 3 golpes: 30% do dano vira escudo."},
  xCargaRessonante: {"nome": "Carga Ressonante", "pontos": 16, "energia": 27, "cooldown": 5, "fx": {"cargaEst": {"p": 5, "t": 3}, "def": {"p": 15, "t": 3}}, "desc": "15% menos dano recebido nos próximos 3 golpes. Cada um dos próximos 3 golpes recebidos dá 5% de energia."},
  xCoracaoDeGuerreiro: {"nome": "Coração de Guerreiro", "pontos": 26, "energia": 37, "cooldown": 6, "fx": {"sobrevive": {"t": 3}, "curar": 0.1}, "desc": "Recupera 10% da vida. Por 2 turnos, um golpe fatal te deixa com 1 de vida (1 vez)."},
  xTempestadeDePoder: {"nome": "Tempestade de Poder", "pontos": 26, "energia": 37, "cooldown": 6, "fx": {"atk": {"p": 70, "t": 3}}, "desc": "+70% de dano nos próximos 3 ataques."},
  xAlmaRenovada: {"nome": "Alma Renovada", "pontos": 28, "energia": 39, "cooldown": 7, "fx": {"purifica": true, "curar": 0.2, "energia": 15}, "desc": "Recupera 20% da vida. Recupera 15% da energia máxima. Remove seus efeitos negativos."},
  xAscensao: {"nome": "Ascensão", "pontos": 28, "energia": 39, "cooldown": 7, "fx": {"atk": {"p": 30, "t": 3}, "def": {"p": 30, "t": 3}, "esq": {"p": 20, "t": 3}}, "desc": "+30% de dano nos próximos 3 ataques. 30% menos dano recebido nos próximos 3 golpes. 20% de esquiva nos próximos 3 ataques recebidos."}
};
Object.assign(HABILIDADES, NOVAS_HABILIDADES_3);
HABILIDADES_LOJA.push(...Object.keys(NOVAS_HABILIDADES_3));
// ===== +150 habilidades novas: 50 de ataque (slot 1), 50 de pressão (slot 2) e 50 de suporte (slot 3) =====
const NOVAS_HABILIDADES_4 = {
  // ATAQUE
  yAt0: {"nome":"Garra Lunar","pontos":10,"energia":18,"cooldown":3,"fx":{"dano":1.5},"desc":"1,5× o dano de um ataque normal."},
  yAt1: {"nome":"Pancada Solar","pontos":11,"energia":20,"cooldown":3,"fx":{"dano":1.7},"desc":"1,7× o dano de um ataque normal."},
  yAt2: {"nome":"Soco Trovejante","pontos":12,"energia":22,"cooldown":3,"fx":{"dano":1.9},"desc":"1,9× o dano de um ataque normal."},
  yAt3: {"nome":"Cabeçada Titã","pontos":13,"energia":24,"cooldown":5,"fx":{"dano":2.2},"desc":"2,2× o dano de um ataque normal."},
  yAt4: {"nome":"Chicotada Veloz","pontos":14,"energia":26,"cooldown":3,"fx":{"dano":1.3},"desc":"1,3× o dano de um ataque normal."},
  yAt5: {"nome":"Corte Aurora","pontos":15,"energia":28,"cooldown":3,"fx":{"dano":1.6},"desc":"1,6× o dano de um ataque normal."},
  yAt6: {"nome":"Impacto Abissal","pontos":16,"energia":30,"cooldown":4,"fx":{"dano":2},"desc":"2× o dano de um ataque normal."},
  yAt7: {"nome":"Estocada Rápida","pontos":17,"energia":32,"cooldown":3,"fx":{"dano":1.4},"desc":"1,4× o dano de um ataque normal."},
  yAt8: {"nome":"Pisão Colossal","pontos":18,"energia":34,"cooldown":5,"fx":{"dano":2.3},"desc":"2,3× o dano de um ataque normal."},
  yAt9: {"nome":"Rasante Falcão","pontos":19,"energia":36,"cooldown":3,"fx":{"dano":1.5},"desc":"1,5× o dano de um ataque normal."},
  yAt10: {"nome":"Machadada Real","pontos":20,"energia":38,"cooldown":3,"fx":{"dano":1.8},"desc":"1,8× o dano de um ataque normal."},
  yAt11: {"nome":"Soco Meteoro","pontos":21,"energia":40,"cooldown":4,"fx":{"dano":2.1},"desc":"2,1× o dano de um ataque normal."},
  yAt12: {"nome":"Garrada Dupla Fúria","pontos":22,"energia":42,"cooldown":3,"fx":{"dano":1.45},"desc":"1,45× o dano de um ataque normal."},
  yAt13: {"nome":"Coice Mortal","pontos":23,"energia":44,"cooldown":5,"fx":{"dano":2.4},"desc":"2,4× o dano de um ataque normal."},
  yMh0: {"nome":"Dupla Estrela","pontos":16,"energia":26,"cooldown":3,"fx":{"dano":0.85,"hits":2},"desc":"Acerta 2x, cada uma com 0,85× do dano."},
  yMh1: {"nome":"Leque de Lâminas","pontos":18,"energia":30,"cooldown":3,"fx":{"dano":0.7,"hits":3},"desc":"Acerta 3x, cada uma com 0,7× do dano."},
  yMh2: {"nome":"Metralha Rúnica","pontos":20,"energia":34,"cooldown":4,"fx":{"dano":0.6,"hits":4},"desc":"Acerta 4x, cada uma com 0,6× do dano."},
  yMh3: {"nome":"Tempestade de Garras","pontos":22,"energia":38,"cooldown":4,"fx":{"dano":0.5,"hits":5},"desc":"Acerta 5x, cada uma com 0,5× do dano."},
  yMh4: {"nome":"Sopro Triplo","pontos":18,"energia":30,"cooldown":3,"fx":{"dano":0.8,"hits":3},"desc":"Acerta 3x, cada uma com 0,8× do dano."},
  yMh5: {"nome":"Mordidas Gêmeas","pontos":16,"energia":26,"cooldown":3,"fx":{"dano":1,"hits":2},"desc":"Acerta 2x, cada uma com 1× do dano."},
  yMh6: {"nome":"Saraivada Prisma","pontos":22,"energia":38,"cooldown":4,"fx":{"dano":0.55,"hits":5},"desc":"Acerta 5x, cada uma com 0,55× do dano."},
  yMh7: {"nome":"Pancadaria","pontos":20,"energia":34,"cooldown":4,"fx":{"dano":0.65,"hits":4},"desc":"Acerta 4x, cada uma com 0,65× do dano."},
  yCr0: {"nome":"Olho de Águia","pontos":11,"energia":19,"cooldown":3,"fx":{"dano":1.2,"crit":0.4},"desc":"1,2× o dano, 40% de chance de dano dobrado."},
  yCr1: {"nome":"Lâmina da Sorte","pontos":13,"energia":21,"cooldown":3,"fx":{"dano":1.1,"crit":0.55},"desc":"1,1× o dano, 55% de chance de dano dobrado."},
  yCr2: {"nome":"Golpe Letal","pontos":15,"energia":23,"cooldown":3,"fx":{"dano":1.3,"crit":0.3},"desc":"1,3× o dano, 30% de chance de dano dobrado."},
  yCr3: {"nome":"Ponta Certeira","pontos":17,"energia":25,"cooldown":4,"fx":{"dano":1,"crit":0.7},"desc":"1× o dano, 70% de chance de dano dobrado."},
  yCr4: {"nome":"Flecha Dourada","pontos":19,"energia":27,"cooldown":4,"fx":{"dano":1.4,"crit":0.25},"desc":"1,4× o dano, 25% de chance de dano dobrado."},
  yEx0: {"nome":"Golpe de Misericórdia","pontos":16,"energia":26,"cooldown":5,"fx":{"dano":1,"exec":{"abaixo":0.35,"mult":2.6}},"desc":"Ataque normal, dano ×2,6 se o inimigo tiver menos de 35% de vida."},
  yEx1: {"nome":"Última Palavra","pontos":18,"energia":28,"cooldown":5,"fx":{"dano":1,"exec":{"abaixo":0.2,"mult":3.2}},"desc":"Ataque normal, dano ×3,2 se o inimigo tiver menos de 20% de vida."},
  yEx2: {"nome":"Caçador de Feridos","pontos":20,"energia":30,"cooldown":5,"fx":{"dano":1,"exec":{"abaixo":0.5,"mult":2.2}},"desc":"Ataque normal, dano ×2,2 se o inimigo tiver menos de 50% de vida."},
  yEx3: {"nome":"Selo Final","pontos":22,"energia":32,"cooldown":5,"fx":{"dano":1,"exec":{"abaixo":0.15,"mult":4}},"desc":"Ataque normal, dano ×4 se o inimigo tiver menos de 15% de vida."},
  yDr0: {"nome":"Sede Noturna","pontos":14,"energia":24,"cooldown":4,"fx":{"dano":1.1,"drena":0.3},"desc":"1,1× o dano, cura 30% do dano causado."},
  yDr1: {"nome":"Presa Sanguínea","pontos":16,"energia":26,"cooldown":4,"fx":{"dano":1.3,"drena":0.45},"desc":"1,3× o dano, cura 45% do dano causado."},
  yDr2: {"nome":"Abraço Sombrio","pontos":18,"energia":28,"cooldown":4,"fx":{"dano":0.8,"drena":0.7},"desc":"0,8× o dano, cura 70% do dano causado."},
  yDr3: {"nome":"Mordida Rubra","pontos":20,"energia":30,"cooldown":5,"fx":{"dano":1.5,"drena":0.25},"desc":"1,5× o dano, cura 25% do dano causado."},
  yDr4: {"nome":"Sugar Alma","pontos":22,"energia":32,"cooldown":5,"fx":{"dano":1,"drena":0.55},"desc":"1× o dano, cura 55% do dano causado."},
  yRc0: {"nome":"Carga Selvagem","pontos":13,"energia":22,"cooldown":4,"fx":{"dano":2.5,"recuo":0.3},"desc":"2,5× o dano, você sofre 30% do dano causado (nunca te derrota)."},
  yRc1: {"nome":"Kamikaze Leve","pontos":16,"energia":25,"cooldown":4,"fx":{"dano":3,"recuo":0.35},"desc":"3× o dano, você sofre 35% do dano causado (nunca te derrota)."},
  yRc2: {"nome":"Avanço Cego","pontos":19,"energia":28,"cooldown":5,"fx":{"dano":2,"recuo":0.2},"desc":"2× o dano, você sofre 20% do dano causado (nunca te derrota)."},
  yRc3: {"nome":"Colisão Total","pontos":22,"energia":31,"cooldown":5,"fx":{"dano":3.4,"recuo":0.45},"desc":"3,4× o dano, você sofre 45% do dano causado (nunca te derrota)."},
  yPc0: {"nome":"Rasgo Profundo","pontos":16,"energia":27,"cooldown":5,"fx":{"dano":1,"pctMax":0.09},"desc":"Ataque normal, +9% da vida máxima do inimigo em dano."},
  yPc1: {"nome":"Fenda Vital","pontos":18,"energia":29,"cooldown":5,"fx":{"dano":1,"pctMax":0.13},"desc":"Ataque normal, +13% da vida máxima do inimigo em dano."},
  yPc2: {"nome":"Quebra-Ossos","pontos":20,"energia":31,"cooldown":5,"fx":{"dano":1,"pctAtual":0.12},"desc":"Ataque normal, +12% da vida atual do inimigo em dano."},
  yPc3: {"nome":"Golpe Demolidor","pontos":22,"energia":33,"cooldown":5,"fx":{"dano":1,"pctAtual":0.2},"desc":"Ataque normal, +20% da vida atual do inimigo em dano."},
  yDt0: {"nome":"Brasa Viva","pontos":14,"energia":25,"cooldown":5,"fx":{"dano":1.1,"dotPct":{"p":4,"t":3}},"desc":"1,1× o dano. Sangra 4% da vida máxima do inimigo por 3 turnos."},
  yDt1: {"nome":"Veneno Ardente","pontos":16,"energia":27,"cooldown":5,"fx":{"dano":1.1,"dotPct":{"p":3,"t":4}},"desc":"1,1× o dano. Sangra 3% da vida máxima do inimigo por 4 turnos."},
  yDt2: {"nome":"Lâmina Sangrenta","pontos":18,"energia":29,"cooldown":5,"fx":{"dano":1.1,"dotPct":{"p":5,"t":2}},"desc":"1,1× o dano. Sangra 5% da vida máxima do inimigo por 2 turnos."},
  yDt3: {"nome":"Chaga Aberta","pontos":20,"energia":31,"cooldown":5,"fx":{"dano":1.1,"dotPct":{"p":2,"t":6}},"desc":"1,1× o dano. Sangra 2% da vida máxima do inimigo por 6 turnos."},
  yVg0: {"nome":"Fúria Final","pontos":16,"energia":26,"cooldown":5,"fx":{"dano":1.3,"vinganca":1.8},"desc":"1,3× o dano, mais forte com pouca vida (até +180%)."},
  yVg1: {"nome":"Raiva Contida","pontos":18,"energia":28,"cooldown":5,"fx":{"dano":1.1,"vinganca":1.2},"desc":"1,1× o dano, mais forte com pouca vida (até +120%)."},
  // PRESSÃO
  yFr0: {"nome":"Rugido Feroz","pontos":10,"energia":20,"cooldown":4,"fx":{"fraco":{"p":25,"t":3}},"desc":"Inimigo causa 25% menos dano nos próximos 3 ataques."},
  yFr1: {"nome":"Grito de Guerra","pontos":11,"energia":21,"cooldown":4,"fx":{"fraco":{"p":30,"t":2}},"desc":"Inimigo causa 30% menos dano nos próximos 2 ataques."},
  yFr2: {"nome":"Encarada Gélida","pontos":12,"energia":22,"cooldown":5,"fx":{"fraco":{"p":40,"t":3}},"desc":"Inimigo causa 40% menos dano nos próximos 3 ataques."},
  yFr3: {"nome":"Voz Trovejante","pontos":13,"energia":23,"cooldown":4,"fx":{"fraco":{"p":20,"t":4}},"desc":"Inimigo causa 20% menos dano nos próximos 4 ataques."},
  yFr4: {"nome":"Aura Opressora","pontos":14,"energia":24,"cooldown":5,"fx":{"fraco":{"p":45,"t":2}},"desc":"Inimigo causa 45% menos dano nos próximos 2 ataques."},
  yFr5: {"nome":"Sussurro Sombrio","pontos":15,"energia":25,"cooldown":4,"fx":{"fraco":{"p":35,"t":4}},"desc":"Inimigo causa 35% menos dano nos próximos 4 ataques."},
  yFr6: {"nome":"Olhar Medusa","pontos":16,"energia":26,"cooldown":5,"fx":{"fraco":{"p":50,"t":2}},"desc":"Inimigo causa 50% menos dano nos próximos 2 ataques."},
  yFr7: {"nome":"Rosnado Grave","pontos":17,"energia":27,"cooldown":4,"fx":{"fraco":{"p":15,"t":5}},"desc":"Inimigo causa 15% menos dano nos próximos 5 ataques."},
  yVu0: {"nome":"Ponto Fraco","pontos":12,"energia":22,"cooldown":5,"fx":{"vuln":{"p":30,"t":3}},"desc":"Inimigo recebe 30% a mais de dano nos próximos 3 golpes."},
  yVu1: {"nome":"Armadura Rachada","pontos":13,"energia":23,"cooldown":5,"fx":{"vuln":{"p":40,"t":2}},"desc":"Inimigo recebe 40% a mais de dano nos próximos 2 golpes."},
  yVu2: {"nome":"Alvo Exposto","pontos":14,"energia":24,"cooldown":5,"fx":{"vuln":{"p":25,"t":4}},"desc":"Inimigo recebe 25% a mais de dano nos próximos 4 golpes."},
  yVu3: {"nome":"Carne Aberta","pontos":15,"energia":25,"cooldown":5,"fx":{"vuln":{"p":50,"t":2}},"desc":"Inimigo recebe 50% a mais de dano nos próximos 2 golpes."},
  yVu4: {"nome":"Marca Carmesim","pontos":16,"energia":26,"cooldown":5,"fx":{"vuln":{"p":35,"t":3}},"desc":"Inimigo recebe 35% a mais de dano nos próximos 3 golpes."},
  yVu5: {"nome":"Defesa Quebrada","pontos":17,"energia":27,"cooldown":5,"fx":{"vuln":{"p":45,"t":3}},"desc":"Inimigo recebe 45% a mais de dano nos próximos 3 golpes."},
  yVu6: {"nome":"Brecha Fatal","pontos":18,"energia":28,"cooldown":5,"fx":{"vuln":{"p":20,"t":5}},"desc":"Inimigo recebe 20% a mais de dano nos próximos 5 golpes."},
  yVu7: {"nome":"Selo da Ruína","pontos":19,"energia":29,"cooldown":5,"fx":{"vuln":{"p":60,"t":2}},"desc":"Inimigo recebe 60% a mais de dano nos próximos 2 golpes."},
  yEr0: {"nome":"Poeira Cegante","pontos":10,"energia":20,"cooldown":4,"fx":{"errar":{"p":35,"t":3}},"desc":"Inimigo erra 35% dos ataques por 3 ataques."},
  yEr1: {"nome":"Tontura","pontos":11,"energia":21,"cooldown":4,"fx":{"errar":{"p":40,"t":2}},"desc":"Inimigo erra 40% dos ataques por 2 ataques."},
  yEr2: {"nome":"Fumaça Negra","pontos":12,"energia":22,"cooldown":4,"fx":{"errar":{"p":50,"t":2}},"desc":"Inimigo erra 50% dos ataques por 2 ataques."},
  yEr3: {"nome":"Ilusão Óptica","pontos":13,"energia":23,"cooldown":4,"fx":{"errar":{"p":30,"t":4}},"desc":"Inimigo erra 30% dos ataques por 4 ataques."},
  yEr4: {"nome":"Vertigem","pontos":14,"energia":24,"cooldown":4,"fx":{"errar":{"p":45,"t":3}},"desc":"Inimigo erra 45% dos ataques por 3 ataques."},
  yEr5: {"nome":"Terra nos Olhos","pontos":15,"energia":25,"cooldown":4,"fx":{"errar":{"p":25,"t":5}},"desc":"Inimigo erra 25% dos ataques por 5 ataques."},
  yDe0: {"nome":"Sangria de Energia","pontos":10,"energia":20,"cooldown":4,"fx":{"drenaEnergiaPct":30},"desc":"Inimigo perde 30% da energia que tem."},
  yDe1: {"nome":"Vácuo Mental","pontos":12,"energia":22,"cooldown":5,"fx":{"drenaEnergiaPct":50},"desc":"Inimigo perde 50% da energia que tem."},
  yDe2: {"nome":"Dreno Ofuscante","pontos":14,"energia":24,"cooldown":4,"fx":{"drenaEnergiaPct":25},"desc":"Inimigo perde 25% da energia que tem."},
  yDe3: {"nome":"Sede Arcana","pontos":16,"energia":26,"cooldown":5,"fx":{"drenaEnergiaPct":60},"desc":"Inimigo perde 60% da energia que tem."},
  yRo0: {"nome":"Pilhagem","pontos":12,"energia":22,"cooldown":5,"fx":{"roubaEnergia":20},"desc":"Rouba 20% da energia do inimigo."},
  yRo1: {"nome":"Furto Arcano","pontos":14,"energia":24,"cooldown":5,"fx":{"roubaEnergia":35},"desc":"Rouba 35% da energia do inimigo."},
  yRo2: {"nome":"Assalto Elétrico","pontos":16,"energia":26,"cooldown":5,"fx":{"roubaEnergia":45},"desc":"Rouba 45% da energia do inimigo."},
  yRo3: {"nome":"Sanguessuga de Mana","pontos":18,"energia":28,"cooldown":5,"fx":{"roubaEnergia":25},"desc":"Rouba 25% da energia do inimigo."},
  yDo0: {"nome":"Espinho Mental","pontos":13,"energia":23,"cooldown":5,"fx":{"dor":{"p":6,"t":3}},"desc":"Cada um dos próximos 3 ataques do inimigo custa 6% da vida dele."},
  yDo1: {"nome":"Maldição da Carne","pontos":15,"energia":25,"cooldown":5,"fx":{"dor":{"p":10,"t":2}},"desc":"Cada um dos próximos 2 ataques do inimigo custa 10% da vida dele."},
  yDo2: {"nome":"Punição Cruel","pontos":17,"energia":27,"cooldown":5,"fx":{"dor":{"p":8,"t":3}},"desc":"Cada um dos próximos 3 ataques do inimigo custa 8% da vida dele."},
  yDo3: {"nome":"Culpa Eterna","pontos":19,"energia":29,"cooldown":5,"fx":{"dor":{"p":12,"t":2}},"desc":"Cada um dos próximos 2 ataques do inimigo custa 12% da vida dele."},
  yCa0: {"nome":"Exaustão","pontos":12,"energia":22,"cooldown":5,"fx":{"cansaco":{"p":7,"t":4}},"desc":"Cada um dos próximos 4 ataques do inimigo gasta 7% da energia dele."},
  yCa1: {"nome":"Peso da Culpa","pontos":14,"energia":24,"cooldown":5,"fx":{"cansaco":{"p":10,"t":2}},"desc":"Cada um dos próximos 2 ataques do inimigo gasta 10% da energia dele."},
  yCa2: {"nome":"Sono Pesado","pontos":16,"energia":26,"cooldown":5,"fx":{"cansaco":{"p":5,"t":5}},"desc":"Cada um dos próximos 5 ataques do inimigo gasta 5% da energia dele."},
  yCa3: {"nome":"Algemas de Mana","pontos":18,"energia":28,"cooldown":5,"fx":{"cansaco":{"p":9,"t":3}},"desc":"Cada um dos próximos 3 ataques do inimigo gasta 9% da energia dele."},
  ySe0: {"nome":"Corrente de Silêncio","pontos":11,"energia":21,"cooldown":4,"fx":{"selo":{"t":4}},"desc":"Inimigo não consegue se curar por 3 turnos."},
  ySe1: {"nome":"Mordaça Divina","pontos":13,"energia":23,"cooldown":5,"fx":{"selo":{"t":5}},"desc":"Inimigo não consegue se curar por 4 turnos."},
  ySe2: {"nome":"Veneno Anticura","pontos":15,"energia":25,"cooldown":6,"fx":{"selo":{"t":7}},"desc":"Inimigo não consegue se curar por 6 turnos."},
  yDp0: {"nome":"Praga Lenta","pontos":13,"energia":23,"cooldown":5,"fx":{"dotPct":{"p":2,"t":7}},"desc":"Sangra 2% da vida máxima do inimigo por 7 turnos."},
  yDp1: {"nome":"Carne Podre","pontos":15,"energia":25,"cooldown":5,"fx":{"dotPct":{"p":4,"t":4}},"desc":"Sangra 4% da vida máxima do inimigo por 4 turnos."},
  yDp2: {"nome":"Ácido Corrosivo","pontos":17,"energia":27,"cooldown":5,"fx":{"dotPct":{"p":3,"t":5}},"desc":"Sangra 3% da vida máxima do inimigo por 5 turnos."},
  yDp3: {"nome":"Fogo-Fátuo","pontos":19,"energia":29,"cooldown":5,"fx":{"dotPct":{"p":5,"t":3}},"desc":"Sangra 5% da vida máxima do inimigo por 3 turnos."},
  yAp0: {"nome":"Tormento Eterno","pontos":13,"energia":23,"cooldown":4,"fx":{"aprofunda":4},"desc":"Efeitos negativos do inimigo duram +4."},
  yAp1: {"nome":"Maldição Persistente","pontos":12,"energia":22,"cooldown":4,"fx":{"aprofunda":2,"fraco":{"p":20,"t":2}},"desc":"Inimigo causa 20% menos dano nos próximos 2 ataques. Efeitos negativos do inimigo duram +2."},
  yFx0: {"nome":"Presença Aterradora","pontos":14,"energia":24,"cooldown":5,"fx":{"fraco":{"p":38,"t":3}},"desc":"Inimigo causa 38% menos dano nos próximos 3 ataques."},
  yFx1: {"nome":"Sombra Sufocante","pontos":13,"energia":23,"cooldown":5,"fx":{"errar":{"p":38,"t":3}},"desc":"Inimigo erra 38% dos ataques por 3 ataques."},
  yFx2: {"nome":"Alvo Marcado","pontos":15,"energia":25,"cooldown":5,"fx":{"vuln":{"p":28,"t":4}},"desc":"Inimigo recebe 28% a mais de dano nos próximos 4 golpes."},
  // SUPORTE
  yCu0: {"nome":"Mão Curativa","pontos":12,"energia":22,"cooldown":4,"fx":{"curar":0.15},"desc":"Recupera 15% da vida."},
  yCu1: {"nome":"Orvalho Sagrado","pontos":14,"energia":24,"cooldown":5,"fx":{"curar":0.25},"desc":"Recupera 25% da vida."},
  yCu2: {"nome":"Fruta Dourada","pontos":16,"energia":26,"cooldown":5,"fx":{"curar":0.3},"desc":"Recupera 30% da vida."},
  yCu3: {"nome":"Oração Serena","pontos":18,"energia":28,"cooldown":6,"fx":{"curar":0.4},"desc":"Recupera 40% da vida."},
  yCu4: {"nome":"Chá de Ervas","pontos":20,"energia":30,"cooldown":4,"fx":{"curar":0.12},"desc":"Recupera 12% da vida."},
  yCu5: {"nome":"Fonte Eterna","pontos":22,"energia":32,"cooldown":6,"fx":{"curar":0.45},"desc":"Recupera 45% da vida."},
  yCu6: {"nome":"Pétala Vital","pontos":24,"energia":34,"cooldown":4,"fx":{"curar":0.18},"desc":"Recupera 18% da vida."},
  yCu7: {"nome":"Lágrima de Fênix","pontos":26,"energia":36,"cooldown":6,"fx":{"curar":0.5},"desc":"Recupera 50% da vida."},
  yRg0: {"nome":"Seiva Vital","pontos":14,"energia":24,"cooldown":5,"fx":{"regen":{"p":4,"t":7}},"desc":"Regenera 4% da vida por 7 turnos."},
  yRg1: {"nome":"Ritual da Vida","pontos":16,"energia":26,"cooldown":5,"fx":{"regen":{"p":6,"t":5}},"desc":"Regenera 6% da vida por 5 turnos."},
  yRg2: {"nome":"Aura Verdejante","pontos":18,"energia":28,"cooldown":5,"fx":{"regen":{"p":3,"t":9}},"desc":"Regenera 3% da vida por 9 turnos."},
  yRg3: {"nome":"Mantra Restaurador","pontos":20,"energia":30,"cooldown":5,"fx":{"regen":{"p":8,"t":4}},"desc":"Regenera 8% da vida por 4 turnos."},
  yEn0: {"nome":"Gole de Mana","pontos":10,"energia":20,"cooldown":4,"fx":{"energia":25},"desc":"Recupera 25% da energia máxima."},
  yEn1: {"nome":"Cristal de Energia","pontos":12,"energia":22,"cooldown":5,"fx":{"energia":40},"desc":"Recupera 40% da energia máxima."},
  yEn2: {"nome":"Respiro Profundo","pontos":14,"energia":24,"cooldown":4,"fx":{"energia":20},"desc":"Recupera 20% da energia máxima."},
  yEn3: {"nome":"Meditação Zen","pontos":16,"energia":26,"cooldown":5,"fx":{"energia":50},"desc":"Recupera 50% da energia máxima."},
  yEn4: {"nome":"Bateria Viva","pontos":18,"energia":28,"cooldown":4,"fx":{"energia":35},"desc":"Recupera 35% da energia máxima."},
  yRe0: {"nome":"Fonte de Mana","pontos":15,"energia":25,"cooldown":5,"fx":{"regenEn":{"p":6,"t":5}},"desc":"Recupera 6% da energia por 5 turnos."},
  yRe1: {"nome":"Fluxo Arcano","pontos":17,"energia":27,"cooldown":5,"fx":{"regenEn":{"p":8,"t":4}},"desc":"Recupera 8% da energia por 4 turnos."},
  yRe2: {"nome":"Rio de Poder","pontos":19,"energia":29,"cooldown":5,"fx":{"regenEn":{"p":5,"t":6}},"desc":"Recupera 5% da energia por 6 turnos."},
  yBa0: {"nome":"Sangue Quente","pontos":14,"energia":24,"cooldown":5,"fx":{"atk":{"p":35,"t":3}},"desc":"+35% de dano nos próximos 3 ataques."},
  yBa1: {"nome":"Instinto Assassino","pontos":16,"energia":26,"cooldown":5,"fx":{"atk":{"p":50,"t":2}},"desc":"+50% de dano nos próximos 2 ataques."},
  yBa2: {"nome":"Poder Bruto","pontos":18,"energia":28,"cooldown":5,"fx":{"atk":{"p":40,"t":4}},"desc":"+40% de dano nos próximos 4 ataques."},
  yBa3: {"nome":"Frenesi","pontos":20,"energia":30,"cooldown":6,"fx":{"atk":{"p":60,"t":2}},"desc":"+60% de dano nos próximos 2 ataques."},
  yBa4: {"nome":"Despertar Selvagem","pontos":22,"energia":32,"cooldown":5,"fx":{"atk":{"p":30,"t":5}},"desc":"+30% de dano nos próximos 5 ataques."},
  yBa5: {"nome":"Fúria Ancestral","pontos":24,"energia":34,"cooldown":6,"fx":{"atk":{"p":55,"t":3}},"desc":"+55% de dano nos próximos 3 ataques."},
  yDf0: {"nome":"Casca Rígida","pontos":14,"energia":24,"cooldown":5,"fx":{"def":{"p":30,"t":4}},"desc":"30% menos dano recebido nos próximos 4 golpes."},
  yDf1: {"nome":"Muralha Viva","pontos":16,"energia":26,"cooldown":5,"fx":{"def":{"p":45,"t":3}},"desc":"45% menos dano recebido nos próximos 3 golpes."},
  yDf2: {"nome":"Pele de Pedra","pontos":18,"energia":28,"cooldown":5,"fx":{"def":{"p":35,"t":5}},"desc":"35% menos dano recebido nos próximos 5 golpes."},
  yDf3: {"nome":"Guarda Celeste","pontos":20,"energia":30,"cooldown":5,"fx":{"def":{"p":50,"t":3}},"desc":"50% menos dano recebido nos próximos 3 golpes."},
  yDf4: {"nome":"Armadura Etérea","pontos":22,"energia":32,"cooldown":5,"fx":{"def":{"p":25,"t":6}},"desc":"25% menos dano recebido nos próximos 6 golpes."},
  yEs0: {"nome":"Dança das Sombras","pontos":13,"energia":23,"cooldown":5,"fx":{"esq":{"p":50,"t":3}},"desc":"50% de esquiva nos próximos 3 ataques recebidos."},
  yEs1: {"nome":"Passo Fantasma","pontos":15,"energia":25,"cooldown":5,"fx":{"esq":{"p":70,"t":2}},"desc":"70% de esquiva nos próximos 2 ataques recebidos."},
  yEs2: {"nome":"Reflexo Felino","pontos":17,"energia":27,"cooldown":5,"fx":{"esq":{"p":40,"t":4}},"desc":"40% de esquiva nos próximos 4 ataques recebidos."},
  yEs3: {"nome":"Miragem","pontos":19,"energia":29,"cooldown":5,"fx":{"esq":{"p":55,"t":3}},"desc":"55% de esquiva nos próximos 3 ataques recebidos."},
  ySh0: {"nome":"Barreira Arcana","pontos":13,"energia":23,"cooldown":5,"fx":{"escudo":0.18},"desc":"Escudo de 18% da vida máxima."},
  ySh1: {"nome":"Escudo de Cristal","pontos":16,"energia":26,"cooldown":5,"fx":{"escudo":0.3},"desc":"Escudo de 30% da vida máxima."},
  ySh2: {"nome":"Bastião de Luz","pontos":19,"energia":29,"cooldown":5,"fx":{"escudo":0.4},"desc":"Escudo de 40% da vida máxima."},
  ySh3: {"nome":"Véu Protetor","pontos":22,"energia":32,"cooldown":5,"fx":{"escudo":0.22},"desc":"Escudo de 22% da vida máxima."},
  yCt0: {"nome":"Olhar Afiado","pontos":14,"energia":24,"cooldown":5,"fx":{"crit":{"p":40,"t":4}},"desc":"Próximos 4 ataques: 40% de chance de dano dobrado."},
  yCt1: {"nome":"Instinto Letal","pontos":16,"energia":26,"cooldown":5,"fx":{"crit":{"p":60,"t":2}},"desc":"Próximos 2 ataques: 60% de chance de dano dobrado."},
  yCt2: {"nome":"Foco Absoluto","pontos":18,"energia":28,"cooldown":5,"fx":{"crit":{"p":35,"t":5}},"desc":"Próximos 5 ataques: 35% de chance de dano dobrado."},
  yMx0: {"nome":"Cura e Foco","pontos":16,"energia":26,"cooldown":5,"fx":{"curar":0.12,"energia":15},"desc":"Recupera 12% da vida. Recupera 15% da energia máxima."},
  yMx1: {"nome":"Banho Revigorante","pontos":19,"energia":29,"cooldown":5,"fx":{"curar":0.2,"energia":20},"desc":"Recupera 20% da vida. Recupera 20% da energia máxima."},
  yMx2: {"nome":"Ritual Completo","pontos":22,"energia":32,"cooldown":5,"fx":{"curar":0.15,"energia":25},"desc":"Recupera 15% da vida. Recupera 25% da energia máxima."},
  yPu0: {"nome":"Purificação Total","pontos":18,"energia":28,"cooldown":6,"fx":{"purifica":true,"curar":0.15},"desc":"Recupera 15% da vida e remove os efeitos negativos."},
  yTt0: {"nome":"Pele de Ferro","pontos":16,"energia":26,"cooldown":5,"fx":{"teto":{"p":12,"t":3}},"desc":"Nos próximos 3 golpes, cada um tira no máximo 12% da sua vida máxima."},
  ySv0: {"nome":"Vontade Inabalável","pontos":24,"energia":35,"cooldown":6,"fx":{"sobrevive":{"t":3},"curar":0.08},"desc":"Recupera 8% da vida. Por 2 turnos, um golpe que te derrotaria te deixa com 1 de vida."},
  ySx0: {"nome":"Vigor Redobrado","pontos":16,"energia":26,"cooldown":5,"fx":{"def":{"p":33,"t":3},"curar":0.06},"desc":"Recupera 6% da vida. 33% menos dano recebido nos próximos 3 golpes."},
  ySx1: {"nome":"Sopro de Coragem","pontos":15,"energia":25,"cooldown":5,"fx":{"atk":{"p":38,"t":3},"energia":10},"desc":"+38% de dano nos próximos 3 ataques. Recupera 10% da energia máxima."}
};
Object.assign(HABILIDADES, NOVAS_HABILIDADES_4);
HABILIDADES_LOJA.push(...Object.keys(NOVAS_HABILIDADES_4));


const EXPLOSAO_TETO_PCT = 0.30;
const DUPLA_DANO = 2.5, DUPLA_DANO_RESISTIDO = 1.5;
function duplaMultDano(m) { return Number(m) > 0 && Number(m) < 1 ? DUPLA_DANO_RESISTIDO : DUPLA_DANO; }
const ADAPTAR_DANO_MEGA = 0.1;
const ADAPTAR_BONUS_DANO = 1.25; // +25% de dano nos ataques de quem está com ADAPTAR ativo
const PREGUICA_DANO = 3;          // Slaking (Preguiça): dano triplicado nos turnos em que ele ataca
const PROTEAN_BONUS_DANO = 1.2;   // Greninja (Protean): +20% de dano enquanto durar
const GUARDA_NOTA = " ✨ Guarda Maravilha: o golpe não foi super eficaz e causou 0 de dano!";
const DISFARCE_NOTA = " 🎭 Disfarce! O golpe causou 0 de dano e o disfarce se desfez.";
// Shedinja (Guarda Maravilha): enquanto ativa, só golpes super eficazes (mult > 1) causam dano
function fxGuardaMaravilha(D, mult) { const d = D && D.fx; return !!(d && d.guarda && d.guarda.t > 0) && !(Number(mult) > 1); }
// Mimikyu (Disfarce): o 1º golpe que chega causa 0 de dano e desfaz o disfarce
function fxQuebraDisfarce(D) { const d = D && D.fx; if (d && d.disfarce && d.disfarce.t > 0) { delete d.disfarce; return true; } return false; }
function fxAtacanteMega(A) {
  try {
    const f = A && A.fx; if (!f) return false;
    if (f.megaEvo && f.megaEvo.t > 0) return true;
    if (typeof efeitosInimigo !== "undefined" && f === efeitosInimigo.fx) return !!window.megaInimigoAtivo || (typeof raidChefeEmMega === "function" && raidChefeEmMega());
  } catch (e) {}
  return false;
}
function fxAtaque(A, D, dano, opc = {}) {
  const a = (A.fx = A.fx || {}), d = (D.fx = D.fx || {});
  const ativo = (o, k) => o[k] && o[k].t > 0;
  const usa = (o, k) => { o[k].t--; if (o[k].t <= 0) delete o[k]; };
  let nota = "";
  const primeiroGolpe = !(opc.hit > 0);
  if (primeiroGolpe && ativo(a, "cansaco") && A.maxEnergy > 0) { A.energy = Math.max(0, (A.energy || 0) - Math.ceil(A.maxEnergy * a.cansaco.p / 100)); usa(a, "cansaco"); }
  if (primeiroGolpe && ativo(a, "dor") && A.maxHealth > 0 && A.health > 1) { A.health -= Math.min(A.health - 1, Math.max(1, Math.ceil(A.maxHealth * a.dor.p / 100))); usa(a, "dor"); }
  if (ativo(a, "errar")) { const p = a.errar.p; usa(a, "errar"); if (Math.random() * 100 < p) return { dmg: 0, errou: true }; }
  if (ativo(a, "preguica")) { // Slaking: ataca num turno (dano ×3) e descansa no seguinte
    const pg = a.preguica;
    if (primeiroGolpe) { if (pg.descansa) { pg.descansa = false; pg.mod = 0; } else { pg.descansa = true; pg.mod = PREGUICA_DANO; } }
    if (!pg.mod) return { dmg: 0, errou: true, nota: " 😴 Preguiça: está de moleza e não atacou neste turno!" };
  }
  let adaptarMega = 1;
  if (ativo(d, "adaptar")) { if (fxAtacanteMega(A)) { adaptarMega = ADAPTAR_DANO_MEGA; nota += " 🌀 ADAPTAR: a Mega o feriu, mas só com 10% do dano!"; } else return { dmg: 0, absorvido: 0, refletido: 0, imune: true }; }
  if (dano > 0 && fxGuardaMaravilha(D, opc.mult)) return { dmg: 0, absorvido: 0, refletido: 0, nota: GUARDA_NOTA };
  if (!opc.perfura && ativo(d, "esq")) { const p = Math.max(0, d.esq.p - (A.ehJogador ? (typeof sorteDe === "function" ? sorteDe(playerId) : 0) : (window.inimigoPrecisao ? window.inimigoPrecisao() : 0))); usa(d, "esq"); if (Math.random() * 100 < p) return { dmg: 0, esquivou: true }; }
  if (!opc.perfura && A.ehJogador && window.inimigoEvasao) { const pe = Math.max(0, window.inimigoEvasao() - (typeof sorteDe === "function" ? sorteDe(playerId) : 0)); if (pe > 0 && Math.random() * 100 < pe) return { dmg: 0, esquivou: true }; }
  if (!opc.perfura && ativo(d, "megaEvo") && window.megaEsquivou && megaEsquivou()) return { dmg: 0, esquivou: true };
  let v = dano;
  if (ativo(a, "adaptar")) v *= ADAPTAR_BONUS_DANO;
  if (ativo(a, "preguica")) v *= a.preguica.mod;
  if (ativo(a, "protean")) v *= PROTEAN_BONUS_DANO;
  if (ativo(a, "atk")) { v *= 1 + a.atk.p / 100; usa(a, "atk"); }
  if (ativo(a, "cresc")) { a.cresc.k = (a.cresc.k || 0) + 1; v *= 1 + a.cresc.p * a.cresc.k / 100; usa(a, "cresc"); }
  if (ativo(a, "crit")) { const p = a.crit.p; usa(a, "crit"); if (Math.random() * 100 < p) { v *= 2; nota += " 💥 Crítico!"; } }
  if (ativo(a, "extra") && D.maxHealth > 0) { v += D.maxHealth * a.extra.p / 100; usa(a, "extra"); }
  if (ativo(a, "fraco")) { v *= 1 - a.fraco.p / 100; usa(a, "fraco"); }
  if (ativo(d, "vuln")) { v *= 1 + d.vuln.p / 100; usa(d, "vuln"); }
  if (!opc.perfura && ativo(d, "def")) { v *= 1 - d.def.p / 100; usa(d, "def"); }
  if (!opc.perfura && ativo(d, "defEnergia") && D.maxEnergy > 0) { v *= 1 - 0.6 * Math.min(1, Math.max(0, D.energy || 0) / D.maxEnergy); usa(d, "defEnergia"); }
  if (ativo(a, "megaEvo")) v *= 1 + MEGA_CONFIG.danoExtra / 100;
  if (!opc.perfura && ativo(d, "megaEvo")) v *= 1 - MEGA_CONFIG.defesaExtra / 100;
  if (ativo(a, "megaEvo") && window.megaModAtaque) v = megaModAtaque(v);
  if (!opc.perfura && ativo(d, "megaEvo") && window.megaModDefesa) v = megaModDefesa(v, opc);
  if (window.megaConfrontoMod) v *= megaConfrontoMod(A, D, opc);
  if (ativo(a, "dupla")) v *= duplaMultDano(opc.mult);
  if (!opc.perfura && ativo(d, "dupla")) v *= (opc.mult > 1 ? 1.5 : 0.5);
  if (!opc.perfura && v > 0 && ativo(d, "teto") && D.maxHealth > 0) { v = Math.min(v, Math.max(1, D.maxHealth * d.teto.p / 100)); usa(d, "teto"); }
  v *= adaptarMega;
  v = dano > 0 ? Math.max(1, Math.floor(v)) : 0;
  if (v > 0 && fxQuebraDisfarce(D)) return { dmg: 0, absorvido: 0, refletido: 0, nota: DISFARCE_NOTA };
  const bruto = v;
  let absorvido = 0;
  if (!opc.perfura && d.escudo > 0 && v > 0) { absorvido = Math.min(d.escudo, v); d.escudo -= absorvido; v -= absorvido; if (d.escudo <= 0) delete d.escudo; }
  if (ativo(d, "megaEvo") && window.megaSobreviver) v = megaSobreviver(v);
  if (v > 0 && ativo(d, "sobrevive") && typeof D.health === "number" && D.health >= 1 && v >= D.health) { v = D.health - 1; delete d.sobrevive; nota += " 🪽 Resistiu com 1 de vida!"; }
  let refletido = 0;
  if (!opc.perfura && ativo(d, "espinho") && bruto > 0) { refletido = Math.max(1, Math.floor(bruto * d.espinho.p / 100)); usa(d, "espinho"); }
  if (v > 0) {
    if (ativo(d, "armReativa")) { const e = Math.floor(v * d.armReativa.p / 100), cap = D.maxHealth > 0 ? D.maxHealth : Infinity; if (e > 0) d.escudo = Math.min(cap, (d.escudo || 0) + e); usa(d, "armReativa"); }
    if (ativo(d, "cargaEst") && D.maxEnergy > 0) { D.energy = Math.min(D.maxEnergy, (D.energy || 0) + Math.ceil(D.maxEnergy * d.cargaEst.p / 100)); usa(d, "cargaEst"); }
    if (ativo(a, "vampiro") && A.maxHealth > 0 && !ativo(a, "selo")) { const c = Math.min(A.maxHealth - A.health, Math.floor(v * a.vampiro.p / 100)); if (c > 0) { A.health += c; nota += ` 🧛 Curou ${c}.`; } usa(a, "vampiro"); }
    if (ativo(a, "fluxo") && A.maxEnergy > 0) { A.energy = Math.min(A.maxEnergy, (A.energy || 0) + Math.ceil(A.maxEnergy * a.fluxo.p / 100)); usa(a, "fluxo"); }
    a.ultCaus = v; d.ultRec = v;
  }
  return { dmg: v, absorvido, refletido, nota };
}

function fxTickRegen(M) {
  const f = M.fx;
  if (f && f.adaptar) { f.adaptar.t--; if (f.adaptar.t <= 0) delete f.adaptar; }
  if (f && typeof exclusivaTick === "function") exclusivaTick(f);
  if (!f || M.health <= 0) return 0;
  const selado = !!(f.selo && f.selo.t > 0);
  const curar = (frac) => { const c = Math.min(M.maxHealth - M.health, Math.max(1, Math.ceil(M.maxHealth * frac))); if (c > 0) { M.health += c; return c; } return 0; };
  let total = 0;
  if (f.regen && f.regen.t > 0) {
    if (!selado) total += curar(f.regen.p / 100);
    f.regen.t--; if (f.regen.t <= 0) delete f.regen;
  }
  if (f.regenEn && f.regenEn.t > 0) {
    if (M.maxEnergy > 0) M.energy = Math.min(M.maxEnergy, (M.energy || 0) + Math.ceil(M.maxEnergy * f.regenEn.p / 100));
    f.regenEn.t--; if (f.regenEn.t <= 0) delete f.regenEn;
  }
  if (f.curaTardia) {
    f.curaTardia.t--;
    if (f.curaTardia.t <= 0) { if (!selado) total += curar(f.curaTardia.p / 100); delete f.curaTardia; }
  }
  ["selo", "sobrevive"].forEach((k) => { if (f[k]) { f[k].t--; if (f[k].t <= 0) delete f[k]; } });
  return total;
}

function iconesFx(fx) {
  if (!fx) return "";
  const i = (k, ic) => (fx[k] && fx[k].t > 0 ? ` ${ic}${fx[k].t}` : "");
  return (fx.dupla && fx.dupla.t > 0 ? " 🪬" : "") + i("adaptar", "🌀") + i("transforma", "🧬") + (fx.megaEvo && fx.megaEvo.turnos > 0 ? ` ⚡${fx.megaEvo.turnos}` : "") + i("deoxys", "🧪") + (fx.postura && fx.postura.t > 0 ? ` ${fx.postura.modo === "atk" ? "⚔️" : "🛡️"}${fx.postura.t}` : "") + (fx.disfarce && fx.disfarce.t > 0 ? " 🎭" : "") + i("guarda", "✨") + i("elo", "🔗") + i("preguica", "😴") + i("protean", "🔷") + i("reverso", "🔄") + i("renascer", "🪽") + i("tipoAdapt", "🌈") + i("descida", "🐉") + i("chuva", "🌧️") + i("sol", "☀️") + i("atk", "💢") + i("def", "🧱") + i("esq", "💨") + i("regen", "🌿") + i("espinho", "🌵") + i("fraco", "😨") + i("vuln", "🎯") + i("errar", "😵") + i("crit", "💥") + i("extra", "🗡️") + i("vampiro", "🧛") + i("fluxo", "🔋") + i("cresc", "📈") + i("dor", "💔") + i("cansaco", "😮‍💨") + i("teto", "🪨") + i("armReativa", "🛡️") + i("cargaEst", "🔌") + i("sobrevive", "🕯️") + i("selo", "🔒") + i("regenEn", "♻️") + i("defEnergia", "💠") + i("curaTardia", "🌱") + (fx.escudo > 0 ? ` 🔰${fx.escudo}` : "");
}

function fxUsarHabilidade(h, A, D, ctx) {
  const f = h.fx, partes = [];
  A.fx = A.fx || {}; D.fx = D.fx || {};
  let total = 0, dot = null, esqGeral = 0;
  const temDano = f.dano > 0 || f.fixoForca || f.pctMax || f.pctAtual || f.pctMaxPropria;
  const ofensivo = temDano || f.fraco || f.vuln || f.errar || f.dotPct || f.drenaEnergia || f.drenaEnergiaPct || f.roubaEnergia
    || f.dor || f.cansaco || f.selo || f.dissipa || f.rouba || f.aprofunda || f.transfereDebuff || f.dotAtual || f.dotForca || f.dotPropria;
  const acertou = ctx.esquivou !== true;
  const selado = !!(A.fx.selo && A.fx.selo.t > 0);
  let avisouSelo = false;
  const cura = (frac) => {
    if (selado) { if (!avisouSelo) { partes.push("🔒 Cura selada!"); avisouSelo = true; } return 0; }
    const c = Math.min(A.maxHealth - A.health, Math.max(1, Math.ceil(A.maxHealth * frac))); if (c > 0) { A.health += c; return c; } return 0;
  };

  if (f.transforma && ctx && ctx.mp) { // Ditto no duelo/raid: copia a forma do alvo (sincroniza pelo estado da sala)
    const esp = Number(especieDe(ctx.defId));
    if (esp && esp !== 132 && especieDe(A.id) === 132) { A.fx.transforma = { p: 0, t: f.transforma, id: esp }; partes.push(`🧬 Virou ${pegarPokemon(esp).replace(/-/g, " ")} por ${f.transforma - 1} turnos!`); }
    else partes.push("A transformação falhou!");
  }
  if (f.custoVida) { const c = Math.min(A.health - 1, Math.ceil(A.maxHealth * f.custoVida)); if (c > 0) { A.health -= c; partes.push(`Pagou ${c} de vida.`); } }

  if (ofensivo && !acertou) { partes.push("O golpe errou!"); esqGeral++; }
  if (temDano && acertou) {
    const golpes = f.hits || 1;
    const adA = !!(A.fx.adaptar && A.fx.adaptar.t > 0), adD = !!(D.fx.adaptar && D.fx.adaptar.t > 0);
    let m = adA ? 2 : ctx.mult, acertos = 0, refTotal = 0, absTotal = 0, crits = 0, errados = 0;
    if (!adA && f.ignoraResist && m > 0 && m < 1) m = 1;
    let extraEnergia = 0;
    if (f.explosao) { extraEnergia = Math.min(A.energy * f.explosao, Math.floor(D.maxHealth * EXPLOSAO_TETO_PCT)); A.energy = 0; partes.push("Gastou toda a energia!"); }
    let extraEsc = 0;
    if (f.estilhaca && D.fx.escudo > 0) { extraEsc += D.fx.escudo; delete D.fx.escudo; partes.push("💥 Escudo do inimigo estilhaçado!"); }
    if (f.explodeEscudo && A.fx.escudo > 0) { extraEsc += Math.floor(A.fx.escudo * f.explodeEscudo); delete A.fx.escudo; partes.push("💥 Seu escudo explodiu!"); }
    const ecoV = f.eco ? Math.floor((A.fx[f.eco.de] || 0) * f.eco.mult) : 0;
    for (let i = 0; i < golpes && D.health > 0; i++) {
      let d, direto = false;
      if (f.fixoForca) { d = Math.max(1, Math.floor(ctx.forca * f.fixoForca)); direto = true; }
      else if (f.pctMax) { d = Math.max(1, Math.ceil(D.maxHealth * f.pctMax)); direto = true; }
      else if (f.pctAtual) { d = Math.max(1, Math.ceil(D.health * f.pctAtual)); direto = true; }
      else if (f.pctMaxPropria) { d = Math.max(1, Math.ceil(A.maxHealth * f.pctMaxPropria)); direto = true; }
      else if (ecoV > 0) { d = ecoV; direto = true; }
      else {
        d = ctx.roll() * f.dano + extraEnergia / golpes + extraEsc / golpes;
        if (f.crit && Math.random() < f.crit) { d *= 2; crits++; }
        if (f.exec && D.health / D.maxHealth < f.exec.abaixo) d *= f.exec.mult;
        if (f.vinganca) d *= 1 + f.vinganca * (1 - A.health / A.maxHealth);
        if (f.cheia && D.health / D.maxHealth >= f.cheia.acima) d *= f.cheia.mult;
        if (f.vazio && D.maxEnergy > 0 && D.energy / D.maxEnergy < f.vazio.abaixo) d *= f.vazio.mult;
        if (f.porEnergiaAlvo && D.maxEnergy > 0) d *= 1 + f.porEnergiaAlvo * Math.min(1, Math.max(0, D.energy) / D.maxEnergy);
        if (f.porEnergiaPropria && A.maxEnergy > 0) d *= 1 + f.porEnergiaPropria * Math.min(1, Math.max(0, A.energy) / A.maxEnergy);
        if (f.forcaVital) d *= 1 + f.forcaVital * Math.max(0, A.health) / A.maxHealth;
        if (f.gigante && D.maxHealth > A.maxHealth) d *= 1 + f.gigante;
        if (f.roleta) d *= f.roleta[0] + Math.random() * (f.roleta[1] - f.roleta[0]);
        if (f.bonusSuper && m > 1) d *= 1 + f.bonusSuper;
        if (f.bonusResist && m > 0 && m < 1) d *= f.bonusResist;
        if (f.sobDebuff) d *= 1 + f.sobDebuff * fxContar(D.fx, FX_DEBUFFS, false);
        if (f.sinergia) d *= 1 + f.sinergia * fxContar(A.fx, FX_BUFFS, true);
        d = Math.floor(d * m);
        if (m > 0 && typeof aplicarDefesaEspecial === "function") d = aplicarDefesaEspecial(ctx.defId, d, m);
        if (m === 0) d = 0;
        if (f.pctFalta && m > 0) d += Math.floor((D.maxHealth - D.health) * f.pctFalta);
      }
      if (direto) { if (adA) d *= ADAPTAR_BONUS_DANO; if (A.fx.dupla && A.fx.dupla.t > 0) d *= duplaMultDano(m); if (D.fx.dupla && D.fx.dupla.t > 0) d = Math.max(1, d * 0.5); d = Math.max(1, Math.floor(d)); }
      let barreira = null;
      if (direto) { if (fxGuardaMaravilha(D, m)) barreira = GUARDA_NOTA; else if (fxQuebraDisfarce(D)) barreira = DISFARCE_NOTA; }
      const r = barreira ? { dmg: 0, absorvido: 0, refletido: 0, imune: false, nota: barreira } : direto ? (adD && !fxAtacanteMega(A) ? { dmg: 0, absorvido: 0, refletido: 0, imune: true } : { dmg: adD ? Math.max(1, Math.floor(d * ADAPTAR_DANO_MEGA)) : d, absorvido: 0, refletido: 0, imune: false }) : fxAtaque(A, D, d, { perfura: f.perfura, mult: m, hit: i });
      if (r.errou || r.esquivou) { errados++; if (r.esquivou) esqGeral++; continue; }
      acertos++;
      D.health = Math.max(0, D.health - r.dmg);
      total += r.dmg; absTotal += r.absorvido || 0; refTotal += r.refletido || 0;
      if (r.nota) partes.push(r.nota.trim());
    }
    if (adD) partes.push("🌀 ADAPTAR: imune, sem dano!");
    if (adA && total > 0) partes.push("🌀 Super eficaz!");
    if (golpes > 1) partes.push(`${acertos} golpe(s) acertaram${errados ? ` (${errados} errou/esquivado)` : ""}, causando ${total} de dano.`);
    else if (errados) partes.push("O golpe errou!");
    else partes.push(`Causou ${total} de dano.`);
    if (crits) partes.push(`Crítico!`);
    if (absTotal) partes.push(`🔰 Escudo absorveu ${absTotal}.`);
    if (refTotal) { const r = Math.min(refTotal, Math.max(0, A.health - 1)); A.health -= r; if (r) partes.push(`🌵 Espinhos devolveram ${r} de dano!`); }
    if (total > 0) { A.fx.ultCaus = total; D.fx.ultRec = total; }
    if (f.drena && total > 0 && selado && !avisouSelo) { partes.push("🔒 Cura selada!"); avisouSelo = true; }
    if (f.drena && total > 0 && !selado) { const c = Math.min(A.maxHealth - A.health, Math.floor(total * f.drena)); if (c > 0) { A.health += c; partes.push(`Curou ${c} de vida.`); } }
    if (total > 0 && A.fx.megaEvo && A.fx.megaEvo.turnos > 0 && window.megaPosAtaque) { const s = megaPosAtaque(total).trim(); if (s) partes.push(s); }
    if (total > 0 && D.fx.megaEvo && D.fx.megaEvo.turnos > 0 && window.megaPosDefesa) { const s = megaPosDefesa(total).trim(); if (s) partes.push(s); }
    if (f.recuo && total > 0) { const r = Math.min(Math.floor(total * f.recuo), Math.max(0, A.health - 1)); if (r > 0) { A.health -= r; partes.push(`Sofreu ${r} de recuo.`); } }
    if (f.escudoDano && total > 0) { const e = Math.floor(total * f.escudoDano); A.fx.escudo = Math.min(Math.floor(A.maxHealth), (A.fx.escudo || 0) + e); partes.push(`🔰 Ganhou escudo de ${e}.`); }
    if (f.abate && D.health <= 0) {
      const c = cura(f.abate.cura); if (c) partes.push(`🏆 Curou ${c}.`);
      const n = Math.max(0, Math.min(Math.ceil(A.maxEnergy * f.abate.energia), A.maxEnergy - A.energy)); if (n) { A.energy += n; partes.push(`🏆 +${n} de energia.`); }
    }
  }

  if (acertou) {
    if (f.fraco) { D.fx.fraco = { p: f.fraco.p, t: f.fraco.t }; partes.push(`Inimigo causa -${f.fraco.p}% de dano por ${f.fraco.t} ataques.`); }
    if (f.vuln) { D.fx.vuln = { p: f.vuln.p, t: f.vuln.t }; partes.push(`Inimigo recebe +${f.vuln.p}% de dano por ${f.vuln.t} golpes.`); }
    if (f.errar) { D.fx.errar = { p: f.errar.p, t: f.errar.t }; partes.push(`Inimigo erra ${f.errar.p}% das vezes por ${f.errar.t} ataques.`); }
    if (f.dotPct && !(D.fx.adaptar && D.fx.adaptar.t > 0)) { dot = { d: Math.max(1, Math.ceil(D.maxHealth * f.dotPct.p / 100)), t: f.dotPct.t }; partes.push(`Inimigo sofre ${dot.d} por ${dot.t} turnos.`); }
    const dotNovo = f.dotAtual ? [Math.ceil(D.health * f.dotAtual.p / 100), f.dotAtual.t] : f.dotForca ? [Math.ceil(ctx.forca * f.dotForca.p / 100), f.dotForca.t] : f.dotPropria ? [Math.ceil(A.maxHealth * f.dotPropria.p / 100), f.dotPropria.t] : null;
    if (dotNovo && !(D.fx.adaptar && D.fx.adaptar.t > 0)) { dot = { d: Math.max(1, dotNovo[0]), t: dotNovo[1] }; partes.push(`Inimigo sofre ${dot.d} por ${dot.t} turnos.`); }
    if (f.dor) { D.fx.dor = { p: f.dor.p, t: f.dor.t }; partes.push(`💔 Cada um dos próximos ${f.dor.t} ataques do inimigo custa ${f.dor.p}% da vida dele.`); }
    if (f.cansaco) { D.fx.cansaco = { p: f.cansaco.p, t: f.cansaco.t }; partes.push(`😮‍💨 Cada um dos próximos ${f.cansaco.t} ataques do inimigo gasta ${f.cansaco.p}% da energia máxima dele.`); }
    if (f.selo) { D.fx.selo = { t: f.selo.t }; partes.push(`🔒 Inimigo não consegue se curar por ${f.selo.t - 1} turnos.`); }
    if (f.dissipa) { let n = 0; FX_BUFFS.forEach((k) => { if (D.fx[k]) { delete D.fx[k]; n++; } }); if (D.fx.escudo > 0) { delete D.fx.escudo; n++; } partes.push(n ? `✨ Removeu ${n} efeito(s) positivo(s) do inimigo.` : "Inimigo não tinha efeitos positivos."); }
    if (f.rouba) { let n = 0; FX_BUFFS.forEach((k) => { if (D.fx[k] && D.fx[k].t > 0) { A.fx[k] = Object.assign({}, D.fx[k]); delete D.fx[k]; n++; } }); if (D.fx.escudo > 0) { A.fx.escudo = Math.min(Math.floor(A.maxHealth), (A.fx.escudo || 0) + D.fx.escudo); delete D.fx.escudo; n++; } partes.push(n ? `🫳 Roubou ${n} efeito(s) positivo(s) do inimigo!` : "Inimigo não tinha efeitos positivos."); }
    if (f.aprofunda) { let n = 0; FX_DEBUFFS.forEach((k) => { if (D.fx[k] && D.fx[k].t > 0) { D.fx[k].t += f.aprofunda; n++; } }); partes.push(n ? `⏳ ${n} efeito(s) negativo(s) do inimigo duram +${f.aprofunda}.` : "Inimigo não tinha efeitos negativos."); }
    if (f.transfereDebuff) { let n = 0; FX_DEBUFFS.forEach((k) => { if (A.fx[k] && A.fx[k].t > 0) { D.fx[k] = Object.assign({}, A.fx[k]); delete A.fx[k]; n++; } }); partes.push(n ? `😈 Passou ${n} efeito(s) negativo(s) para o inimigo!` : "Você não tinha efeitos negativos."); }
    if (f.drenaEnergia) { const n = Math.min(D.energy, f.drenaEnergia); D.energy -= n; partes.push(`Inimigo perdeu ${n} de energia.`); }
    if (f.drenaEnergiaPct) { const n = Math.floor(D.energy * f.drenaEnergiaPct / 100); D.energy -= n; partes.push(`Inimigo perdeu ${n} de energia (${f.drenaEnergiaPct}% da que tinha).`); }
    if (f.roubaEnergia) {
    const baseD = D.maxEnergy > 0 ? D.maxEnergy : D.energy, baseA = A.maxEnergy > 0 ? A.maxEnergy : 0;
    const tira = Math.max(0, Math.min(D.energy, Math.ceil(baseD * f.roubaEnergia / 100)));
    const ganha = Math.max(0, Math.min(tira, Math.ceil(baseA * f.roubaEnergia / 100), A.maxEnergy - A.energy));
    D.energy -= tira; A.energy += ganha; partes.push(`Tirou ${tira} de energia do inimigo e roubou ${ganha}.`);
  }
  }
  if (f.curar) { const c = cura(f.curar); if (c) partes.push(`Recuperou ${c} de vida.`); }
  if (f.curarBaixo) { const b = f.curarBaixo; const c = cura(A.health / A.maxHealth < b.abaixo ? b.pct : b.senao); if (c) partes.push(`Recuperou ${c} de vida.`); }
  if (f.energia) { const n = Math.max(0, Math.min(Math.ceil(A.maxEnergy * f.energia / 100), A.maxEnergy - A.energy)); A.energy += n; if (n) partes.push(`+${n} de energia.`); }
  if (f.escudo) { const e = Math.floor(A.maxHealth * f.escudo); A.fx.escudo = Math.min(Math.floor(A.maxHealth), (A.fx.escudo || 0) + e); partes.push(`Escudo de ${e}.`); }
  if (f.adaptar) { A.fx.adaptar = { p: 45, t: f.adaptar }; partes.push("🌀 ADAPTAR! Imune a dano e todos os ataques super eficazes por 5 turnos. Sem tipo (???)!"); }
  ["atk", "def", "esq", "regen", "espinho"].forEach((k) => { if (f[k]) A.fx[k] = { p: f[k].p, t: f[k].t }; });
  if (f.energiaPct) { const n = Math.max(0, Math.min(Math.ceil(A.maxEnergy * f.energiaPct / 100), A.maxEnergy - A.energy)); A.energy += n; if (n) partes.push(`+${n} de energia.`); }
  if (f.converteEnergia) { const fr = A.maxEnergy > 0 ? Math.max(0, A.energy) / A.maxEnergy : 0; if (fr > 0) { const c = cura(f.converteEnergia * fr); A.energy = 0; partes.push(c ? `🔄 Converteu a energia em ${c} de vida.` : "🔄 Energia gasta."); } }
  if (f.equilibraVida && A.maxHealth > 0 && D.maxHealth > 0) { const mp = (Math.max(0, A.health) / A.maxHealth + Math.max(0, D.health) / D.maxHealth) / 2; A.health = Math.max(1, Math.round(A.maxHealth * mp)); D.health = Math.max(1, Math.round(D.maxHealth * mp)); partes.push(`⚖️ Vida dos dois equilibrada em ${Math.round(mp * 100)}%.`); }
  if (f.trocaEnergia && A.maxEnergy > 0 && D.maxEnergy > 0) { const pa = Math.max(0, A.energy) / A.maxEnergy, pd = Math.max(0, D.energy) / D.maxEnergy; A.energy = Math.round(A.maxEnergy * pd); D.energy = Math.round(D.maxEnergy * pa); partes.push(`🔁 Energia trocada: você ${Math.round(pd * 100)}%, inimigo ${Math.round(pa * 100)}%.`); }
  if (f.purifica) { let n = 0; FX_DEBUFFS.forEach((k) => { if (A.fx[k]) { delete A.fx[k]; n++; } }); partes.push(n ? `✨ Removeu ${n} efeito(s) negativo(s).` : "Sem efeitos negativos para remover."); }
  if (f.prolonga) { let n = 0; FX_BUFFS.forEach((k) => { if (A.fx[k] && A.fx[k].t > 0) { A.fx[k].t += f.prolonga; n++; } }); partes.push(n ? `⏳ ${n} efeito(s) positivo(s) duram +${f.prolonga}.` : "Você não tinha efeitos positivos."); }
  if (f.escudoDobra) { const e = A.fx.escudo > 0 ? Math.min(Math.floor(A.maxHealth), A.fx.escudo * 2) : Math.floor(A.maxHealth * 0.1); A.fx.escudo = e; partes.push(`🔰 Escudo agora em ${e}.`); }
  ["crit", "extra", "vampiro", "fluxo", "cresc", "teto", "armReativa", "cargaEst", "sobrevive", "defEnergia", "regenEn", "curaTardia"].forEach((k) => { if (f[k]) { A.fx[k] = Object.assign({}, f[k]); } });
  if (f.crit) partes.push(`💥 Próximos ${f.crit.t} ataques: ${f.crit.p}% de chance de dano dobrado.`);
  if (f.extra) partes.push(`🗡️ Próximos ${f.extra.t} ataques: +${f.extra.p}% da vida máxima do alvo em dano.`);
  if (f.vampiro) partes.push(`🧛 Próximos ${f.vampiro.t} ataques curam ${f.vampiro.p}% do dano.`);
  if (f.fluxo) partes.push(`🔋 Próximos ${f.fluxo.t} ataques devolvem ${f.fluxo.p}% da energia máxima.`);
  if (f.cresc) partes.push(`📈 Próximos ${f.cresc.t} ataques: +${f.cresc.p}% de dano a mais a cada um.`);
  if (f.teto) partes.push(`🪨 Próximos ${f.teto.t} golpes tiram no máximo ${f.teto.p}% da sua vida máxima.`);
  if (f.armReativa) partes.push(`🛡️ Próximos ${f.armReativa.t} golpes viram ${f.armReativa.p}% de escudo.`);
  if (f.cargaEst) partes.push(`🔌 Próximos ${f.cargaEst.t} golpes recebidos dão ${f.cargaEst.p}% de energia.`);
  if (f.sobrevive) partes.push(`🕯️ Por ${f.sobrevive.t - 1} turnos, um golpe fatal te deixa com 1 de vida.`);
  if (f.defEnergia) partes.push(`💠 Próximos ${f.defEnergia.t} golpes: menos dano conforme a sua energia.`);
  if (f.regenEn) partes.push(`♻️ Recupera ${f.regenEn.p}% da energia máxima por ${f.regenEn.t} turnos.`);
  if (f.curaTardia) partes.push(`🌱 Daqui a ${f.curaTardia.t - 1} turnos recupera ${f.curaTardia.p}% da vida.`);
  if (f.atk) partes.push(`+${f.atk.p}% de dano por ${f.atk.t} ataque(s).`);
  if (f.def) partes.push(`-${f.def.p}% de dano recebido por ${f.def.t} golpe(s).`);
  if (f.esq) partes.push(`+${f.esq.p}% de esquiva por ${f.esq.t} ataque(s) recebido(s).`);
  if (f.regen) partes.push(`Regenera ${f.regen.p}% da vida por ${f.regen.t} turnos.`);
  if (f.espinho) partes.push(`Devolve ${f.espinho.p}% do dano por ${f.espinho.t} golpe(s).`);
  if (!ctx.mp && fxSuporteEquipeSolo(h, A)) partes.push("🤝 A equipe também recebeu o bônus!");
  return { dano: total, texto: partes.join(" "), dot, esquivou: esqGeral > 0 && total === 0 };
}

function pesoHabilidade(k) { return 100 * Math.pow(8 / Math.max(8, HABILIDADES[k].pontos), 2); }
const TODAS_52 = () => ORDEM_HABILIDADES.concat(HABILIDADES_LOJA);
function chanceHabilidade(k, lista = TODAS_52()) { return pesoHabilidade(k) / lista.reduce((t, x) => t + pesoHabilidade(x), 0) * 100; }
function sortearHabilidade(lista = TODAS_52()) {
  let r = Math.random() * lista.reduce((t, x) => t + pesoHabilidade(x), 0);
  for (const k of lista) { r -= pesoHabilidade(k); if (r < 0) return k; }
  return lista[lista.length - 1];
}
function nivelPerigo(k) {
  const p = HABILIDADES[k].pontos;
  if (p <= 10) return { nome: "Comum", cor: "#9CA3AF" };
  if (p <= 14) return { nome: "Incomum", cor: "#22C55E" };
  if (p <= 18) return { nome: "Raro", cor: "#3B82F6" };
  if (p <= 24) return { nome: "Épico", cor: "#A855F7" };
  return { nome: "Lendário", cor: "#F59E0B" };
}
const PRECO_HAB_FAIXA = { "Comum": 25, "Incomum": 45, "Raro": 80, "Épico": 150, "Lendário": 300 };
const AJUSTE_PODER_HAB = {
  golpeForte: 20, concentracao: 25, investida: 15, sacrificio: 10, esmagar: 10, ataqueTotal: 10, muralha: 15, intimidar: 10, golpeFantasma: 5, mordidaVital: 5,
  recarga: -20, segundoFolego: -15, golpeSeco: -10, areiaOlhos: -10, oferenda: -10, descansoRapido: -10, explosao: -10, execucao: -5, vinganca: -5
};
Object.assign(AJUSTE_PODER_HAB, { resistir: 15, peleDura: 10, equilibrioVital: 10, rouboBonus: 10, golpeInaugural: 5, crescendo: 5, roleta: -15, contraMare: -10, cargaEstatica: -10, aprofundar: -10, trocaEnergia: -10, transmutacao: -10 });
function precoHabilidade(k) {
  const h = HABILIDADES[k];
  if (!h) return PRECO_HABILIDADE_LOJA;
  const base = PRECO_HAB_FAIXA[nivelPerigo(k).nome] * (1 + (AJUSTE_PODER_HAB[k] || 0) / 100);
  const escala = (typeof PRECO_HABILIDADE_LOJA === "number" && PRECO_HABILIDADE_LOJA > 0 ? PRECO_HABILIDADE_LOJA : 55) / 55;
  return Math.max(5, Math.round(base * escala / 5) * 5);
}
const MULT_ENERGIA_RARIDADE = { "Comum": 1.5, "Incomum": 2, "Raro": 3, "Épico": 4, "Lendário": 5 };
function escalarEnergiaHabilidades() {
  for (const k in HABILIDADES) {
    const h = HABILIDADES[k];
    if (!h || h._energiaBase !== undefined || !(Number(h.energia) > 0)) continue;
    h._energiaBase = Number(h.energia);
    const faixa = h.exclusivo ? "Épico" : nivelPerigo(k).nome;
    h.energia = Math.max(5, Math.round(h._energiaBase * (MULT_ENERGIA_RARIDADE[faixa] || 1) * (categoriaHabObj(h) === "suporte" ? SUPORTE_ENERGIA_MULT : 1) / 5) * 5);
    if (typeof h.desc === "string") h.desc = h.desc.replace(/Custa \d+ de energia/g, `Custa ${h.energia} de energia`);
  }
}
function htmlPerigo(k, lista) {
  if (HABILIDADES[k].exclusivo) return `<em style="color:#E5E7EB;font-style:normal;font-weight:bold">❓ Exclusiva: ${pegarPokemon(HABILIDADES[k].exclusivo).replace(/^./, (c) => c.toUpperCase())}</em>`;
  const n = nivelPerigo(k);
  return `<em style="color:${n.cor};font-style:normal;font-weight:bold">${n.nome} · ${formatarChance(chanceHabilidade(k, lista))}</em>`;
}
const habilidadesGuardadas = JSON.parse(localStorage.getItem("habilidadesGuardadas") || "{}");
function salvarHabilidadesGuardadas() { localStorage.setItem("habilidadesGuardadas", JSON.stringify(habilidadesGuardadas)); }
function guardarHabilidade(k) { habilidadesGuardadas[k] = (habilidadesGuardadas[k] || 0) + 1; salvarHabilidadesGuardadas(); }
function ensinarHabilidade(id, k) {
  if (!HABILIDADES[k] || !(habilidadesGuardadas[k] > 0)) return false;
  if (document.querySelector(".game")?.classList.contains("multiplayer-active")) return false;
  const d = dadosHabilidades(id);
  if (d.desbloqueadas.includes(k)) return false;
  d.desbloqueadas.push(k);
  habilidadesGuardadas[k]--; if (habilidadesGuardadas[k] <= 0) delete habilidadesGuardadas[k];
  salvarHabilidades(); salvarHabilidadesGuardadas();
  return true;
}
function garantirAdaptarArceus() {
  if (typeof inventario === "undefined") return;
  inventario.forEach((id) => {
    const k = EXCLUSIVAS_ESPECIE[especieDe(id)];
    if (!k) return;
    const d = dadosHabilidades(id);
    if (!d.desbloqueadas.includes(k)) { d.desbloqueadas.push(k); if (!d.equipadas[0] && !d.equipadas.includes(k)) { d.equipadas[0] = k; d.equipada = k; } salvarHabilidades(); }
  });
}
function adaptarAtivo(id) {
  try { return (especieDe(id) === 493 || (typeof dittoFormaId === "function" && dittoFormaId(id) === 493)) && (typeof dittoFormaId === "function" ? dittoFormaId(playerId) : especieDe(playerId)) === 493 && !!(fxJogador[playerId] && fxJogador[playerId].adaptar && fxJogador[playerId].adaptar.t > 0); } catch (e) { return false; }
}
function adaptarMult(m, tipoGolpe) {
  if (adaptarAtivo(playerId)) return 2;
  const ta = fxJogador[playerId] && fxJogador[playerId].tipoAdapt;
  if (ta && ta.t > 0 && tiposPokemon(enemyId).includes(ta.tipo)) m = Math.max(m, 2);
  return typeof exclusivaDefesaTipoInimigo === "function" ? exclusivaDefesaTipoInimigo(m, tipoGolpe) : m;
}
function fxAtualizarTipoJogador() {
  const el = document.getElementById("playerType");
  if (el) el.innerHTML = `Tipo: ${htmlTiposPokemon(playerId)}`;
}
function habilidadeInicial(chave, forcada) {
  const d = dadosHabilidades(chave);
  d.desbloqueadas = d.desbloqueadas.filter((x) => x !== "megaEvolucao");
  if (d.desbloqueadas.length > 0) return null;
  const ataques = TODAS_52().filter((x) => HABILIDADES[x] && !HABILIDADES[x].exclusivo && categoriaHab(x) === "ataque");
  const k = EXCLUSIVAS_ESPECIE[especieDe(chave)] || (forcada && HABILIDADES[forcada] && !HABILIDADES[forcada].exclusivo ? forcada : sortearHabilidade(ataques));
  d.desbloqueadas.push(k);
  organizarSlotsHab(d, true); // 1 ataque, 1 controle e 1 suporte
  salvarHabilidades();
  return k;
}

const habilidadesPokemon = JSON.parse(localStorage.getItem("habilidadesPokemon") || "{}");
function salvarHabilidades() {
  for (const k in habilidadesPokemon) { const d = habilidadesPokemon[k]; if (d && Array.isArray(d.equipadas)) d.equipada = d.equipadas[0] || null; }
  localStorage.setItem("habilidadesPokemon", JSON.stringify(habilidadesPokemon));
}

// ===== SUPORTE: mais caro, um pouco mais forte e compartilhado com a equipe / parceiro da Raid =====
const SUPORTE_ENERGIA_MULT = 1.2;  // +20% no custo de energia
const SUPORTE_EFEITO_MULT = 1.15;  // +15% na força do efeito
const SUPORTE_NOTA_DESC = " 🤝 Os efeitos com duração valem para a equipe toda; na Raid em dupla, o parceiro também recebe (e o Pokémon dele em campo ganha cura, energia e escudo).";
function suporteCompartilha(h) {
  if (!h || categoriaHabObj(h) !== "suporte") return false;
  const f = h.fx || {};
  if (f.custoVida || f.converteEnergia || f.prolonga || f.escudoDobra) return false; // efeitos só do próprio Pokémon
  return FX_BUFFS.some((k) => f[k]) || !!(f.curar || f.curarBaixo || f.energia || f.energiaPct || f.escudo || f.purifica);
}
function reforcarSuporte() {
  for (const k in HABILIDADES) {
    const h = HABILIDADES[k];
    if (!h || h._reforcado || categoriaHabObj(h) !== "suporte" || !h.fx) continue;
    h._reforcado = true;
    const f = h.fx, trocas = [];
    const frac = (v) => { const n = Math.max(Math.round((v + 0.01) * 100) / 100, Math.round(v * SUPORTE_EFEITO_MULT * 100) / 100); trocas.push([Math.round(v * 100), Math.round(n * 100)]); return n; };
    const inteiro = (v, teto = 100) => { const n = Math.min(teto, Math.max(v + 1, Math.round(v * SUPORTE_EFEITO_MULT))); if (n !== v) trocas.push([v, n]); return n; };
    const dur = (o, a, b) => { o.t = b; return [a, b]; };
    if (f.curar) f.curar = frac(f.curar);
    if (f.escudo) f.escudo = frac(f.escudo);
    if (f.converteEnergia) f.converteEnergia = frac(f.converteEnergia);
    if (f.curarBaixo) { f.curarBaixo.pct = frac(f.curarBaixo.pct); f.curarBaixo.senao = frac(f.curarBaixo.senao); }
    if (f.energia) f.energia = inteiro(f.energia);
    const limites = { def: 80, esq: 80, crit: 90 };
    ["atk", "def", "esq", "regen", "espinho", "crit", "extra", "vampiro", "fluxo", "cresc", "armReativa", "cargaEst", "regenEn", "curaTardia"].forEach((x) => {
      if (f[x] && f[x].p < 100) f[x].p = inteiro(f[x].p, limites[x] || 100);
    });
    if (f.teto) { const n = Math.min(f.teto.p - 1, Math.round(f.teto.p * 0.85)); trocas.push([f.teto.p, n]); f.teto.p = n; } // teto menor = mais proteção
    let desc = String(h.desc || "");
    const fichas = [];
    trocas.forEach(([a, b]) => { desc = desc.replace(new RegExp("(?<![\\d,.])" + a + "%"), () => { fichas.push(b + "%"); return "\u0000" + (fichas.length - 1) + "\u0000"; }); });
    desc = desc.replace(/\u0000(\d+)\u0000/g, (_, i) => fichas[Number(i)]);
    // casos especiais (número no texto não é só uma porcentagem)
    if (k === "concentracao") { f.atk.p = 115; desc = "Seu próximo ataque causa 115% a mais de dano."; }
    if (k === "crescendo") { const p = f.cresc.p; desc = `Seus próximos 4 ataques ficam cada vez mais fortes: +${p}%, +${p * 2}%, +${p * 3}% e +${p * 4}% de dano.`; }
    if (k === "armaduraEnergia") { f.defEnergia.t = 4; desc = desc.replace("próximos 3 golpes", "próximos 4 golpes"); }
    if (k === "resistir") { f.sobrevive.t = 6; desc = desc.replace("Por 4 turnos", "Por 5 turnos"); }
    if (k === "prolongar") { f.prolonga = 3; desc = desc.replace("+2 turnos", "+3 turnos"); }
    h.desc = desc + (suporteCompartilha(h) ? SUPORTE_NOTA_DESC : "");
  }
}
// copia os efeitos com duração (bônus) que a habilidade acabou de aplicar em A para o objeto de efeitos do aliado
function fxBuffsPara(h, origem, destino) {
  const f = h.fx || {}; let n = 0;
  FX_BUFFS.forEach((k) => { if (f[k] && origem && origem[k]) { destino[k] = Object.assign({}, origem[k]); n++; } });
  return n;
}
// ganhos imediatos (cura, energia, escudo, limpeza) para um aliado { health, maxHealth, energy, maxEnergy, fx }
function fxInstantesPara(h, B) {
  const f = h.fx || {}; if (!B || !(B.health > 0)) return 0;
  B.fx = B.fx || {}; let n = 0;
  const selado = !!(B.fx.selo && B.fx.selo.t > 0);
  const cura = (fr) => { if (selado) return; const c = Math.min(B.maxHealth - B.health, Math.max(1, Math.ceil(B.maxHealth * fr))); if (c > 0) { B.health += c; n++; } };
  const ener = (pc) => { if (!(B.maxEnergy > 0)) return; const e = Math.min(Math.ceil(B.maxEnergy * pc / 100), B.maxEnergy - B.energy); if (e > 0) { B.energy += e; n++; } };
  if (f.curar) cura(f.curar);
  if (f.curarBaixo) cura(B.health / B.maxHealth < f.curarBaixo.abaixo ? f.curarBaixo.pct : f.curarBaixo.senao);
  if (f.energia) ener(f.energia);
  if (f.energiaPct) ener(f.energiaPct);
  if (f.escudo) { B.fx.escudo = Math.min(Math.floor(B.maxHealth), (B.fx.escudo || 0) + Math.floor(B.maxHealth * f.escudo)); n++; }
  if (f.purifica) FX_DEBUFFS.forEach((x) => { if (B.fx[x]) { delete B.fx[x]; n++; } });
  return n;
}
// Duelo/Raid: bônus com duração vão para o resto da equipe de quem usou
function fxSuporteEquipe(h, A, mons) {
  if (!suporteCompartilha(h) || !A || !A.fx || !Array.isArray(mons)) return 0;
  let n = 0;
  mons.forEach((m) => { if (m && m !== A && m.health > 0 && !m.merged) { m.fx = m.fx || {}; if (fxBuffsPara(h, A.fx, m.fx)) n++; } });
  return n;
}
// Raid em dupla: o parceiro recebe os bônus (equipe toda) e os ganhos imediatos no Pokémon em campo
function fxSuporteParceiro(h, A, parceiro) {
  if (!suporteCompartilha(h) || !A || !A.fx || !parceiro || !Array.isArray(parceiro.mons)) return 0;
  let n = 0;
  parceiro.mons.forEach((m, i) => {
    if (!m || !(m.health > 0) || m.merged) return;
    m.fx = m.fx || {};
    const b = fxBuffsPara(h, A.fx, m.fx);
    const q = i === parceiro.active ? fxInstantesPara(h, m) : 0;
    if (b || q) n++;
  });
  return n;
}
// Jogo solo em modo equipe: bônus com duração ficam esperando nos Pokémon do banco
function fxSuporteEquipeSolo(h, A) {
  if (!A || !A.ehJogador || !suporteCompartilha(h) || typeof teamMode === "undefined" || !teamMode || !Array.isArray(teamMembers)) return 0;
  let n = 0;
  teamMembers.forEach((id) => {
    if (id === playerId || !(Number((pokemonStats[id] || {}).health ?? 1) > 0)) return;
    fxJogador[id] = fxJogador[id] || {};
    if (fxBuffsPara(h, A.fx, fxJogador[id])) n++;
  });
  return n;
}
const NUM_SLOTS_HABILIDADE = 3;
// Cada slot aceita só um tipo de habilidade: 1 = ataque (dano), 2 = controle (enfraquecer o inimigo), 3 = suporte (cura, buff, escudo, energia)
const SLOTS_CATEGORIA = ["ataque", "controle", "suporte"];
const CATEGORIAS_HAB = {
  ataque: { nome: "Ataque", icone: "⚔️", cor: "#EF4444", dica: "habilidades de dano" },
  controle: { nome: "Controle", icone: "🎯", cor: "#A855F7", dica: "enfraquecem o inimigo" },
  suporte: { nome: "Suporte", icone: "🛡️", cor: "#22C55E", dica: "cura, buffs, escudo e energia" }
};
const FX_CONTROLE = ["fraco", "vuln", "errar", "drenaEnergia", "drenaEnergiaPct", "roubaEnergia", "dor", "cansaco", "selo", "dissipa", "rouba", "aprofunda", "transfereDebuff", "trocaEnergia", "equilibraVida", "dotPct", "dotAtual", "dotForca", "dotPropria"];
function categoriaHab(k) { return categoriaHabObj(HABILIDADES[k]); }
function categoriaHabObj(h) {
  if (!h) return null;
  if (h.exclusivo) return "livre"; // exclusivas de espécie (Arceus, Ditto) cabem em qualquer slot
  if (h.dot) return "ataque";
  if (h.refletir || h.atordoar) return "controle";
  const f = h.fx || {};
  const temDano = f.dano > 0 || f.fixoForca || f.pctMax || f.pctAtual || f.pctMaxPropria;
  const debuff = FX_CONTROLE.some((x) => f[x]);
  if (temDano) return debuff && f.dano !== undefined && f.dano < 0.8 ? "controle" : "ataque";
  return debuff ? "controle" : "suporte";
}
function slotAceitaHab(k, i) { const c = categoriaHab(k); return c === "livre" || c === SLOTS_CATEGORIA[i]; }
// Arruma os slots conforme a categoria: tira o que está no slot errado, encaixa o que já foi aprendido e (opcional) sorteia o que faltar
function organizarSlotsHab(d, sortear) {
  d.equipadas = d.equipadas.map((k, i) => (k && HABILIDADES[k] && slotAceitaHab(k, i) ? k : null));
  d.desbloqueadas.forEach((x) => {
    if (!HABILIDADES[x] || d.equipadas.includes(x)) return;
    const i = [0, 1, 2].find((n) => !d.equipadas[n] && slotAceitaHab(x, n));
    if (i !== undefined) d.equipadas[i] = x;
  });
  if (sortear) {
    for (let i = 0; i < NUM_SLOTS_HABILIDADE; i++) {
      if (d.equipadas[i]) continue;
      const livres = TODAS_52().filter((x) => HABILIDADES[x] && !HABILIDADES[x].exclusivo && !d.desbloqueadas.includes(x) && categoriaHab(x) === SLOTS_CATEGORIA[i]);
      if (!livres.length) continue;
      const n = sortearHabilidade(livres);
      d.desbloqueadas.push(n); d.equipadas[i] = n;
    }
  }
  d.equipada = d.equipadas[0] || null;
}
function dadosHabilidades(id) {
  if (!habilidadesPokemon[id]) habilidadesPokemon[id] = { desbloqueadas: [], equipada: null, equipadas: [null, null, null] };
  const d = habilidadesPokemon[id];
  if (d.pontos && typeof d.pontos === "object") { // migração: antes habilidades custavam pontos de UP; devolve o que estava parado
    let volta = 0;
    for (const k in d.pontos) if (!(d.desbloqueadas || []).includes(k)) volta += Number(d.pontos[k]) || 0;
    delete d.pontos;
    if (volta > 0 && typeof pokemonPoints !== "undefined") { pokemonPoints[id] = pontosDe(id) + volta; salvarPontos(); }
    salvarHabilidades();
  }
  if (!Array.isArray(d.equipadas)) d.equipadas = [d.equipada || null, null, null];
  while (d.equipadas.length < NUM_SLOTS_HABILIDADE) d.equipadas.push(null);
  if (d.equipadas.length > NUM_SLOTS_HABILIDADE) d.equipadas.length = NUM_SLOTS_HABILIDADE;
  const vistos = new Set();
  d.equipadas = d.equipadas.map((k, i) => { if (!k || vistos.has(k) || (HABILIDADES[k] && !slotAceitaHab(k, i))) return null; vistos.add(k); return k; });
  return d;
}
function habilidadeDesbloqueada(id, chave) { return dadosHabilidades(id).desbloqueadas.includes(chave); }
function habilidadesEquipadas(id = playerId) {
  const d = habilidadesPokemon[id];
  const multi = !!document.querySelector(".game")?.classList.contains("multiplayer-active");
  const copiada = typeof dittoHabilidadeCopiada === "function" ? dittoHabilidadeCopiada(id) : null;
  const eq = d && Array.isArray(d.equipadas) ? d.equipadas : [d && d.equipada || null, null, null];
  const vistos = new Set();
  return [0, 1, 2].map((i) => {
    let k = i === 0 && copiada ? copiada : eq[i];
    if (!k || !HABILIDADES[k] || (!(i === 0 && copiada) && !(d && d.desbloqueadas.includes(k)))) return null;
    if (HABILIDADES[k].soSolo && multi) return null;
    if (vistos.has(k)) return null;
    vistos.add(k);
    return k;
  });
}
function habilidadeNoSlot(id, i) { return habilidadesEquipadas(id)[i] || null; }
function habilidadeEquipada(id = playerId) { return habilidadeNoSlot(id, 0); }
function mpSlotsHabilidade(id) {
  return habilidadesEquipadas(id).map((k) => (k && HABILIDADES[k] && !HABILIDADES[k].soSolo ? k : ""));
}
function slotDaHabilidade(id, chave) { return dadosHabilidades(id).equipadas.indexOf(chave); }
function custoEnergiaSlot2(id = playerId) {
  const h = habilidadeEquipada(id);
  return h ? HABILIDADES[h].energia : ENERGIA_ATAQUE_PESADO;
}
function nomeSlot2(id = playerId) {
  const h = habilidadeEquipada(id);
  return h ? HABILIDADES[h].nome : "Ataque pesado";
}

const cooldownsHabilidades = JSON.parse(localStorage.getItem("cooldownsHabilidades") || "{}");
function salvarCooldownsHab() { try { localStorage.setItem("cooldownsHabilidades", JSON.stringify(cooldownsHabilidades)); } catch (e) {} }
function cooldownHab(id, k) { return Number((cooldownsHabilidades[id] || {})[k] || 0); }
function definirCooldownHab(id, k, n) {
  const c = (cooldownsHabilidades[id] = cooldownsHabilidades[id] || {});
  if (n > 0) c[k] = n; else delete c[k];
  if (!Object.keys(c).length) delete cooldownsHabilidades[id];
  salvarCooldownsHab();
}
function temCooldownAtivo(id = playerId) { return Object.keys(cooldownsHabilidades[id] || {}).length > 0 || (typeof cooldownAtaquePesado === "function" && cooldownAtaquePesado(id) > 0); }
function passarCooldownsHab(id = playerId, exceto = null, qtd = 1) {
  const c = cooldownsHabilidades[id];
  if (c) {
    for (const k of Object.keys(c)) { if (k === exceto) continue; c[k] = Math.max(0, c[k] - qtd); if (c[k] <= 0) delete c[k]; }
    if (!Object.keys(c).length) delete cooldownsHabilidades[id];
  }
  salvarCooldownsHab();
  if (exceto !== "pesado" && typeof cooldownsAtaquePesado !== "undefined" && Number(cooldownsAtaquePesado[id]) > 0) {
    cooldownsAtaquePesado[id] = Math.max(0, Number(cooldownsAtaquePesado[id]) - qtd);
    localStorage.setItem("cooldownsAtaquePesado", JSON.stringify(cooldownsAtaquePesado));
  }
}
function limparCooldownsHab(id) { delete cooldownsHabilidades[id]; salvarCooldownsHab(); }
function migrarCooldownsHab(origem, destino) {
  if (cooldownsHabilidades[origem]) { cooldownsHabilidades[destino] = cooldownsHabilidades[origem]; delete cooldownsHabilidades[origem]; salvarCooldownsHab(); }
}
function cooldownSlot(id, i) {
  const k = habilidadeNoSlot(id, i);
  return k ? cooldownHab(id, k) : (i === 0 && typeof cooldownAtaquePesado === "function" ? cooldownAtaquePesado(id) : 0);
}

function iconeHab(k) {
  const h = HABILIDADES[k] || {};
  if (h.exclusivo) return "🌟";
  const t = Object.keys(h.fx || {}).join(" ") + (h.dot ? " dot" : "") + (h.refletir ? " refletir" : "") + (h.atordoar ? " atordoar" : "");
  const m = [[/refletir/, "🪞"], [/atordoar|selo/, "💫"], [/perfura/, "🗡️"], [/vampiro|roubaEnergia|drena/, "🩸"], [/dot|dor|queim/, "🔥"], [/curar|regen|cura/, "💚"], [/escudo|def|sobrevive|armReativa|espinho/, "🛡️"], [/esq/, "💨"], [/fraco|vuln|errar|cansaco/, "☠️"], [/energia|fluxo|recarga/, "⚡"], [/atk|crit|extra|cresc/, "💥"], [/dano|hits/, "⚔️"]];
  for (const [r, i] of m) if (r.test(t)) return i;
  return "✨";
}
function pontosNaHabilidade(id, chave) { return Number((dadosHabilidades(id).pontos || {})[chave] || 0); }

function investirPontosHabilidade(id, chave, qtd = 1) {
  const h = HABILIDADES[chave];
  return false; // desativado: habilidades não usam mais pontos de UP
  if (!h || !id || habilidadeDesbloqueada(id, chave)) return false;
  if (document.querySelector(".game")?.classList.contains("multiplayer-active")) return false;
  const d = dadosHabilidades(id);
  d.pontos = d.pontos || {};
  const n = Math.min(qtd, pontosDe(id), h.pontos - pontosNaHabilidade(id, chave));
  if (n <= 0) return false;
  pokemonPoints[id] = pontosDe(id) - n; salvarPontos();
  d.pontos[chave] = pontosNaHabilidade(id, chave) + n;
  if (d.pontos[chave] >= h.pontos) d.desbloqueadas.push(chave);
  salvarHabilidades();
  return true;
}

function equiparHabilidade(id, chave, slot = 0) {
  const d = dadosHabilidades(id);
  if (!(slot >= 0 && slot < NUM_SLOTS_HABILIDADE)) return false;
  if (document.querySelector(".game")?.classList.contains("multiplayer-active")) return false;
  if (chave) {
    if (!d.desbloqueadas.includes(chave)) return false;
    if (!slotAceitaHab(chave, slot)) return false; // cada slot só aceita a sua categoria
    const outro = d.equipadas.indexOf(chave);
    if (outro >= 0 && outro !== slot) return false;
  }
  d.equipadas[slot] = chave || null;
  d.equipada = d.equipadas[0] || null;
  salvarHabilidades();
  atualizarBotaoSlot2();
  return true;
}

function migrarHabilidades(origem, destino) {
  if (habilidadesPokemon[origem]) {
    habilidadesPokemon[destino] = habilidadesPokemon[origem];
    delete habilidadesPokemon[origem];
    salvarHabilidades();
  }
  migrarCooldownsHab(origem, destino);
}

let efeitosInimigo = { dotDano: 0, dotTurnos: 0, atordoado: 0, fx: {} };
const fxJogador = {};
function fxDoJogador() {
  if (!fxJogador[playerId]) { fxJogador[playerId] = {}; if (typeof exclusivasInicioJogador === "function") exclusivasInicioJogador(fxJogador[playerId]); }
  return fxJogador[playerId];
}
const espelhoAtivo = {};
let avisoEfeito = "";
const CHANCE_HABILIDADE_INIMIGO = 0.30;
let habilidadeInimigo = null;
let cdInimigo = 0;
let dotJogador = { dano: 0, turnos: 0 };
let espelhoInimigo = false;

const CHANCE_EXCLUSIVA_INIMIGO = 1;
function sorteioHabilidadeInimigo() {
  const esp = typeof enemyId !== "undefined" ? especieDe(enemyId) : 0, unica = EXCLUSIVAS_ESPECIE[esp];
  if (unica && (esp === 493 || Math.random() < CHANCE_EXCLUSIVA_INIMIGO)) return unica;
  return sortearHabilidade();
}
function resetarEfeitosInimigo() {
  efeitosInimigo = { dotDano: 0, dotTurnos: 0, atordoado: 0, fx: {} };
  for (const k in fxJogador) delete fxJogador[k];
  habilidadeInimigo = sorteioHabilidadeInimigo();
  cdInimigo = 0; dotJogador = { dano: 0, turnos: 0 }; espelhoInimigo = false;
  window.turnosInimigoLuta = 0;
  if (typeof exclusivasNovoInimigo === "function") exclusivasNovoInimigo();
}
function refletirEspelhoInimigo(dano) {
  if (!espelhoInimigo || !(dano > 0)) return 0;
  espelhoInimigo = false;
  const r = Math.min(dano, Math.max(0, playerHealth - 1));
  playerHealth -= r;
  return Math.max(1, r);
}
function fxProxyJogador() {
  return { ehJogador: true, get health() { return playerHealth; }, set health(v) { playerHealth = v; }, get maxHealth() { return playerMaxHealth; },
    get energy() { return playerEnergy; }, set energy(v) { playerEnergy = v; }, get maxEnergy() { return playerMaxEnergy; },
    get fx() { return fxDoJogador(); }, set fx(v) { fxJogador[playerId] = v; } };
}
function fxProxyInimigo() {
  return { get health() { return enemyHealth; }, set health(v) { enemyHealth = v; }, get maxHealth() { return enemyMaxHealth; },
    get energy() { return enemyEnergy; }, set energy(v) { enemyEnergy = v; }, get maxEnergy() { return enemyMaxEnergy; },
    get fx() { return efeitosInimigo.fx; }, set fx(v) { efeitosInimigo.fx = v; } };
}
// Golpe que tira 50% ou mais da vida MÁXIMA do alvo conta como SUPER EFICAZ (mesmo que o tipo seja neutro/fraco)
const DANO_SUPER_PCT = 0.5;
function multPorDano(mult, dano, vidaMax) {
  mult = Number(mult);
  if (mult > 1) return mult;
  return (Number(dano) > 0 && Number(vidaMax) > 0 && Number(dano) >= Number(vidaMax) * DANO_SUPER_PCT) ? 2 : mult;
}
window.multPorDano = multPorDano;
function fxJogadorAtaca(danoBase, multTipo) {
  if (typeof dittoRegistrarAtaque === "function") dittoRegistrarAtaque();
  const r = fxAtaque(fxProxyJogador(), fxProxyInimigo(), danoBase, { mult: multTipo });
  multTipo = multPorDano(multTipo, r.dmg, enemyMaxHealth);
  if (typeof megaRegistrarAtaque === "function") megaRegistrarAtaque(multTipo);
  let t = "";
  if (r.dmg > 0 && window.megaPosAtaque) t += megaPosAtaque(r.dmg);
  if (r.dmg > 0 && window.megaSuperMG) t += megaSuperMG(multTipo);
  if (r.errou) t += " Seu ataque errou!"; else if (r.esquivou) t += " O inimigo esquivou!";
  if (r.absorvido) t += ` 🔰 Escudo absorveu ${r.absorvido}.`;
  if (r.nota) t += r.nota;
  if (r.refletido) { const x = Math.min(r.refletido, Math.max(0, playerHealth - 1)); playerHealth -= x; if (x) t += ` 🌵 Espinhos devolveram ${x}!`; }
  return { dmg: r.dmg, texto: t, mult: multTipo, esquivou: !!r.esquivou };
}
function fxInimigoAtaca(danoBase, mult) {
  const r = fxAtaque(fxProxyInimigo(), fxProxyJogador(), danoBase, { mult });
  let t = "";
  if (r.dmg > 0 && window.megaPosDefesa) t += megaPosDefesa(r.dmg);
  if (r.imune) t += " 🌀 ADAPTAR: imune! Não levou dano."; else if (r.errou) t += " O ataque errou!"; else if (r.esquivou) t += " Você esquivou!";
  if (r.absorvido) t += ` 🔰 Escudo absorveu ${r.absorvido}.`;
  if (r.nota) t += r.nota;
  if (r.refletido) { const x = Math.min(r.refletido, Math.max(0, enemyHealth - 1)); enemyHealth -= x; if (x) t += ` 🌵 Espinhos devolveram ${x}!`; }
  return { dmg: r.dmg, texto: t, mult: multPorDano(mult, r.dmg, playerMaxHealth), esquivou: !!r.esquivou };
}

function aplicarDotInimigo() {
  const e = efeitosInimigo;
  if (e.dotTurnos <= 0 || enemyHealth <= 0) return 0;
  const dano = Math.min(e.dotDano, enemyHealth);
  e.dotTurnos--;
  enemyHealth -= dano;
  atualizarVida();
  return dano;
}

function iconesEfeitos(lado) {
  if (lado === "enemy") {
    let t = "";
    if (efeitosInimigo.dotTurnos > 0) t += ` 🔥${efeitosInimigo.dotTurnos}`;
    if (efeitosInimigo.atordoado > 0) t += ` ⚡${efeitosInimigo.atordoado}`;
    if (espelhoInimigo) t += " 🪞";
    return t + iconesFx(efeitosInimigo.fx);
  }
  return (espelhoAtivo[playerId] ? " 🪞" : "") + (dotJogador.turnos > 0 ? ` 🔥${dotJogador.turnos}` : "") + iconesFx(fxJogador[playerId]);
}

function atualizarBotaoSlot2() {
  const b = document.getElementById("attackButton2");
  if (!b || document.querySelector(".game")?.classList.contains("multiplayer-active")) return;
  const eq = habilidadesEquipadas();
  b.textContent = eq[0] ? HABILIDADES[eq[0]].nome.toUpperCase() : "ATAQUE 2";
  [1, 2].forEach((i) => {
    const bt = document.getElementById("skillButton" + (i + 1));
    if (!bt) return;
    const k = eq[i];
    bt.style.display = k ? "" : "none";
    if (!k) return;
    bt.disabled = false;
    bt.textContent = HABILIDADES[k].nome.toUpperCase();
    const pronto = playerEnergy >= HABILIDADES[k].energia && cooldownHab(playerId, k) <= 0 && playerHealth > 0 && enemyHealth > 0;
    bt.classList.toggle("heavy-ready", pronto);
    bt.classList.toggle("heavy-unready", !pronto);
  });
}
function cliqueSlotHabilidade(i) {
  if (document.querySelector(".game")?.classList.contains("multiplayer-active")) {
    const mmDuelo = window.mpMonAtual?.();
    const kDuelo = mmDuelo && typeof mpSkillsDe === "function" ? mpSkillsDe(mmDuelo)[i] : habilidadeNoSlot(playerId, i);
    if (kDuelo) window.mpAttack?.("skill", kDuelo, i);
    return;
  }
  const k = habilidadeNoSlot(playerId, i);
  if (!k) return;
  if (window.exclusivasEscolha?.(k)) return;
  usarHabilidadeSolo(k);
}
window.mpSlotsExtraUI = function (mm, liberado) {
  const lista = typeof mpSkillsDe === "function" ? mpSkillsDe(mm) : [mm.skill || "", "", ""];
  [1, 2].forEach((i) => {
    const bt = document.getElementById("skillButton" + (i + 1));
    if (!bt) return;
    const k = lista[i], h = k && HABILIDADES[k] && !HABILIDADES[k].soSolo ? HABILIDADES[k] : null;
    bt.style.display = h ? "" : "none";
    if (!h) return;
    bt.textContent = h.nome.toUpperCase();
    bt.disabled = !liberado;
    const pronto = !!liberado && mm.energy >= h.energia && Number(mm[MP_CD_CAMPOS[i]] || 0) <= 0;
    bt.classList.toggle("heavy-ready", pronto);
    bt.classList.toggle("heavy-unready", !pronto);
  });
};
document.getElementById("skillButton2")?.addEventListener("click", () => cliqueSlotHabilidade(1));
document.getElementById("skillButton3")?.addEventListener("click", () => cliqueSlotHabilidade(2));

async function usarHabilidadeSolo(chave, chaveSlot = chave) {
  const h = HABILIDADES[chave];
  const status = document.getElementById("statusText");
  if (attacking || playerHealth <= 0 || enemyHealth <= 0) return;
  if (tempoRecuperacao(playerId) > 0) { status.textContent = "Este Pokémon não pode lutar agora."; return; }
  const cdSlot = cooldownHab(playerId, chaveSlot);
  if (cdSlot > 0) { status.textContent = `${h.nome} disponível em ${cdSlot} turno${cdSlot > 1 ? "s" : ""}.`; return; }
  if (playerEnergy < h.energia) { status.textContent = `Energia insuficiente para ${h.nome}! (${h.energia})`; return; }

  await Promise.race([
    Promise.all([carregarTiposPokemon(playerId), carregarTiposPokemon(enemyId)]),
    new Promise((r) => setTimeout(r, 600))
  ]);
  attacking = true;
  const epoca = window.batalhaEpoca;
  if (typeof dittoRegistrarAtaque === "function" && !(h.fx && h.fx.transforma) && (h.dot || (h.fx && (h.fx.dano || h.fx.fixoForca || h.fx.pctMax || h.fx.pctAtual || h.fx.pctMaxPropria)))) dittoRegistrarAtaque();
  const megaContaAtaque = !!(h.dot || (h.fx && (h.fx.dano || h.fx.fixoForca || h.fx.pctMax || h.fx.pctAtual || h.fx.pctMaxPropria)));
  playerEnergy -= h.energia;
  passarCooldownsHab(playerId, chaveSlot);
  definirCooldownHab(playerId, chaveSlot, h.cooldown);
  atualizarVida();

  const player = document.getElementById("playerSprite");
  const enemy = document.getElementById("enemySprite");
  const attackButton = document.getElementById("attackButton");
  attackButton.disabled = true;
  status.textContent = `${pegarPokemon(playerId)} usou ${h.nome}!`;
  player.classList.remove("attacking"); enemy.classList.remove("hit"); void player.offsetWidth;
  player.classList.add("attacking");

  setTimeout(() => {
    if (epoca !== window.batalhaEpoca) return;
    let texto = `${pegarPokemon(playerId)} usou ${h.nome}!`;
    const esqDot = h.dot && Math.random() * 100 < Math.max(0, (window.inimigoEvasao ? window.inimigoEvasao() : 0) - (typeof sorteDe === "function" ? sorteDe(playerId) : 0));
    if (esqDot) {
      mostrarEficacia("enemy", "esquivou");
      texto += ` ${pegarPokemon(enemyId)} esquivou!`;
    } else if (h.dot) {
      enemy.classList.add("hit");
      const tipos = tiposPokemon(playerId);
      const tipoGolpe = tipos[Math.floor(Math.random() * tipos.length)] || "normal";
      const mult = adaptarMult(multiplicadorTipo(tipoGolpe, tiposPokemon(enemyId)), tipoGolpe);
      const dano = aplicarDefesaEspecial(enemyId, Math.floor((1 + Math.floor(Math.random() * playerStrength)) * mult * (fxDoJogador().dupla ? duplaMultDano(mult) : 1)), mult);
      const multS = multPorDano(mult, dano, enemyMaxHealth);
      mostrarEficacia("enemy", multS);
      if (megaContaAtaque && typeof megaRegistrarAtaque === "function") megaRegistrarAtaque(multS);
      const refl = refletirEspelhoInimigo(dano);
      if (refl) texto += ` 🪞 ${pegarPokemon(enemyId)} devolveu o golpe! ${refl} de dano voltou!`;
      else { enemyHealth = Math.max(0, enemyHealth - dano); if (dano > 0 && window.megaSuperMG) texto += megaSuperMG(multS); }
      efeitosInimigo.dotDano = h.dot.dano;
      efeitosInimigo.dotTurnos = h.dot.turnos;
      texto += ` Causou ${dano} de dano e ${pegarPokemon(enemyId)} vai sofrer ${h.dot.dano} por ${h.dot.turnos} turnos!`;
    } else if (h.fx && h.fx.transforma) {
      texto = typeof dittoAplicarTransformacao === "function" ? dittoAplicarTransformacao(h.fx.transforma) : texto;
    } else if (h.fx) {
      enemy.classList.add("hit");
      const tipos = tiposPokemon(playerId);
      const tipoGolpe = (typeof GOLPES_ATIVOS !== "undefined" && GOLPES_ATIVOS && h.tipo) || tipos[Math.floor(Math.random() * tipos.length)] || "normal";
      const mult = adaptarMult(multiplicadorTipo(tipoGolpe, tiposPokemon(enemyId)), tipoGolpe);
      let mod = null;
      const r = fxUsarHabilidade(h, fxProxyJogador(), fxProxyInimigo(), {
        roll: () => { if (mod === null) mod = fatorForca() * honraFatorDefesaInimigo(); return (1 + Math.floor(Math.random() * playerStrength)) * mod; },
        forca: playerStrength, mult, defId: enemyId, esquivou: false
      });
      const multS = multPorDano(mult, r.dano, enemyMaxHealth);
      if (r.dano > 0) mostrarEficacia("enemy", multS); else if (r.esquivou) mostrarEficacia("enemy", "esquivou");
      if (megaContaAtaque && typeof megaRegistrarAtaque === "function") megaRegistrarAtaque(multS);
      if (r.dano > 0 && window.megaSuperMG) texto += megaSuperMG(multS);
      if (r.dano > 0 && espelhoInimigo) { enemyHealth = Math.min(enemyMaxHealth, enemyHealth + r.dano); const rf = refletirEspelhoInimigo(r.dano); if (rf) texto += ` 🪞 ${pegarPokemon(enemyId)} devolveu o golpe! ${rf} de dano voltou!`; }
      if (h.fx.adaptar) fxAtualizarTipoJogador();
      if (r.dot) { efeitosInimigo.dotDano = r.dot.d; efeitosInimigo.dotTurnos = r.dot.t; }
      texto += " " + r.texto;
      if (h.atordoar && !r.esquivou) { efeitosInimigo.atordoado = (efeitosInimigo.atordoado || 0) + h.atordoar; texto += ` ${pegarPokemon(enemyId)} perde os próximos ${h.atordoar} turno${h.atordoar > 1 ? "s" : ""}!`; }
      if (h.fx.especial && typeof exclusivaEfeito === "function") texto += " " + exclusivaEfeito(h);
    } else if (h.atordoar) {
      efeitosInimigo.atordoado = h.atordoar;
      texto += ` ${pegarPokemon(enemyId)} perde os próximos ${h.atordoar} turnos!`;
    } else if (h.refletir) {
      espelhoAtivo[playerId] = true;
      texto += " O próximo ataque do inimigo será devolvido!";
    }
    atualizarVida();
    status.textContent = texto;
  }, 230);

  setTimeout(() => { if (epoca === window.batalhaEpoca) resolverTurnoInimigo(status); }, TEMPO_CONTRA_ATAQUE);

  setTimeout(() => {
    if (epoca !== window.batalhaEpoca) return;
    player.classList.remove("attacking");
    enemy.classList.remove("hit");
    attackButton.disabled = playerHealth <= 0 || enemyHealth <= 0;
    attacking = false;
    if (enemyHealth > 0) status.textContent = "Habilidade concluída! Você pode atacar novamente." + (avisoEfeito ? " " + avisoEfeito : "");
    atualizarVida();
  }, TEMPO_FIM_TURNO);
}

let habAba = "equip"; // aba aberta na tela de habilidades (lembrada enquanto o jogo está aberto)
function abrirHabilidades(id) {
  let modal = document.getElementById("skillsModal");
  if (!modal) {
    modal = document.createElement("section");
    modal.id = "skillsModal";
    modal.className = "mp-modal";
    document.body.appendChild(modal);
  }
  const d = dadosHabilidades(id);
  const nomePk = pegarPokemon(id).replace(/-/g, " ");
  const selo = (k) => {
    if (HABILIDADES[k].exclusivo) return `<span class="hab-selo" style="--c:#E5E7EB">❓ Exclusiva</span>`;
    const n = nivelPerigo(k);
    return `<span class="hab-selo" style="--c:${n.cor}">${n.nome}</span><span class="hab-chance">${formatarChance(chanceHabilidade(k))}</span>`;
  };
  const cor = (k) => (HABILIDADES[k].exclusivo ? "#E5E7EB" : nivelPerigo(k).cor);
  const botoesSlot = (k) => `<div class="hab-slots">${[0, 1, 2].filter((i) => slotAceitaHab(k, i)).map((i) => {
    const ocupado = d.equipadas[i] && HABILIDADES[d.equipadas[i]];
    return `<button type="button" data-acao="equipar" data-k="${k}" data-slot="${i}"><b>SLOT ${i + 1}</b><small>${ocupado ? "trocar por esta" : "vazio"}</small></button>`;
  }).join("")}</div>`;
  const catBadge = (k) => { const c = CATEGORIAS_HAB[categoriaHab(k)]; return c ? `<span class="hab-cat" style="display:inline-block;margin-left:6px;padding:1px 7px;border-radius:9px;font-size:11px;font-weight:700;color:#fff;background:${c.cor}">${c.icone} ${c.nome}</span>` : ""; };
  const card = (k, modo) => {
    const h = HABILIDADES[k];
    const tem = d.desbloqueadas.includes(k);
    const slot = d.equipadas.indexOf(k);
    let acao = "";
    if (modo === "guardada") {
      acao = tem ? `<div class="hab-aviso">✔ Este Pokémon já sabe essa habilidade.</div>` : `<button type="button" class="hab-btn verde" data-acao="ensinar" data-k="${k}">📘 ENSINAR <small>(tenho ${habilidadesGuardadas[k]})</small></button>`;
    } else if (!tem) {
      const inv = pontosNaHabilidade(id, k), pct = Math.min(100, Math.round(inv / h.pontos * 100));
      acao = `<div class="hab-prog"><div class="hab-barra"><i style="width:${pct}%"></i></div><span>${inv}/${h.pontos} pontos</span></div>
        <div class="hab-duo"><button type="button" class="hab-btn" data-acao="investir" data-q="1" data-k="${k}" ${pontosDe(id) >= 1 ? "" : "disabled"}>+1</button><button type="button" class="hab-btn" data-acao="investir" data-q="5" data-k="${k}" ${pontosDe(id) >= 5 ? "" : "disabled"}>+5</button></div>`;
    } else if (slot >= 0) {
      acao = `<button type="button" class="hab-btn tirar" data-acao="desequipar" data-k="${k}" data-slot="${slot}">✔ NO SLOT ${slot + 1} · tocar para tirar</button>`;
    } else {
      acao = botoesSlot(k);
    }
    const plaquinha = slot >= 0 ? `<span class="hab-slotbadge">SLOT ${slot + 1}</span>` : "";
    return `<article class="hab-card ${tem || modo === "guardada" ? "" : "bloq"}" style="--c:${cor(k)}">
      <header><span class="hab-ico">${iconeHab(k)}</span><div class="hab-nome"><strong>${h.nome}</strong>${plaquinha}${catBadge(k)}</div><div class="hab-raro">${selo(k)}</div></header>
      <p>${h.desc}</p>
      <div class="hab-chips"><span class="c-en">⚡ ${h.energia} energia</span><span class="c-cd">⏳ ${h.cooldown} turnos</span></div>
      <div class="hab-acao">${acao}</div></article>`;
  };
  const aprendidas = d.desbloqueadas.filter((k) => HABILIDADES[k] && !ORDEM_HABILIDADES.includes(k));
  const guardadas = Object.keys(habilidadesGuardadas).filter((k) => HABILIDADES[k] && habilidadesGuardadas[k] > 0);
  const equipadasLista = [0, 1, 2].map((i) => {
    const k = d.equipadas[i];
    if (k && HABILIDADES[k]) return card(k, "aprendida");
    const c = CATEGORIAS_HAB[SLOTS_CATEGORIA[i]];
    return `<article class="hab-card vazio"><header><strong>SLOT ${i + 1} · ${c.icone} ${c.nome}</strong></header><p>${i === 0 ? "Vazio: usa o ATAQUE 2 (ataque pesado). Aceita só habilidades de dano." : `Vazio. Aceita só habilidades de ${c.nome.toLowerCase()} (${c.dica}).`}</p></article>`;
  }).join("");
  const abas = [
    ["equip", "⚔️ Equipadas", d.equipadas.filter(Boolean).length + "/3", equipadasLista + `<p class="hab-dica">⚔️ Slot 1 = ataque (dano) · 🎯 Slot 2 = controle (enfraquece o inimigo) · 🛡️ Slot 3 = suporte (cura, buff, escudo, energia). Cada slot só aceita a sua categoria. O slot 1 substitui o ATAQUE 2 (pesado); os slots 2 e 3 viram botões extras, cada um com a PRÓPRIA recarga. A mesma habilidade não pode ficar em 2 slots.</p>`],
    ["apr", "📚 Aprendidas", aprendidas.length, aprendidas.length ? aprendidas.map((k) => card(k, "aprendida")).join("") : `<p class="hab-vazio">Nenhuma ainda.<br>Vêm na captura ou na loja (💠 55).</p>`],
    ["gua", "🎒 Guardadas", guardadas.length, guardadas.length ? guardadas.map((k) => card(k, "guardada")).join("") : `<p class="hab-vazio">Nenhuma habilidade guardada.</p>`],
  ];
  if (!abas.some((a) => a[0] === habAba)) habAba = "equip";
  modal.innerHTML = `<div class="mp-box hab-box">
    <header class="hab-topo">
      <img alt="" src="${spritePng(id)}">
      <div class="hab-tit"><h2>✨ HABILIDADES</h2><span>${nomePk}</span></div>
      <div class="hab-pts">UP<b>${pontosDe(id)}</b></div>
      <button type="button" id="skillsClose" aria-label="Fechar">✕</button>
    </header>
    <nav class="hab-abas">${abas.map(([k, t, n]) => `<button type="button" data-aba="${k}" class="${habAba === k ? "sel" : ""}">${t}<em>${n}</em></button>`).join("")}</nav>
    <div class="hab-lista">${abas.find((a) => a[0] === habAba)[3]}</div>
  </div>`;
  modal.classList.add("open");
  modal.querySelector("#skillsClose").onclick = () => modal.classList.remove("open");
  modal.querySelectorAll("[data-aba]").forEach((b) => b.onclick = () => { habAba = b.dataset.aba; abrirHabilidades(id); });
  modal.querySelectorAll("button[data-acao]").forEach((b) => b.onclick = () => {
    const k = b.dataset.k;
    if (b.dataset.acao === "investir") investirPontosHabilidade(id, k, Number(b.dataset.q));
    else if (b.dataset.acao === "ensinar") ensinarHabilidade(id, k);
    else if (b.dataset.acao === "desequipar") equiparHabilidade(id, null, Number(b.dataset.slot));
    else if (b.dataset.acao === "equipar") equiparHabilidade(id, k, Number(b.dataset.slot));
    if (typeof abrirDetalhes === "function") abrirDetalhes(id);
    const rolagem = modal.querySelector(".hab-lista").scrollTop;
    abrirHabilidades(id);
    modal.querySelector(".hab-lista").scrollTop = rolagem;
  });
}

(function adicionarBotaoHabilidades() {
  const lista = document.querySelector(".upgrade-list");
  if (!lista) return;
  const b = document.createElement("button");
  b.id = "skillsButton";
  b.type = "button";
  b.textContent = "HABILIDADES";
  b.addEventListener("click", () => { if (pokemonSelecionado) abrirHabilidades(pokemonSelecionado); });
  lista.appendChild(b);
})();

if (typeof module !== "undefined") module.exports = { HABILIDADES, ORDEM_HABILIDADES };
reforcarSuporte();
escalarEnergiaHabilidades();

function completarTresHabilidades() {
  try {
    let mudou = false;
    const ids = new Set(Object.keys(habilidadesPokemon));
    if (typeof inventario !== "undefined" && Array.isArray(inventario)) inventario.forEach((k) => ids.add(String(k)));
    ids.forEach((id) => {
      const d = dadosHabilidades(id);
      const limpa = d.desbloqueadas.filter((x) => x !== "megaEvolucao" && HABILIDADES[x]);
      if (limpa.length !== d.desbloqueadas.length) { d.desbloqueadas = limpa; mudou = true; }
      d.equipadas = d.equipadas.map((x) => (x === "megaEvolucao" || (x && !HABILIDADES[x]) ? null : x));
      const unica = EXCLUSIVAS_ESPECIE[especieDe(id)];
      if (unica && HABILIDADES[unica] && !d.desbloqueadas.includes(unica)) { d.desbloqueadas.push(unica); mudou = true; }
      const antes = JSON.stringify([d.equipadas, d.desbloqueadas.length]);
      organizarSlotsHab(d, true);
      if (JSON.stringify([d.equipadas, d.desbloqueadas.length]) !== antes) mudou = true;
    });
    if (mudou) { salvarHabilidades(); try { atualizarBotaoSlot2(); } catch (e) {} }
  } catch (e) { console.error("migração de habilidades:", e); }
}
if (document.readyState === "complete") setTimeout(completarTresHabilidades, 0); else window.addEventListener("load", completarTresHabilidades);
