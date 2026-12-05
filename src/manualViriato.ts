// Manual Oficial do Simulador Drone Viriato em 18 secções (Pronto para leitura e impressão A4)

export interface SecaoManual {
  numero: number;
  titulo: string;
  resumo: string;
  conteudo: string[];
  comandos?: string[];
}

export const SECOES_MANUAL_VIRIATO: SecaoManual[] = [
  {
    numero: 1,
    titulo: 'Introdução e Segurança de Voo',
    resumo: 'Objetivos pedagógicos do Simulador Drone Viriato e boas práticas antes de descolar.',
    conteudo: [
      'O Simulador Drone Viriato foi concebido para a Escola Secundária Viriato (Viseu) para ensinar pensamento computacional, programação por blocos, Python, visão computacional e coordenação de enxames com segurança.',
      'Antes de iniciar qualquer missão real ou simulada, verifica a zona de descolagem, confirma a altitude mínima dos obstáculos e assegura sempre uma aterragem controlada no final.',
    ],
  },
  {
    numero: 2,
    titulo: 'Ecrã de Arranque e Níveis de Ensino',
    resumo: 'Adaptação progressiva do Pré-escolar ao Ensino Superior.',
    conteudo: [
      'O simulador oferece seis perfis pedagógicos: Pré-escolar (blocos grandes com figuras), 1.º Ciclo e 2.º Ciclo (blocos), 3.º Ciclo (blocos com geração simultânea de Python), Secundário e Ensino Superior (editor Python completo).',
      'Cada aluno recebe um código anónimo automático (ex.: Lince-42) e pode opcionalmente identificar-se com consentimento informado, podendo apagar o nome a qualquer instante.',
    ],
  },
  {
    numero: 3,
    titulo: 'O Drone DJI Mini 5 Pro Virtual',
    resumo: 'Modelo 3D articulado, hélices animadas, câmara estabilizada e LED de estado.',
    conteudo: [
      'O drone virtual reproduz as proporções e o comportamento do DJI Mini 5 Pro com inclinação dinâmica (pitch e roll), rotação das quatro hélices, câmara estabilizada (gimbal) e LED programável.',
      'A iluminação frontal, os indicadores de bateria na fuselagem e a câmara de bordo respondem em tempo real aos comandos programados.',
    ],
  },
  {
    numero: 4,
    titulo: 'Sistema de Coordenadas 3D (X, Y, Z)',
    resumo: 'Como funcionam as posições no espaço aéreo da pista e do Rossio.',
    conteudo: [
      'O eixo X representa o deslocamento lateral (negativo à esquerda, positivo à direita), o eixo Y representa o avanço em profundidade (positivo para a frente da pista) e o eixo Z representa a altitude acima do solo em metros.',
      'O centro da pista de descolagem encontra-se em (0, 0, 0) e os limites seguros da arena situam-se entre -14,5 m e +14,5 m na horizontal e até 16 m de altitude.',
    ],
  },
  {
    numero: 5,
    titulo: 'Programação por Blocos e Pré-escolar',
    resumo: 'Encaixe visual com Blockly e blocos pictográficos para crianças que ainda não lêem.',
    conteudo: [
      'Nos níveis iniciais, cada bloco representa uma ação clara de voo, câmara, ciclo ou enxame. Os blocos ligam-se de cima para baixo por ordem de execução.',
      'No modo Pré-escolar, os blocos são ampliados com ícones visuais intuitivos (setas direcionais, estrela, câmara, aterragem) para aprendizagem sem dependência da leitura.',
    ],
  },
  {
    numero: 6,
    titulo: 'Editor Python e Motor Pyodide / JS',
    resumo: 'Execução assíncrona linha a linha com destaque visual e consola de saída.',
    conteudo: [
      'No editor Python podes escrever programas completos com variáveis, condições if/else, ciclos for/while e chamadas à API em português do Drone Viriato.',
      'Durante a execução, a linha ativa fica destacada e as instruções print() surgem na consola de telemetria em tempo real.',
    ],
  },
  {
    numero: 7,
    titulo: 'Comandos Base de Descolagem, Voo e Aterragem',
    resumo: 'Movimentos essenciais no espaço tridimensional.',
    conteudo: [
      'Um programa de voo começa habitualmente por descolar(altura) para subir com segurança antes de avançar.',
      'Os deslocamentos relativos dependem da orientação atual do drone, garantindo aterragem suave com aterrar() ao regressar ao solo.',
    ],
    comandos: ['descolar(2)', 'frente(4)', 'tras(2)', 'esquerda(2)', 'direita(2)', 'subir(1)', 'descer(1)', 'aterrar()'],
  },
  {
    numero: 8,
    titulo: 'Rotações e Navegação Direta por Coordenadas',
    resumo: 'Controlo da orientação (guinada) e trajetória direta ir_para(x, y, z).',
    conteudo: [
      'Usa rodar_dir(graus) ou rodar_esq(graus) para alterar a direção para onde o drone aponta antes de avançar.',
      'Para trajetórias precisas através de arcos ou pontos de inspeção, usa ir_para(x, y, z) e ajusta a velocidade com velocidade(v) entre 0,5 e 12 m/s.',
    ],
    comandos: ['rodar_dir(90)', 'rodar_esq(90)', 'ir_para(x, y, z)', 'velocidade(4)', 'esperar(1)'],
  },
  {
    numero: 9,
    titulo: 'Ciclos de Repetição e Algoritmos',
    resumo: 'Automatizar figuras geométricas e patrulhas com menos código.',
    conteudo: [
      'Em vez de repetir blocos manualmente, os ciclos (for i in range(4):) tornam os programas mais curtos, legíveis e fáceis de manter.',
      'Na Missão 3 (O Quadrado Perfeito) e nas patrulhas avançadas, a combinação de ciclos com rotações de 90° permite cumprir percursos fechados com precisão máxima.',
    ],
  },
  {
    numero: 10,
    titulo: 'Modo Voo Livre e Pilotagem Manual',
    resumo: 'Controlo em direto por teclado ou painel tátil sem restrições.',
    conteudo: [
      'Na missão Voo Livre podes testar manobras em tempo real usando o teclado (W/A/S/D para mover, Q/E ou setas laterais para rodar, Espaço/Shift para subir/descer e V para descolar/aterrar) ou os botões no ecrã.',
      'Este modo é ideal para explorar livremente o cenário 3D, experimentar a câmara térmica e ajustar a velocidade antes de programar.',
    ],
  },
  {
    numero: 11,
    titulo: 'Câmara de Bordo (FPV), Zoom, Inclinação e Foto',
    resumo: 'Operação do gimbal e captura de registos fotográficos.',
    conteudo: [
      'A Câmara de Bordo mostra a perspetiva em primeira pessoa do drone. Podes inclinar o gimbal entre -85° (para o chão) e +25° (para cima) e aplicar zoom até 4x.',
      'O comando foto() regista uma fotografia e descarrega a imagem da câmara de bordo para documentar inspeções e espetáculos.',
    ],
    comandos: ['inclinar(-30)', 'zoom(2)', 'foto()', 'led("#feca1d")'],
  },
  {
    numero: 12,
    titulo: 'Sensores de Visão e Deteção de Cores e Objetos',
    resumo: 'Leitura inteligente do ambiente à frente da câmara.',
    conteudo: [
      'O drone dispõe de funções de visão para identificar objetos próximos, reconhecer cores, contar ocorrências por tipo e medir distâncias em qualquer direção.',
      'Inclinar a câmara para baixo (-25° a -35°) melhora a precisão ao inspecionar marcadores no pavimento ou veículos estacionados.',
    ],
    comandos: ['inspecionar()', 'detetar_objetos(12)', 'detetar_cor("vermelho")', 'tipo_detetado()', 'contar_objetos("veiculo")', 'distancia("frente")'],
  },
  {
    numero: 13,
    titulo: 'Câmara Térmica e Medição de Temperatura',
    resumo: 'Deteção infravermelha através de nevoeiro e ambientes noturnos.',
    conteudo: [
      'Ao ativar camara_termica(True), o sensor aplica uma paleta térmica em tempo real que revela assinaturas de calor mesmo sob nevoeiro denso ou escuridão.',
      'A função temperatura_alvo() devolve em graus Celsius (°C) o calor do objeto no centro da câmara, permitindo distinguir pessoas (~37°C) ou incêndios (>80°C) de superfícies frias.',
    ],
    comandos: ['camara_termica(True)', 'temperatura_alvo()'],
  },
  {
    numero: 14,
    titulo: 'Sistema de Alertas, Sirenes e Falsos Alarmes',
    resumo: 'Comunicação de ocorrências reais e tratamento rigoroso de falsos alarmes.',
    conteudo: [
      'Quando confirmares uma ocorrência com inspecionar(), chama alerta(tipo, mensagem) para abrir a janela de alerta com sirene sonora e anúncio vocal do Argos.',
      'Se um brilho suspeito apresentar temperatura ambiente baixa (como uma chapa metálica fria), emite alerta("falso_alarme", ...) — será exibida uma janela cinzenta com aviso grave.',
    ],
    comandos: ['alerta("incendio", "Foco ativo")', 'alerta("pessoa", "Vítima localizada")', 'alerta("falso_alarme", "Reflexo frio")'],
  },
  {
    numero: 15,
    titulo: 'Cenário Rossio de Viseu e Colisores 3D',
    resumo: 'Missões patrimoniais no centro histórico de Viseu e prevenção de colisões.',
    conteudo: [
      'Nas Missões 19 a 22 o simulador apresenta o cenário 3D do Rossio de Viseu com os Paços do Concelho, fonte central animada, casario histórico e tílias de jardim, acompanhado por uma barra de progresso.',
      'Edifícios históricos, árvores e a Fonte do Rossio possuem colisores físicos: planeia altitudes acima de 3,2 m sobre a fonte ou usa distancia() para evitar impactos.',
    ],
  },
  {
    numero: 16,
    titulo: 'Enxame de Drones e Espetáculos',
    resumo: 'Coreografia multi-drone com formações geométricas e iluminação sincronizada.',
    conteudo: [
      'Na Fase 4 podes comandar um enxame completo de drones com modelos LOD aerodinâmicos multi-peça e LED RGB sincronizado no topo.',
      'Podes iniciar até dezenas de drones, mudar cores (incluindo arco_iris), deslocar o grupo e alternar entre formações como linha, quadrado, circulo, v, coracao, espiral, estrela e viriato.',
    ],
    comandos: ['enxame_iniciar(12)', 'enxame_formacao("coracao", 4.5, 3.6)', 'enxame_cor("arco_iris")', 'enxame_mover(0, 2, 0)', 'enxame_aterrar()'],
  },
  {
    numero: 17,
    titulo: 'Tutor Inteligente Argos, Áudio e Modo Simplificado',
    resumo: 'Apoio pedagógico por pistas graduadas, síntese vocal e otimização de hardware.',
    conteudo: [
      'O Tutor Argos (botão flutuante ou tecla T) fornece pistas graduais de Grau 1 a 3 em Português de Portugal sem revelar soluções completas e filtra automaticamente dados pessoais antes de qualquer envio.',
      'O sistema áudio garante silêncio absoluto das hélices quando o drone está parado/aterrado. Em computadores com menor capacidade gráfica, um aviso propõe automaticamente a Versão Simplificada.',
    ],
  },
  {
    numero: 18,
    titulo: 'Avaliação, XP, Medalhas, Impressão A4 e Modo Professor',
    resumo: 'Progressão gamificada, exportação de dados, fichas imprimíveis e gestão de turma.',
    conteudo: [
      'Cada missão concluída atribui estrelas (1 a 3), pontos de experiência (XP), subida de patente de piloto e desbloqueio de medalhas Viriato. O progresso pode ser exportado e importado em JSON e CSV.',
      'Tanto os alunos (fichas da missão atual, fichas do nível, manual e certificado) como os docentes no Modo Professor protegido por PIN (turma, testes reais das soluções, impressão A4 e definições) dispõem de ferramentas completas de acompanhamento.',
    ],
  },
];
