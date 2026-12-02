const TOTAL_POKEDEX = 1025;
const RARIDADES_CONQ = ["comum", "incomum", "raro", "lendario", "mitico"];

function dadosConquistasPadrao() {
  const zerar = () => Object.fromEntries(["total", ...RARIDADES_CONQ].map((k) => [k, 0]));
  return { capturas: zerar(), vendas: zerar(), unicos: [], desbloqueadas: {}, extra: {} };
}

const dadosConquistas = (() => {
  let salvo = null;
  try { salvo = JSON.parse(localStorage.getItem("conquistasJogo") || "null"); } catch (_) {}
  if (salvo) return { ...dadosConquistasPadrao(), ...salvo };
  const novo = dadosConquistasPadrao();
  inventario.forEach((id) => {
    novo.capturas.total++;
    novo.capturas[raridadePokemon(id)]++;
    novo.unicos.push(especieDe(id));
  });
  return novo;
})();

function salvarConquistas() {
  localStorage.setItem("conquistasJogo", JSON.stringify(dadosConquistas));
}

function registrarEvento(nome, n = 1) {
  dadosConquistas.extra = dadosConquistas.extra || {};
  dadosConquistas.extra[nome] = (Number(dadosConquistas.extra[nome]) || 0) + n;
  salvarConquistas();
  verificarConquistas();
}
const evento = (nome) => Number(dadosConquistas.extra?.[nome]) || 0;
function gerasPokedexPremiadas(shiny) {
  try { const p = JSON.parse(localStorage.getItem("pokedexPremios") || "{}"); return Object.keys(p).filter((k) => (shiny ? k.startsWith("s") : /^\d+$/.test(k))).length; } catch (_) { return 0; }
}
const qtdPokemonNivel = (n) => inventario.filter((id) => (typeof nivelDoPokemon === "function" ? nivelDoPokemon(id) : 1) >= n).length;

function maiorLevelDoInventario() {
  return inventario.reduce((maior, id) => Math.max(maior, typeof nivelDoPokemon === "function" ? nivelDoPokemon(id) : 1), 1);
}

