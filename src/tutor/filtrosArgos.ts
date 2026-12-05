export interface ResultadoFiltroPII {
  textoLimpo: string;
  dadosRemovidos: string[];
}

export interface ContextoLocalArgos {
  pergunta: string;
  missaoId: string;
  nivelId: string;
  grauPista: 1 | 2 | 3;
  codigoAtual?: string;
  estadoTarefas?: boolean[];
}

/**
 * Extrai apenas linhas de instruções efetivas escritas pelo aluno
 * (exclui linhas vazias, comentários e marcadores triviais).
 */
export function extrairLinhasPropriasCodigo(codigoAtual?: string): string[] {
  if (!codigoAtual || typeof codigoAtual !== 'string') return [];
  return codigoAtual
    .split(/\r?\n/)
    .map((linha) => linha.trim())
    .filter(
      (linha) =>
        linha.length > 0 &&
        !linha.startsWith('#') &&
        !linha.startsWith('//') &&
        linha !== 'pass' &&
        linha !== '...'
    );
}

/**
 * O Argos só pode referir o código do aluno se codigoAtual vier preenchido
 * e com mais de uma linha própria do aluno (> 1 instrução).
 */
export function temCodigoProprioSuficiente(codigoAtual?: string): boolean {
  return extrairLinhasPropriasCodigo(codigoAtual).length > 1;
}

/**
 * Filtra e mascara dados pessoais antes de enviar texto para o servidor/IA.
 */
export function filtrarDadosPessoais(texto: string): ResultadoFiltroPII {
  if (!texto) {
    return { textoLimpo: '', dadosRemovidos: [] };
  }

  let resultado = texto;
  const categorias = new Set<string>();

  const substituir = (regex: RegExp, mascara: string, categoria: string) => {
    const antes = resultado;
    resultado = resultado.replace(regex, mascara);
    if (resultado !== antes) {
      categorias.add(categoria);
    }
  };

  // Endereços de e-mail
  substituir(
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
    '[email protegido]',
    'e-mail'
  );

  // IBAN português ou europeu
  substituir(
    /\b[A-Z]{2}\d{2}(?:\s?\d{4}){3,6}\b/gi,
    '[IBAN protegido]',
    'IBAN'
  );

  // Números de telefone / telemóvel portugueses (+351 ou 9 dígitos iniciados por 9/2)
  substituir(
    /(?:\+351[\s.-]?)?\b(?:9[1236]\d|2\d{2})(?:[\s.-]?\d{3}){2}\b/g,
    '[telefone protegido]',
    'telefone'
  );

  // Código postal português (xxxx-xxx)
  substituir(/\b\d{4}-\d{3}\b/g, '[código-postal protegido]', 'código postal');

  // NIF / NISS / Cartão de Cidadão com contexto ou padrão típico
  substituir(
    /\b(?:nif|niss|bi|cc|cart[aã]o de cidad[aã]o|contribuinte)\s*(?:n\.?[º°]?|:)?\s*\d[\d\s-]{6,13}\w*\b/gi,
    '[documento protegido]',
    'documento de identificação'
  );
  substituir(/\b\d{8}\s?\d\s?[A-Z]{2}\d\b/gi, '[documento protegido]', 'documento de identificação');

  // Moradas explícitas
  substituir(
    /\b(?:rua|avenida|av\.?|travessa|largo|praceta|estrada|urbaniza[cç][aã]o|bairro)\s+(?:d[aoe]s?\s+)?[A-ZÀ-Úa-zà-ú0-9ºª.\s-]{3,45}(?:,?\s*(?:n\.?[º°]?\s*)?\d+)?/gi,
    '[morada protegida]',
    'morada'
  );

  // Auto-apresentação com nome completo ou morada/nascimento
  substituir(
    /\b(?:chamo-me|o meu nome [eé]|sou o|sou a|moro em|moro na|vivo em|vivo na|nasci a|nasci em)\s+[A-ZÀ-Ú][a-zà-ú]+(?:\s+[A-ZÀ-Úa-zà-ú0-9/-]+){0,4}/gi,
    '[dado pessoal protegido]',
    'nome ou localização pessoal'
  );

  return {
    textoLimpo: resultado,
    dadosRemovidos: Array.from(categorias),
  };
}