const CONQUISTAS = [
  { id: 1, premio: 200,  nome: "Primeiros Passos",       desc: "Capture seu primeiro Pokémon",        meta: 1,    icone: "🎯", prog: () => dadosConquistas.capturas.total },
  { id: 2, premio: 1000,  nome: "Caçador de Lendas",      desc: "Capture 10 Pokémon lendários",        meta: 10,   icone: "🟡", prog: () => dadosConquistas.capturas.lendario },
  { id: 3, premio: 600,  nome: "Olho de Águia",          desc: "Capture 30 Pokémon raros",            meta: 30,   icone: "🔵", prog: () => dadosConquistas.capturas.raro },
  { id: 4, premio: 300,  nome: "Treinador Iniciante",    desc: "Capture 50 Pokémon",                  meta: 50,   icone: "🎒", prog: () => dadosConquistas.capturas.total },
  { id: 5, premio: 1500,  nome: "Tocado pelo Mito",       desc: "Capture 5 Pokémon míticos",           meta: 5,    icone: "🟣", prog: () => dadosConquistas.capturas.mitico },
  { id: 6, premio: 300,  nome: "Povo da Rua",            desc: "Capture 40 Pokémon comuns",           meta: 40,   icone: "⚪", prog: () => dadosConquistas.capturas.comum },
  { id: 7, premio: 400,  nome: "Desapego Lendário",      desc: "Venda um Pokémon lendário",           meta: 1,    icone: "💰", prog: () => dadosConquistas.vendas.lendario },
  { id: 8, premio: 600,  nome: "Lenda do Mercado",       desc: "Venda um Pokémon mítico",             meta: 1,    icone: "💎", prog: () => dadosConquistas.vendas.mitico },
  { id: 9, premio: 500,  nome: "Centurião Pokémon",      desc: "Capture 100 Pokémon",                 meta: 100,  icone: "💯", prog: () => dadosConquistas.capturas.total },
  { id: 10, premio: 350, nome: "Rei dos Comuns",         desc: "Capture 45 Pokémon comuns",           meta: 45,   icone: "👑", prog: () => dadosConquistas.capturas.comum },
  { id: 11, premio: 50000, nome: "Mestre Pokémon",         desc: "Capture todos os 1025 Pokémon",       meta: TOTAL_POKEDEX, icone: "🏆", prog: () => new Set(dadosConquistas.unicos).size },
  { id: 12, premio: 400, nome: "Faro Apurado",           desc: "Capture 25 Pokémon incomuns",         meta: 25,   icone: "🟢", prog: () => dadosConquistas.capturas.incomum },
  { id: 13, premio: 500, nome: "Lenda Desperta",         desc: "Capture seu primeiro Pokémon lendário", meta: 1,  icone: "⚡", prog: () => dadosConquistas.capturas.lendario },
  { id: 14, premio: 1500, nome: "Colecionador Incansável", desc: "Capture 250 Pokémon",                meta: 250,  icone: "📚", prog: () => dadosConquistas.capturas.total },
  { id: 15, premio: 4000, nome: "Lenda da Pokédex",       desc: "Capture 500 Pokémon",                 meta: 500,  icone: "🌟", prog: () => dadosConquistas.capturas.total },
  { id: 16, premio: 300, nome: "Comerciante",            desc: "Venda 10 Pokémon",                    meta: 10,   icone: "🛒", prog: () => dadosConquistas.vendas.total },
  { id: 17, premio: 1000, nome: "Magnata Pokémon",        desc: "Venda 50 Pokémon",                    meta: 50,   icone: "🏦", prog: () => dadosConquistas.vendas.total },
  { id: 18, premio: 800, nome: "Treinador Dedicado",     desc: "Tenha um Pokémon no level 50",        meta: 50,   icone: "💪", prog: () => maiorLevelDoInventario() },
  { id: 19, premio: 2000, nome: "Veterano de Guerra",     desc: "Tenha um Pokémon no level 100",       meta: 100,  icone: "🎖️", prog: () => maiorLevelDoInventario() },
  { id: 20, premio: 5000, nome: "Poder Máximo",           desc: "Tenha um Pokémon no level 200",       meta: 200,  icone: "🔥", prog: () => maiorLevelDoInventario() },
  { id: 21, premio: 1000, nome: "Bolso Cheio",            desc: "Junte 10.000 moedas",                 meta: 10000, icone: "🪙", prog: () => Number(moedas) || 0 },
  { id: 22, premio: 250, nome: "Pé na Estrada", desc: "Capture 25 Pokémon", meta: 25, icone: "👟", prog: () => dadosConquistas.capturas.total },
  { id: 23, premio: 6000, nome: "Acervo Imenso", desc: "Capture 750 Pokémon", meta: 750, icone: "🗃️", prog: () => dadosConquistas.capturas.total },
  { id: 24, premio: 9000, nome: "Milenar", desc: "Capture 1.000 Pokémon", meta: 1000, icone: "🏛️", prog: () => dadosConquistas.capturas.total },
  { id: 25, premio: 14000, nome: "Biblioteca Viva", desc: "Capture 1.500 Pokémon", meta: 1500, icone: "📖", prog: () => dadosConquistas.capturas.total },
  { id: 26, premio: 20000, nome: "Zoológico Pokémon", desc: "Capture 2.000 Pokémon", meta: 2000, icone: "🦒", prog: () => dadosConquistas.capturas.total },
  { id: 27, premio: 35000, nome: "Colecionador Supremo", desc: "Capture 3.000 Pokémon", meta: 3000, icone: "🏅", prog: () => dadosConquistas.capturas.total },
  { id: 28, premio: 800, nome: "Rei da Calçada", desc: "Capture 100 Pokémon comuns", meta: 100, icone: "🚶", prog: () => dadosConquistas.capturas.comum },
  { id: 29, premio: 2000, nome: "Imperador dos Comuns", desc: "Capture 250 Pokémon comuns", meta: 250, icone: "🏰", prog: () => dadosConquistas.capturas.comum },
  { id: 30, premio: 4500, nome: "Lenda das Ruas", desc: "Capture 500 Pokémon comuns", meta: 500, icone: "🛣️", prog: () => dadosConquistas.capturas.comum },
  { id: 31, premio: 1000, nome: "Olfato Aguçado", desc: "Capture 75 Pokémon incomuns", meta: 75, icone: "👃", prog: () => dadosConquistas.capturas.incomum },
  { id: 32, premio: 2500, nome: "Mestre dos Incomuns", desc: "Capture 150 Pokémon incomuns", meta: 150, icone: "🍀", prog: () => dadosConquistas.capturas.incomum },
  { id: 33, premio: 5000, nome: "Senhor dos Incomuns", desc: "Capture 300 Pokémon incomuns", meta: 300, icone: "🌿", prog: () => dadosConquistas.capturas.incomum },
  { id: 34, premio: 500, nome: "Primeiro Brilho", desc: "Capture 10 Pokémon raros", meta: 10, icone: "✨", prog: () => dadosConquistas.capturas.raro },
  { id: 35, premio: 1800, nome: "Garimpeiro de Raridades", desc: "Capture 75 Pokémon raros", meta: 75, icone: "⛏️", prog: () => dadosConquistas.capturas.raro },
  { id: 36, premio: 4000, nome: "Senhor dos Raros", desc: "Capture 150 Pokémon raros", meta: 150, icone: "💠", prog: () => dadosConquistas.capturas.raro },
  { id: 37, premio: 8000, nome: "Imperador dos Raros", desc: "Capture 300 Pokémon raros", meta: 300, icone: "💎", prog: () => dadosConquistas.capturas.raro },
  { id: 38, premio: 800, nome: "Aprendiz de Lendas", desc: "Capture 3 Pokémon lendários", meta: 3, icone: "📜", prog: () => dadosConquistas.capturas.lendario },
  { id: 39, premio: 3000, nome: "Mestre das Lendas", desc: "Capture 25 Pokémon lendários", meta: 25, icone: "🐉", prog: () => dadosConquistas.capturas.lendario },
  { id: 40, premio: 7000, nome: "Panteão Lendário", desc: "Capture 50 Pokémon lendários", meta: 50, icone: "🏛️", prog: () => dadosConquistas.capturas.lendario },
  { id: 41, premio: 15000, nome: "Deus das Lendas", desc: "Capture 100 Pokémon lendários", meta: 100, icone: "⚜️", prog: () => dadosConquistas.capturas.lendario },
  { id: 42, premio: 1000, nome: "Toque do Mito", desc: "Capture seu primeiro Pokémon mítico", meta: 1, icone: "🔮", prog: () => dadosConquistas.capturas.mitico },
  { id: 43, premio: 4000, nome: "Guardião dos Mitos", desc: "Capture 15 Pokémon míticos", meta: 15, icone: "🌌", prog: () => dadosConquistas.capturas.mitico },
  { id: 44, premio: 9000, nome: "Soberano Mítico", desc: "Capture 30 Pokémon míticos", meta: 30, icone: "🌠", prog: () => dadosConquistas.capturas.mitico },
  { id: 45, premio: 500, nome: "Vendedor Iniciante", desc: "Venda 25 Pokémon", meta: 25, icone: "🏷️", prog: () => dadosConquistas.vendas.total },
  { id: 46, premio: 2000, nome: "Feirante", desc: "Venda 100 Pokémon", meta: 100, icone: "🧺", prog: () => dadosConquistas.vendas.total },
  { id: 47, premio: 4500, nome: "Dono do Mercado", desc: "Venda 250 Pokémon", meta: 250, icone: "🏪", prog: () => dadosConquistas.vendas.total },
  { id: 48, premio: 9000, nome: "Rei do Comércio", desc: "Venda 500 Pokémon", meta: 500, icone: "🤝", prog: () => dadosConquistas.vendas.total },
  { id: 49, premio: 18000, nome: "Império Comercial", desc: "Venda 1.000 Pokémon", meta: 1000, icone: "🌐", prog: () => dadosConquistas.vendas.total },
  { id: 50, premio: 1200, nome: "Vendedor Raro", desc: "Venda 10 Pokémon raros", meta: 10, icone: "💵", prog: () => dadosConquistas.vendas.raro },
  { id: 51, premio: 3500, nome: "Negociante Lendário", desc: "Venda 10 Pokémon lendários", meta: 10, icone: "💴", prog: () => dadosConquistas.vendas.lendario },
  { id: 52, premio: 4000, nome: "Leilão Mítico", desc: "Venda 5 Pokémon míticos", meta: 5, icone: "💶", prog: () => dadosConquistas.vendas.mitico },
  { id: 53, premio: 1000, nome: "Liquidação de Comuns", desc: "Venda 50 Pokémon comuns", meta: 50, icone: "🛍️", prog: () => dadosConquistas.vendas.comum },
  { id: 54, premio: 500, nome: "Pokédex Iniciada", desc: "Registre 50 espécies diferentes na Pokédex", meta: 50, icone: "📕", prog: () => new Set(dadosConquistas.unicos).size },
  { id: 55, premio: 1500, nome: "Pokédex Promissora", desc: "Registre 150 espécies diferentes na Pokédex", meta: 150, icone: "📗", prog: () => new Set(dadosConquistas.unicos).size },
  { id: 56, premio: 3500, nome: "Pokédex Robusta", desc: "Registre 300 espécies diferentes na Pokédex", meta: 300, icone: "📘", prog: () => new Set(dadosConquistas.unicos).size },
  { id: 57, premio: 7000, nome: "Meio Caminho", desc: "Registre 500 espécies diferentes na Pokédex", meta: 500, icone: "📙", prog: () => new Set(dadosConquistas.unicos).size },
  { id: 58, premio: 14000, nome: "Quase Lá", desc: "Registre 750 espécies diferentes na Pokédex", meta: 750, icone: "🧭", prog: () => new Set(dadosConquistas.unicos).size },
  { id: 59, premio: 25000, nome: "Falta Pouco", desc: "Registre 1.000 espécies diferentes na Pokédex", meta: 1000, icone: "🏁", prog: () => new Set(dadosConquistas.unicos).size },
  { id: 60, premio: 300, nome: "Evoluindo", desc: "Tenha um Pokémon no level 25", meta: 25, icone: "🌱", prog: () => maiorLevelDoInventario() },
  { id: 61, premio: 3000, nome: "Força Crescente", desc: "Tenha um Pokémon no level 150", meta: 150, icone: "📈", prog: () => maiorLevelDoInventario() },
  { id: 62, premio: 8000, nome: "Acima dos Limites", desc: "Tenha um Pokémon no level 300", meta: 300, icone: "🚀", prog: () => maiorLevelDoInventario() },
  { id: 63, premio: 12000, nome: "Força Lendária", desc: "Tenha um Pokémon no level 500", meta: 500, icone: "⚔️", prog: () => maiorLevelDoInventario() },
  { id: 64, premio: 18000, nome: "Ascensão Divina", desc: "Tenha um Pokémon no level 750", meta: 750, icone: "🌅", prog: () => maiorLevelDoInventario() },
  { id: 65, premio: 28000, nome: "Milésimo Nível", desc: "Tenha um Pokémon no level 1.000", meta: 1000, icone: "🔱", prog: () => maiorLevelDoInventario() },
  { id: 66, premio: 40000, nome: "Beirando o Infinito", desc: "Tenha um Pokémon no level 1.250", meta: 1250, icone: "♾️", prog: () => maiorLevelDoInventario() },
  { id: 67, premio: 75000, nome: "Lenda Absoluta", desc: "Tenha um Pokémon no level 1.500", meta: 1500, icone: "👁️", prog: () => maiorLevelDoInventario() },
  { id: 68, premio: 3000, nome: "Cofre Recheado", desc: "Junte 50.000 moedas", meta: 50000, icone: "💰", prog: () => Number(moedas) || 0 },
  { id: 69, premio: 6000, nome: "Nobre das Moedas", desc: "Junte 100.000 moedas", meta: 100000, icone: "🪙", prog: () => Number(moedas) || 0 },
  { id: 70, premio: 15000, nome: "Barão Pokémon", desc: "Junte 500.000 moedas", meta: 500000, icone: "🎩", prog: () => Number(moedas) || 0 },
  { id: 71, premio: 30000, nome: "Milionário Pokémon", desc: "Junte 1.000.000 moedas", meta: 1000000, icone: "🤑", prog: () => Number(moedas) || 0 },
  { id: 72, premio: 300, nome: "Primeira Vitória", desc: "Vença 1 batalha", meta: 1, icone: "⚔️", prog: () => evento("vitorias") },
  { id: 73, premio: 800, nome: "Lutador", desc: "Vença 10 batalhas", meta: 10, icone: "🥊", prog: () => evento("vitorias") },
  { id: 74, premio: 2500, nome: "Guerreiro", desc: "Vença 50 batalhas", meta: 50, icone: "🛡️", prog: () => evento("vitorias") },
  { id: 75, premio: 5000, nome: "Veterano de Batalha", desc: "Vença 100 batalhas", meta: 100, icone: "🏹", prog: () => evento("vitorias") },
  { id: 76, premio: 15000, nome: "Campeão de Arena", desc: "Vença 500 batalhas", meta: 500, icone: "🏟️", prog: () => evento("vitorias") },
  { id: 77, premio: 30000, nome: "Invicto", desc: "Vença 1.000 batalhas", meta: 1000, icone: "🦁", prog: () => evento("vitorias") },
  { id: 78, premio: 60000, nome: "Máquina de Guerra", desc: "Vença 2.500 batalhas", meta: 2500, icone: "⚙️", prog: () => evento("vitorias") },
  { id: 79, premio: 120000, nome: "Lenda das Arenas", desc: "Vença 5.000 batalhas", meta: 5000, icone: "🏆", prog: () => evento("vitorias") },
  { id: 80, premio: 1500, nome: "Primeira Mega", desc: "Faça 1 Mega Evolução", meta: 1, icone: "⚡", prog: () => evento("megas") },
  { id: 81, premio: 5000, nome: "Mega Habitual", desc: "Faça 10 Mega Evoluções", meta: 10, icone: "🔥", prog: () => evento("megas") },
  { id: 82, premio: 20000, nome: "Mestre da Mega", desc: "Faça 50 Mega Evoluções", meta: 50, icone: "💥", prog: () => evento("megas") },
  { id: 83, premio: 45000, nome: "Senhor da Mega", desc: "Faça 100 Mega Evoluções", meta: 100, icone: "🌋", prog: () => evento("megas") },
  { id: 84, premio: 5000, nome: "Primeira Raid", desc: "Complete 1 raid", meta: 1, icone: "🐲", prog: () => evento("raids") },
  { id: 85, premio: 25000, nome: "Caçador de Raids", desc: "Complete 10 raids", meta: 10, icone: "🗡️", prog: () => evento("raids") },
  { id: 86, premio: 100000, nome: "Rei das Raids", desc: "Complete 50 raids", meta: 50, icone: "👑", prog: () => evento("raids") },
  { id: 87, premio: 1500, nome: "Primeira Vitória Online", desc: "Vença 1 partida no multiplayer", meta: 1, icone: "🌍", prog: () => evento("mpVitorias") },
  { id: 88, premio: 8000, nome: "Duelista Online", desc: "Vença 10 partidas no multiplayer", meta: 10, icone: "🎮", prog: () => evento("mpVitorias") },
  { id: 89, premio: 40000, nome: "Campeão Online", desc: "Vença 50 partidas no multiplayer", meta: 50, icone: "🥇", prog: () => evento("mpVitorias") },
  { id: 90, premio: 400, nome: "Primeira Evolução", desc: "Evolua 1 Pokémon", meta: 1, icone: "🧬", prog: () => evento("evolucoes") },
  { id: 91, premio: 2500, nome: "Evolucionista", desc: "Evolua 10 Pokémon", meta: 10, icone: "🦋", prog: () => evento("evolucoes") },
  { id: 92, premio: 12000, nome: "Mestre da Evolução", desc: "Evolua 50 Pokémon", meta: 50, icone: "🌳", prog: () => evento("evolucoes") },
  { id: 93, premio: 3000, nome: "Brilho no Mato", desc: "Capture 1 Pokémon shiny", meta: 1, icone: "🌟", prog: () => evento("shinyCapturas") },
  { id: 94, premio: 12000, nome: "Caçador de Brilho", desc: "Capture 5 Pokémon shiny", meta: 5, icone: "✨", prog: () => evento("shinyCapturas") },
  { id: 95, premio: 60000, nome: "Rei dos Shinies", desc: "Capture 25 Pokémon shiny", meta: 25, icone: "💫", prog: () => evento("shinyCapturas") },
  { id: 96, premio: 1500, nome: "Honra em Alta", desc: "Chegue a 80% de Honra", meta: 80, icone: "🎖️", prog: () => pegarHonra() },
  { id: 97, premio: 5000, nome: "Nome Limpo", desc: "Chegue a 95% de Honra", meta: 95, icone: "🕊️", prog: () => pegarHonra() },
  { id: 98, premio: 15000, nome: "Honra Absoluta", desc: "Chegue a 100% de Honra", meta: 100, icone: "😇", prog: () => pegarHonra() },
  { id: 99, premio: 1000, nome: "Primeiros Diamantes", desc: "Tenha 50 diamantes", meta: 50, icone: "💠", prog: () => Number(itens.diamante) || 0 },
  { id: 100, premio: 5000, nome: "Coleção de Diamantes", desc: "Tenha 200 diamantes", meta: 200, icone: "💎", prog: () => Number(itens.diamante) || 0 },
  { id: 101, premio: 25000, nome: "Tesouro de Diamantes", desc: "Tenha 1.000 diamantes", meta: 1000, icone: "🔷", prog: () => Number(itens.diamante) || 0 },
  { id: 102, premio: 300, nome: "Time Montado", desc: "Tenha 10 Pokémon no inventário", meta: 10, icone: "🧢", prog: () => inventario.length },
  { id: 103, premio: 2000, nome: "Tropa Pokémon", desc: "Tenha 50 Pokémon no inventário", meta: 50, icone: "🎪", prog: () => inventario.length },
  { id: 104, premio: 6000, nome: "Exército Pokémon", desc: "Tenha 100 Pokémon no inventário", meta: 100, icone: "🪖", prog: () => inventario.length },
  { id: 105, premio: 20000, nome: "Gerente de Estoque", desc: "Tenha 250 Pokémon no inventário", meta: 250, icone: "📦", prog: () => inventario.length },
  { id: 106, premio: 20000, nome: "Primeira Região", desc: "Complete 1 geração da Pokédex", meta: 1, icone: "🗺️", prog: () => gerasPokedexPremiadas(false) },
  { id: 107, premio: 60000, nome: "Viajante", desc: "Complete 3 gerações da Pokédex", meta: 3, icone: "🧳", prog: () => gerasPokedexPremiadas(false) },
  { id: 108, premio: 120000, nome: "Explorador", desc: "Complete 5 gerações da Pokédex", meta: 5, icone: "🧗", prog: () => gerasPokedexPremiadas(false) },
  { id: 109, premio: 300000, nome: "Pokédex Total", desc: "Complete as 9 gerações da Pokédex", meta: 9, icone: "📚", prog: () => gerasPokedexPremiadas(false) },
  { id: 110, premio: 50000, nome: "Região Brilhante", desc: "Complete 1 geração da Pokédex shiny", meta: 1, icone: "🌈", prog: () => gerasPokedexPremiadas(true) },
  { id: 111, premio: 150000, nome: "Brilho Regional", desc: "Complete 3 gerações da Pokédex shiny", meta: 3, icone: "🎇", prog: () => gerasPokedexPremiadas(true) },
  { id: 112, premio: 500000, nome: "Pokédex Shiny Total", desc: "Complete as 9 gerações da Pokédex shiny", meta: 9, icone: "🪩", prog: () => gerasPokedexPremiadas(true) },
  { id: 113, premio: 8000, nome: "Trio de Elite", desc: "Tenha 3 Pokémon no level 100", meta: 3, icone: "🥉", prog: () => qtdPokemonNivel(100) },
  { id: 114, premio: 30000, nome: "Esquadrão de Elite", desc: "Tenha 10 Pokémon no level 100", meta: 10, icone: "🥈", prog: () => qtdPokemonNivel(100) },
  { id: 115, premio: 100000, nome: "Rumo ao Topo", desc: "Tenha um Pokémon no level 2.000", meta: 2000, icone: "🏔️", prog: () => maiorLevelDoInventario() },
  { id: 116, premio: 200000, nome: "Nível Máximo", desc: "Tenha um Pokémon no level 2.500", meta: 2500, icone: "🌌", prog: () => maiorLevelDoInventario() },
  { id: 117, premio: 80000, nome: "Rei do Dinheiro", desc: "Junte 5.000.000 moedas", meta: 5000000, icone: "💵", prog: () => Number(moedas) || 0 },
  { id: 118, premio: 150000, nome: "Fortuna Pokémon", desc: "Junte 10.000.000 moedas", meta: 10000000, icone: "🏦", prog: () => Number(moedas) || 0 },
  { id: 119, premio: 30000, nome: "Caçador de Lendários", desc: "Capture 200 Pokémon lendários", meta: 200, icone: "🔶", prog: () => dadosConquistas.capturas.lendario },
  { id: 120, premio: 20000, nome: "Colecionador de Mitos", desc: "Capture 50 Pokémon míticos", meta: 50, icone: "🔮", prog: () => dadosConquistas.capturas.mitico },
  { id: 121, premio: 40000, nome: "Mercado Gigante", desc: "Venda 2.500 Pokémon", meta: 2500, icone: "🏙️", prog: () => dadosConquistas.vendas.total },
  { id: 122, premio: 2000, nome: "Primeira Caçada", desc: "Conclua 1 caçada do Hunter", meta: 1, icone: "🎯", prog: () => evento("hunters") },
  { id: 123, premio: 5000, nome: "Aprendiz de Caçador", desc: "Conclua 3 caçadas do Hunter", meta: 3, icone: "🏹", prog: () => evento("hunters") },
  { id: 124, premio: 10000, nome: "Caçador Dedicado", desc: "Conclua 5 caçadas do Hunter", meta: 5, icone: "🦅", prog: () => evento("hunters") },
  { id: 125, premio: 25000, nome: "Caçador Experiente", desc: "Conclua 10 caçadas do Hunter", meta: 10, icone: "🐺", prog: () => evento("hunters") },
  { id: 126, premio: 60000, nome: "Mestre Caçador", desc: "Conclua 25 caçadas do Hunter", meta: 25, icone: "🦂", prog: () => evento("hunters") },
  { id: 127, premio: 120000, nome: "Lenda do Hunter", desc: "Conclua 50 caçadas do Hunter", meta: 50, icone: "🏆", prog: () => evento("hunters") },
  { id: 128, premio: 250000, nome: "Predador Supremo", desc: "Conclua 100 caçadas do Hunter", meta: 100, icone: "🦖", prog: () => evento("hunters") },
  { id: 129, premio: 600000, nome: "Rei da Caçada", desc: "Conclua 250 caçadas do Hunter", meta: 250, icone: "👑", prog: () => evento("hunters") },
  { id: 130, premio: 15000, nome: "Caça Brilhante", desc: "Conclua 1 caçada de Pokémon shiny", meta: 1, icone: "✨", prog: () => evento("huntersShiny") },
  { id: 131, premio: 80000, nome: "Faro de Shiny", desc: "Conclua 10 caçadas de Pokémon shiny", meta: 10, icone: "💫", prog: () => evento("huntersShiny") },
  { id: 132, premio: 20000, nome: "Caça Mega", desc: "Conclua 1 caçada de Pokémon Mega", meta: 1, icone: "⚡", prog: () => evento("huntersMega") },
  { id: 133, premio: 100000, nome: "Domador de Megas", desc: "Conclua 10 caçadas de Pokémon Mega", meta: 10, icone: "🔥", prog: () => evento("huntersMega") },
  { id: 134, premio: 150000, nome: "Imortal das Arenas", desc: "Vença 10.000 batalhas", meta: 10000, icone: "🗿", prog: () => evento("vitorias") },
  { id: 135, premio: 80000, nome: "Mega Lendário", desc: "Faça 250 Mega Evoluções", meta: 250, icone: "🌠", prog: () => evento("megas") },
  { id: 136, premio: 160000, nome: "Deus da Mega", desc: "Faça 500 Mega Evoluções", meta: 500, icone: "☄️", prog: () => evento("megas") },
  { id: 137, premio: 250000, nome: "Mestre das Raids", desc: "Complete 100 raids", meta: 100, icone: "🐉", prog: () => evento("raids") },
  { id: 138, premio: 500000, nome: "Lenda das Raids", desc: "Complete 250 raids", meta: 250, icone: "🌋", prog: () => evento("raids") },
  { id: 139, premio: 120000, nome: "Lenda Online", desc: "Vença 100 partidas no multiplayer", meta: 100, icone: "🌐", prog: () => evento("mpVitorias") },
  { id: 140, premio: 300000, nome: "Imbatível Online", desc: "Vença 250 partidas no multiplayer", meta: 250, icone: "🎖️", prog: () => evento("mpVitorias") },
  { id: 141, premio: 40000, nome: "Evolução Constante", desc: "Evolua 100 Pokémon", meta: 100, icone: "🧪", prog: () => evento("evolucoes") },
  { id: 142, premio: 100000, nome: "Senhor da Evolução", desc: "Evolua 250 Pokémon", meta: 250, icone: "🌿", prog: () => evento("evolucoes") },
  { id: 143, premio: 150000, nome: "Brilho Eterno", desc: "Capture 50 Pokémon shiny", meta: 50, icone: "🌈", prog: () => evento("shinyCapturas") },
  { id: 144, premio: 350000, nome: "Constelação Shiny", desc: "Capture 100 Pokémon shiny", meta: 100, icone: "🌌", prog: () => evento("shinyCapturas") },
  { id: 145, premio: 50000, nome: "Mina de Diamantes", desc: "Tenha 5.000 diamantes", meta: 5000, icone: "💍", prog: () => Number(itens.diamante) || 0 },
  { id: 146, premio: 120000, nome: "Montanha de Diamantes", desc: "Tenha 10.000 diamantes", meta: 10000, icone: "⛰️", prog: () => Number(itens.diamante) || 0 },
  { id: 147, premio: 50000, nome: "Depósito Pokémon", desc: "Tenha 500 Pokémon no inventário", meta: 500, icone: "🏭", prog: () => inventario.length },
  { id: 148, premio: 120000, nome: "Reino Pokémon", desc: "Tenha 1.000 Pokémon no inventário", meta: 1000, icone: "🏯", prog: () => inventario.length },
  { id: 149, premio: 400000, nome: "Quase Lá", desc: "Complete 7 gerações da Pokédex", meta: 7, icone: "🧭", prog: () => gerasPokedexPremiadas(false) },
  { id: 150, premio: 250000, nome: "Brilho Continental", desc: "Complete 5 gerações da Pokédex shiny", meta: 5, icone: "🎆", prog: () => gerasPokedexPremiadas(true) },
  { id: 151, premio: 350000, nome: "Brilho Quase Total", desc: "Complete 7 gerações da Pokédex shiny", meta: 7, icone: "💎", prog: () => gerasPokedexPremiadas(true) },
  { id: 152, premio: 70000, nome: "Legião de Elite", desc: "Tenha 25 Pokémon no level 100", meta: 25, icone: "🥇", prog: () => qtdPokemonNivel(100) },
  { id: 153, premio: 150000, nome: "Exército de Elite", desc: "Tenha 50 Pokémon no level 100", meta: 50, icone: "🛡️", prog: () => qtdPokemonNivel(100) },
  { id: 154, premio: 250000, nome: "Dragão do Tesouro", desc: "Junte 25.000.000 moedas", meta: 25000000, icone: "🐲", prog: () => Number(moedas) || 0 },
  { id: 155, premio: 500000, nome: "Dono do Mundo", desc: "Junte 50.000.000 moedas", meta: 50000000, icone: "🌍", prog: () => Number(moedas) || 0 }
];

const BUFF_PREMIO_CONQUISTAS = 1;
CONQUISTAS.forEach((c) => { c.premio = Math.round(c.premio * BUFF_PREMIO_CONQUISTAS); });

const toastConquista = document.createElement("div");
toastConquista.className = "achievement-toast";
document.body.appendChild(toastConquista);
const filaToast = [];
let toastAtivo = false;
function mostrarProximoToast() {
  if (toastAtivo || !filaToast.length) return;
  toastAtivo = true;
  const c = filaToast.shift();
  toastConquista.innerHTML = `<small>${c.titulo || "🏅 CONQUISTA DESBLOQUEADA"}</small>${c.icone} ${c.nome}<small>${c.linha || `+${c.premio.toLocaleString("pt-BR")} moedas`}</small>`;
  toastConquista.classList.add("show");
  setTimeout(() => {
    toastConquista.classList.remove("show");
    setTimeout(() => { toastAtivo = false; mostrarProximoToast(); }, 450);
  }, 3000);
}

function verificarConquistas() {
  let mudou = false;
  CONQUISTAS.forEach((c) => {
    if (dadosConquistas.desbloqueadas[c.id]) return;
    if (c.prog() >= c.meta) {
      dadosConquistas.desbloqueadas[c.id] = Date.now();
      moedas += c.premio;
      salvarInventario();
      filaToast.push(c);
      mudou = true;
    }
  });
  if (mudou) { salvarConquistas(); mostrarProximoToast(); }
  if (document.getElementById("achievementsPanel")?.classList.contains("open")) renderizarConquistas();
}