const PISTAS_POR_MISSAO: Record<string, Record<1 | 2 | 3, string>> = {
  'missao-1': {
    1: 'Pista (Grau 1): Pensa nos 3 momentos básicos de um voo seguro: subir da pista, avançar até ao alvo verde e voltar a pousar no chão.',
    2: 'Pista (Grau 2): Precisas de usar primeiro o comando de descolar (para ganhar altura), depois avançar em frente (4 metros até ao alvo) e terminar com aterrar.',
    3: 'Pista (Grau 3): Verifica se o teu programa começa com descolar a 2 m, avança 4 m com frente e termina obrigatoriamente com aterrar() sobre a plataforma.',
  },
  'missao-2': {
    1: 'Pista (Grau 1): Observa onde está cada estrela dourada no espaço 3D — primeiro em frente, depois para o lado direito e por fim mais alto.',
    2: 'Pista (Grau 2): Depois de apanhar a 1.ª estrela com frente(3), move o drone para a direita (3 m), sobe mais 1 m e avança até à 3.ª estrela antes de aterrar.',
    3: 'Pista (Grau 3): Tenta ligar os passos por ordem: descolar(2), avançar 3 m até à 1.ª estrela, deslocar 3 m para a direita, subir 1 m e avançar 3 m até à 3.ª estrela (sem esquecer aterrar no fim!).',
  },
  'missao-3': {
    1: 'Pista (Grau 1): Um quadrado tem 4 lados iguais e 4 cantos retos (90°). Consegues identificar que dois movimentos se repetem em cada lado?',
    2: 'Pista (Grau 2): Em vez de escreveres 8 comandos seguidos, usa um ciclo de repetição (4 vezes) com avançar em frente e rodar à direita.',
    3: 'Pista (Grau 3): Descola a 2 m e, dentro de um ciclo de 4 repetições, combina frente com 4 m e rodar à direita 90°. No final do ciclo, executa aterrar().',
  },
  'missao-4': {
    1: 'Pista (Grau 1): Repara na posição dos arcos em ziguezague: esquerda, depois direita, depois esquerda novamente, antes da meta verde.',
    2: 'Pista (Grau 2): Podes usar deslocamentos laterais combinados com frente/subir, ou ir diretamente às coordenadas centrais de cada arco com ir_para(x, y, z).',
    3: 'Pista (Grau 3): Os centros dos 3 arcos estão em (-2, 3, 2), (2, 6, 2.5) e (-2, 9, 2). Passa por cada um pela ordem certa, alinha com (0, 11) e aterra!',
  },
  'missao-5': {
    1: 'Pista (Grau 1): Inclina a câmara para veres o chão e aproxima-te de cada marcador colorido antes de o inspecionar.',
    2: 'Pista (Grau 2): Usa inclinar(-35), aproxima-te de (0, 4) e (3, 4) e executa inspecionar() em ambos antes de aterrar().',
    3: 'Pista (Grau 3): Depois de inspecionar o marcador vermelho em (0, 4), desloca-te 3 metros para a direita até (3, 4), faz inspecionar() e termina com aterrar().',
  },
  'missao-6': {
    1: 'Pista (Grau 1): Tens dois veículos no parque e precisas de analisar cada um e guardar um registo fotográfico.',
    2: 'Pista (Grau 2): Usa contar_objetos("veiculo") para confirmar quantos existem, visita (-2, 4) e (2, 5) com inspecionar() e tira uma foto().',
    3: 'Pista (Grau 3): Inclina a câmara (-30°), vai até (-2, 4) e faz inspecionar(); depois vai até (2, 5), faz inspecionar() e chama foto().',
  },
  'missao-7': {
    1: 'Pista (Grau 1): Há uma torre mesmo em frente da pista! Podes detetá-la à distância, avisar e contornar pelo lado.',
    2: 'Pista (Grau 2): Pára antes de (0, 4), chama inspecionar() ou alerta("obstaculo"), desvia lateralmente para contornar e regressa ao eixo central em (0, 8).',
    3: 'Pista (Grau 3): Avança 2 m, deteta com tipo_detetado() e alerta("obstaculo"), desvia 2.5 m para um lado, avança 4 m, volta 2.5 m para o centro e aterra em (0, 8).',
  },
  'missao-8': {
    1: 'Pista (Grau 1): O foco de calor está à direita e mais à frente. Como podes ver a temperatura sem ser apenas à vista normal?',
    2: 'Pista (Grau 2): Liga a câmara térmica com camara_termica(True), inclina a câmara e aproxima-te de (2, 5) para fazer inspecionar().',
    3: 'Pista (Grau 3): Depois de descolar(2.5) e camara_termica(True), vai até (2, 5) com ir_para(2, 5, 2.5) (ou frente/direita) e chama inspecionar().',
  },
  'missao-9': {
    1: 'Pista (Grau 1): Num incêndio real precisas de confirmar o calor com a câmara térmica, disparar um alerta e guardar fotografia.',
    2: 'Pista (Grau 2): Liga camara_termica(True), aproxima-te de (-3, 5), executa inspecionar(), depois alerta("incendio") e foto().',
    3: 'Pista (Grau 3): Em (-3, 5), depois de inspecionar() o foco a 98°C, chama alerta("incendio", "Incêndio confirmado") e foto().',
  },
  'missao-10': {
    1: 'Pista (Grau 1): O nevoeiro esconde a vista normal, mas o calor humano (~37°C) aparece bem na câmara térmica!',
    2: 'Pista (Grau 2): Ativa camara_termica(True), procura junto a (3, 7) com inspecionar() e envia alerta("pessoa").',
    3: 'Pista (Grau 3): Voa até próximo de (3, 7) (por exemplo com ir_para(3, 7, 3)), executa inspecionar() e depois alerta("pessoa", "Pessoa localizada").',
  },
  'missao-11': {
    1: 'Pista (Grau 1): À noite, primeiro sinaliza o drone com o LED e usa a câmara térmica para encontrar as duas pessoas.',
    2: 'Pista (Grau 2): Usa led("#feca1d") e camara_termica(True), depois inspeciona (-3, 4) e (4, 7) e emite alerta("pessoa").',
    3: 'Pista (Grau 3): Passa primeiro em (-3, 4) com inspecionar() e alerta("pessoa"), depois segue para (4, 7) e faz inspecionar() e alerta("pessoa").',
  },
  'missao-12': {
    1: 'Pista (Grau 1): Nem tudo o que brilha ao sol é fogo! Compara o brilho visual com a temperatura real na câmara térmica.',
    2: 'Pista (Grau 2): Aproxima-te de (0, 5) com camara_termica(True), chama inspecionar() e repara na temperatura baixa (< 25°C) antes de emitir alerta("falso_alarme").',
    3: 'Pista (Grau 3): Em (0, 5), depois de inspecionar() a chapa fria (~16.5°C), chama alerta("falso_alarme", "Chapa metálica fria") para abrir o aviso grave cinzento.',
  },
  'missao-13': {
    1: 'Pista (Grau 1): Tens dois pontos suspeitos: um é quente (incêndio) e outro é frio (falso alarme). Que função lê a temperatura do alvo?',
    2: 'Pista (Grau 2): Visita (-3, 5) e (3, 5) com camara_termica(True), usa inspecionar() e compara temperatura_alvo() para decidir entre alerta("incendio") e alerta("falso_alarme").',
    3: 'Pista (Grau 3): Em (-3, 5) a temperatura é ~18°C -> alerta("falso_alarme"); em (3, 5) é ~95°C -> alerta("incendio"). Podes usar um if temperatura_alvo() > 50!',
  },
  'missao-14': {
    1: 'Pista (Grau 1): Há um animal na pista! Para o proteger, deteta-o antes de passar por ele, avisa e desvia-te até à meta.',
    2: 'Pista (Grau 2): Pára antes de (0, 5), faz inspecionar() e alerta("animal"), depois contorna lateralmente e aterra em (0, 9).',
    3: 'Pista (Grau 3): Em (0, 3) inspeciona o corço e chama alerta("animal"); desvia 2.5 m para o lado, avança 6 m até y=9, volta ao centro e executa aterrar().',
  },
  'missao-15': {
    1: 'Pista (Grau 1): Um dos veículos tem o motor frio e o outro tem o motor quente. Inspeciona ambos e alerta apenas onde há sobreaquecimento!',
    2: 'Pista (Grau 2): Com camara_termica(True), passa por (-2, 5) e (2, 7) com inspecionar(), tira foto() e faz alerta("veiculo") junto do motor quente.',
    3: 'Pista (Grau 3): Inspeciona (-2, 5) (17°C), segue para (2, 7) (52°C), chama inspecionar(), alerta("veiculo") e foto().',
  },
  'missao-16': {
    1: 'Pista (Grau 1): Tens de atravessar os 2 arcos, evitar o poste no meio e usar a câmara térmica na chegada.',
    2: 'Pista (Grau 2): Atravessa (0, 3, 2) e (2, 7, 2) (para contornar o poste em 0, 6.5) e depois segue para (0, 10) com térmica ativa.',
    3: 'Pista (Grau 3): Passa pelos centros (0, 3, 2) e (2, 7, 2) com ir_para, vai a (0, 10, 2), liga camara_termica(True), faz inspecionar() e alerta("pessoa").',
  },
  'missao-17': {
    1: 'Pista (Grau 1): Há 3 sinais distintos no terreno: fogo, reflexo frio e uma pessoa. Visita cada um e classifica-os pelo calor!',
    2: 'Pista (Grau 2): Com camara_termica(True), inspeciona (-4, 5), (0, 6) e (4, 5) e emite o alerta certo para cada tipo.',
    3: 'Pista (Grau 3): Em (-4, 5) -> alerta("incendio"); em (0, 6) -> alerta("falso_alarme"); em (4, 5) -> alerta("pessoa"). Faz inspecionar() em cada ponto!',
  },
  'missao-18': {
    1: 'Pista (Grau 1): É a operação completa! Combina LED, câmara térmica, recolha das 2 estrelas, classificação dos 2 sinais, foto e regresso à base.',
    2: 'Pista (Grau 2): Liga led() e camara_termica(True), recolhe (0, 3, 2.5) e (3, 6, 2.5), inspeciona/alerta (3, 8) e (-3, 8), tira foto() e aterra em (0, 0).',
    3: 'Pista (Grau 3): Sequência sugerida: passar nas estrelas (0, 3, 2.5) e (3, 6, 2.5); em (3, 8) inspecionar + alerta("falso_alarme"); em (-3, 8) inspecionar + alerta("pessoa"); foto() e aterrar em (0, 0).',
  },
  'missao-19': {
    1: 'Pista (Grau 1): No Rossio de Viseu há uma fonte no centro e árvores nas laterais. Que altura precisas para sobrevoar a fonte em segurança?',
    2: 'Pista (Grau 2): Descola para pelo menos 3.2 m de altura, recolhe a estrela central sobre a fonte (0, 5) e depois visita as duas estrelas laterais antes de aterrar.',
    3: 'Pista (Grau 3): Experimenta subir a 3.5 m, passar em (0, 5, 3.2), (-4, 6, 3.5) e (4, 6, 3.5) e regressar a uma zona livre da calçada para aterrar().',
  },
  'missao-20': {
    1: 'Pista (Grau 1): Tens dois pontos patrimoniais no Rossio: um junto à fonte e outro perto da fachada dos Paços do Concelho. Cuidado para não bater no edifício!',
    2: 'Pista (Grau 2): Inclina a câmara para baixo, aproxima-te de (0, 3) e (0, 9.5) com inspecionar() e tira uma fotografia com foto().',
    3: 'Pista (Grau 3): Sobe a 3 m para passar por cima da fonte até (0, 9.5) — pára antes de y=12 (fachada!) — faz inspecionar() e foto().',
  },
  'missao-21': {
    1: 'Pista (Grau 1): No Rossio há um ponto quente junto à esplanada e um toldo metálico frio do outro lado. Como os distingues?',
    2: 'Pista (Grau 2): Ativa camara_termica(True), inspeciona (-4, 4) e (4, 4) e compara temperatura_alvo() antes de emitir cada alerta.',
    3: 'Pista (Grau 3): Em (-4, 4) o calor é ~86°C -> alerta("foco_calor"); em (4, 4) é ~17°C -> alerta("falso_alarme").',
  },
  'missao-22': {
    1: 'Pista (Grau 1): Os 3 arcos formam uma volta panorâmica em torno da Fonte do Rossio. Mantém altitude acima das copas e da fonte!',
    2: 'Pista (Grau 2): Atravessa (-3.5, 4, 3.5), (0, 8.5, 4.2) e (3.5, 4, 3.5) usando ir_para() ou movimentos combinados, e regressa a (0, 0).',
    3: 'Pista (Grau 3): Passa pelos 3 centros a 3.5–4.2 m de altitude para evitar colisões e termina em (0, 0) com aterrar().',
  },
  'missao-23': {
    1: 'Pista (Grau 1): Para um espetáculo de drones precisas de levantar o enxame, desenhar pelo menos duas figuras no céu noturno, mudar de cor e tirar foto!',
    2: 'Pista (Grau 2): Começa com enxame_iniciar(12), escolhe cores com enxame_cor() e muda a figura com enxame_formacao() duas vezes.',
    3: 'Pista (Grau 3): Combina enxame_iniciar(12), duas formações diferentes (como "circulo" e "coracao" ou "viriato"), duas cores (como "turquesa" e "arco_iris") e foto().',
  },
  'voo-livre': {
    1: 'Pista (Grau 1): No Voo Livre não há metas obrigatórias — podes experimentar comandos manuais no ecrã/teclado ou testar sequências criativas em blocos ou Python!',
    2: 'Pista (Grau 2): Experimenta combinar velocidade(), rodar_dir(), inclinacao da câmara com inclinar(-30) e tirar uma fotografia com foto().',
    3: 'Pista (Grau 3): Para manobrar manualmente, carrega em Descolar e usa W/A/S/D, Q/E e Espaço/Shift; se preferires programar, combina ciclos com mudanças de cor do LED!',
  },
};