function registrarCaptura(id) {
  if (ehShiny(id)) registrarEvento("shinyCapturas");
  id = especieDe(id);
  const r = raridadePokemon(id);
  dadosConquistas.capturas.total++;
  dadosConquistas.capturas[r]++;
  if (!dadosConquistas.unicos.includes(id)) dadosConquistas.unicos.push(id);
  salvarConquistas();
  verificarConquistas();
}

function registrarVenda(id) {
  const r = raridadePokemon(id);
  dadosConquistas.vendas.total++;
  dadosConquistas.vendas[r]++;
  salvarConquistas();
  verificarConquistas();
}

function renderizarConquistas() {
  const feitas = CONQUISTAS.filter((c) => dadosConquistas.desbloqueadas[c.id]).length;
  document.getElementById("achievementsSummary").textContent = `${feitas}/${CONQUISTAS.length} desbloqueadas`;
  document.getElementById("achievementsList").innerHTML = CONQUISTAS.map((c) => {
    const feita = !!dadosConquistas.desbloqueadas[c.id];
    const atual = Math.min(c.prog(), c.meta);
    const pct = Math.floor((atual / c.meta) * 100);
    return `<div class="achievement ${feita ? "done" : ""}">
      <div class="ach-icon">${c.icone}</div>
      <div class="ach-info">
        <span class="ach-name">${c.nome}</span>
        <span class="ach-desc">${c.desc}</span>
        <div class="ach-bar"><i style="width:${pct}%"></i></div>
        <span class="ach-count">${feita ? "✔ Concluída" : `${atual.toLocaleString("pt-BR")}/${c.meta.toLocaleString("pt-BR")}`} · 🪙 ${c.premio.toLocaleString("pt-BR")} moedas</span>
      </div>
    </div>`;
  }).join("");
}

document.getElementById("achievementsButton").addEventListener("click", () => {
  document.getElementById("exitMenu").classList.remove("open");
  renderizarConquistas();
  document.getElementById("achievementsPanel").classList.add("open");
});
document.getElementById("closeAchievements").addEventListener("click", () => {
  document.getElementById("achievementsPanel").classList.remove("open");
});

["inventoryButton", "menuInventory"].forEach((id) =>
  document.getElementById(id).addEventListener("click", () => atualizarInventario()));

setInterval(() => (window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 2500 }) : (f) => setTimeout(f, 0))(verificarConquistas), 3000);
verificarConquistas();