const COMANDOS_SOLUCAO_REGEX =
  /\b(descolar|aterrar|frente|tras|esquerda|direita|subir|descer|rodar_dir|rodar_esq|ir_para|camara_termica|inspecionar|alerta|enxame_iniciar|enxame_formacao|enxame_cor|enxame_mover|enxame_aterrar)\s*\(/gi;

/**
 * Remove ou substitui eventuais referências a pessoas reais, empresas ou recordes,
 * convertendo em exemplos genéricos alternados entre "uma pilota" e "um piloto".
 */
export function sanitizarReferenciasArgos(resposta: string): string {
  if (!resposta) return '';
  let alternarGenero = 0;
  const proximoExemploPiloto = () => {
    alternarGenero += 1;
    return alternarGenero % 2 === 1 ? 'uma pilota' : 'um piloto';
  };

  let texto = resposta;

  // Pessoas reais frequentemente citadas em exemplos de aviação ou tecnologia
  texto = texto.replace(
    /\b(?:Santos[\s-]Dumont|Irm[aã]os\s+Wright|Wright\s+Brothers|Amelia\s+Earhart|Ada\s+Lovelace|Alan\s+Turing|Grace\s+Hopper|Elon\s+Musk|Jeff\s+Bezos|Bill\s+Gates|Steve\s+Jobs|Mark\s+Zuckerberg|Gago\s+Coutinho|Sacadura\s+Cabral)\b/gi,
    () => proximoExemploPiloto()
  );

  // Empresas / fabricantes comerciais
  texto = texto.replace(
    /\b(?:DJI(?:\s+Mini\s+\d+\s*(?:Pro)?)?|Parrot|Skydio|Autel(?:\s+Robotics)?|Boston\s+Dynamics|SpaceX|Tesla|Amazon|Google|Microsoft|Apple|Meta|Boeing|Airbus)\b/gi,
    (match) => (/dji/i.test(match) ? 'o drone' : 'uma equipa técnica')
  );

  // Recordes mundiais / históricos / Guinness
  texto = texto.replace(
    /\b(?:Guinness(?:\s+World\s+Records)?|recordes?\s+(?:mundia(?:l|is)|ol[ií]mpicos?|do\s+mundo|hist[oó]ricos?|de\s+velocidade|de\s+altitude|de\s+dist[aâ]ncia))\b/gi,
    'um objetivo exigente'
  );

  return texto;
}

/**
 * Garante que o Argos nunca entrega a solução completa pronta a copiar.
 */
export function filtrarSolucao(
  resposta: string,
  missaoId: string,
  grauPista: 1 | 2 | 3
): { respostaSegura: string; bloqueadaSolucao: boolean } {
  const texto = sanitizarReferenciasArgos((resposta || '').trim());
  if (!texto) {
    return {
      respostaSegura: PISTAS_POR_MISSAO[missaoId]?.[grauPista] ?? PISTAS_POR_MISSAO['missao-1'][grauPista],
      bloqueadaSolucao: false,
    };
  }

  // Verificar blocos de código grandes ou sequências com 3+ comandos de voo encadeados
  const blocosCodigo = texto.match(/```[\s\S]*?```/g) || [];
  let contemSolucaoCompleta = false;

  for (const bloco of blocosCodigo) {
    const comandosNoBloco = bloco.match(COMANDOS_SOLUCAO_REGEX) || [];
    if (comandosNoBloco.length >= 3 || /for\s+\w+\s+in\s+range\s*\(\s*4\s*\)/.test(bloco)) {
      contemSolucaoCompleta = true;
      break;
    }
  }

  // Verificar também fora de blocos markdown se listar sequência completa (descolar + >=2 comandos + aterrar)
  const todosComandos = texto.match(COMANDOS_SOLUCAO_REGEX) || [];
  const temDescolarEAterrar =
    /\bdescolar\s*\(/i.test(texto) && /\baterrar\s*\(/i.test(texto) && todosComandos.length >= 3;

  if (todosComandos.length >= 4 || temDescolarEAterrar) {
    contemSolucaoCompleta = true;
  }

  if (!contemSolucaoCompleta) {
    return { respostaSegura: texto, bloqueadaSolucao: false };
  }

  // Remover blocos de código extensos e entregar pista graduada orientada
  const semBlocos = texto
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const pistaSegura =
    PISTAS_POR_MISSAO[missaoId]?.[grauPista] ?? PISTAS_POR_MISSAO['missao-1'][grauPista];

  const prefixo = semBlocos && semBlocos.length > 25 && semBlocos.length < 260 ? `${semBlocos}\n\n` : '';
  return {
    respostaSegura: `${prefixo}${pistaSegura}\n\n(Não entrego o programa completo para que possas construir o raciocínio passo a passo!)`,
    bloqueadaSolucao: true,
  };
}

/**
 * Se o aluno não tiver código preenchido com mais de 1 linha própria,
 * impede qualquer referência a código existente no editor e pede a primeira instrução.
 */
export function aplicarRegraCodigoMinimo(
  resposta: string,
  codigoAtual: string | undefined,
  missaoId: string,
  grauPista: 1 | 2 | 3
): string {
  if (temCodigoProprioSuficiente(codigoAtual)) {
    return resposta;
  }

  const texto = (resposta || '').trim();
  const afirmaCodigoExistente =
    /\b(j[aá]\s+tens\s+(?:c[oó]digo|blocos|instru[cç][oõ]es|uma\s+instru[cç][aã]o|programa)|o\s+teu\s+c[oó]digo\s+(?:atual|j[aá]|tem|est[aá])|no\s+teu\s+c[oó]digo|no\s+c[oó]digo\s+(?:que\s+escreveste|do\s+editor)|pelo\s+teu\s+c[oó]digo|vejo\s+que\s+(?:j[aá]\s+)?(?:escreveste|tens|colocaste)|reparei\s+que\s+(?:o\s+teu\s+programa|j[aá]\s+escreveste|j[aá]\s+tens)|o\s+teu\s+programa\s+j[aá]|o\s+teu\s+drone\s+j[aá]\s+descolou|tens\s+no\s+editor)\b/i.test(
      texto
    );

  const pedidoPrimeiraInstrucao =
    'Ainda não tens código próprio suficiente no editor. Escreve a primeira instrução no editor (por exemplo, descolar) para começarmos!';

  if (!texto || afirmaCodigoExistente) {
    const pista =
      PISTAS_POR_MISSAO[missaoId]?.[grauPista] ?? PISTAS_POR_MISSAO['missao-1'][grauPista];
    return `${pedidoPrimeiraInstrucao}\n\n${pista}`;
  }

  const jaPedePrimeiraInstrucao =
    /(?:escreve|coloca|adiciona|começa\s+(?:por|a\s+escrever))\s+a\s+primeira\s+instru/i.test(
      texto
    );
  return jaPedePrimeiraInstrucao ? texto : `${pedidoPrimeiraInstrucao}\n\n${texto}`;
}

/**
 * Motor local de regras pedagógicas em Português de Portugal (fallback garantido).
 */
export function responderComRegrasLocais({
  pergunta,
  missaoId,
  nivelId,
  grauPista,
  codigoAtual = '',
  estadoTarefas = [],
}: ContextoLocalArgos): string {
  const q = pergunta.toLowerCase();
  const ehPre = nivelId === 'pre-escolar';
  const codigo = codigoAtual.trim();
  const codigoSuficiente = temCodigoProprioSuficiente(codigo);

  if (ehPre) {
    if (!codigoSuficiente) {
      return 'Ainda não tens blocos suficientes no editor. Escolhe e coloca a primeira instrução (a seta para cima para descolar) para começarmos!';
    }
    if (grauPista === 1) {
      return 'Olha para as setas coloridas! Como faz uma pilota ou um piloto antes de avançar: primeiro usamos a seta para cima na pista amarela para o drone levantar voo. Qual seta aponta para a frente?';
    }
    if (grauPista === 2) {
      return 'Experimenta juntar 3 figuras por ordem: 1) Descolar (seta para cima na pista), 2) Avançar (seta grande para cima) e 3) Aterrar (seta para baixo no chão verde).';
    }
    return 'No topo coloca a peça azul escura de Descolar (2), por baixo encaixa a peça de Frente (4) e no fundo fecha com a peça laranja de Aterrar!';
  }

  // Nunca referir código do aluno nem dizer que já tem código se tiver 0 ou 1 linha própria
  if (!codigoSuficiente) {
    const pista = PISTAS_POR_MISSAO[missaoId]?.[grauPista] ?? PISTAS_POR_MISSAO['missao-1'][grauPista];
    return `Ainda não tens código próprio suficiente no editor. Escreve a primeira instrução no editor (por exemplo, descolar(2)) para começarmos!\n\n${pista}`;
  }

  // Análise rápida do código atual do aluno (apenas quando tem > 1 linha própria)
  if (
    !/\bdescolar\s*\(/.test(codigo) &&
    !/\benxame_iniciar\s*\(/.test(codigo)
  ) {
    return 'No teu código ainda falta a instrução descolar(). Tal como um piloto ou uma pilota verifica a pista antes de avançar, o drone precisa de levantar voo até uma altura segura (por exemplo, 2 metros).';
  }

  if (
    missaoId !== 'voo-livre' &&
    /\bdescolar\s*\(/.test(codigo) &&
    !/\baterrar\s*\(/.test(codigo) &&
    (q.includes('aterr') || q.includes('termina') || q.includes('acabar') || estadoTarefas[0])
  ) {
    return 'O teu drone já descolou, mas falta terminar o voo em segurança! Lembra-te de colocar aterrar() no final do programa quando estiveres sobre o alvo.';
  }

  if (q.includes('erro') || q.includes('não funciona') || q.includes('nao funciona') || q.includes('bug')) {
    return 'Para encontrar o erro: 1) Verifica se os parênteses estão fechados, como em frente(4); 2) Confirma se descolar() está antes dos movimentos; 3) Carrega em Repor e observa passo a passo onde o drone pára.';
  }

  if (q.includes('ciclo') || q.includes('repetir') || q.includes('for') || q.includes('quadrado')) {
    if (grauPista === 1) {
      return 'Um ciclo serve para não repetires os mesmos blocos várias vezes. Quantos lados iguais tem um quadrado?';
    }
    return PISTAS_POR_MISSAO['missao-3'][grauPista];
  }

  if (
    q.includes('termica') ||
    q.includes('térmica') ||
    q.includes('calor') ||
    q.includes('temperatura')
  ) {
    return 'Podes ligar a câmara térmica com camara_termica(True) (ou no botão Térmica da Câmara de Bordo) e ler a temperatura do alvo no centro com temperatura_alvo() ou inspecionar().';
  }

  if (q.includes('falso') || q.includes('alerta') || q.includes('sirene')) {
    return 'Quando identificares uma ocorrência, usa alerta("tipo", "mensagem") — por exemplo "incendio", "pessoa", "animal", "veiculo", "obstaculo" ou "falso_alarme" (que abre uma janela cinzenta com aviso grave).';
  }

  if (
    q.includes('visao') ||
    q.includes('visão') ||
    q.includes('detetar') ||
    q.includes('inspecionar') ||
    q.includes('contar')
  ) {
    return 'Tens funções de visão disponíveis: inspecionar(), detetar_objetos(), detetar_cor("cor"), tipo_detetado() e contar_objetos("tipo"). Lembra-te de inclinar a câmara com inclinar(-30) se o alvo estiver no chão.';
  }

  if (q.includes('camara') || q.includes('câmara') || q.includes('foto')) {
    return 'Podes apontar a câmara do drone com inclinar(-30), ativar a visão térmica com camara_termica(True) e guardar uma imagem da câmara de bordo com foto().';
  }

  if (q.includes('distancia') || q.includes('distância') || q.includes('sensor')) {
    return 'O bloco/função distancia("frente") mede quantos metros faltam até ao limite ou obstáculo nessa direção (também podes usar "tras", "esquerda", "direita" ou "baixo").';
  }

  if (
    q.includes('enxame') ||
    q.includes('formacao') ||
    q.includes('formação') ||
    q.includes('espetaculo') ||
    q.includes('espetáculo') ||
    q.includes('drone_lod')
  ) {
    return 'Para coreografar o enxame usa enxame_iniciar(qtd), enxame_formacao("circulo" | "coracao" | "estrela" | "viriato" | "v" | "quadrado" | "linha" | "espiral"), enxame_cor("turquesa" | "arco_iris"...) e enxame_aterrar().';
  }

  if (q.includes('rossio') || q.includes('colis') || q.includes('viseu')) {
    return 'No Rossio de Viseu existem colisores nos edifícios, fonte e árvores: voa acima de 3.2 m para sobrevoar a fonte ou usa distancia() para evitar obstáculos.';
  }

  const pistasMissao = PISTAS_POR_MISSAO[missaoId] || PISTAS_POR_MISSAO['missao-1'];
  return pistasMissao[grauPista];
}
