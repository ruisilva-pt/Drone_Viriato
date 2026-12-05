// Soluções de referência oficiais do Modo Professor (Missões 1 a 23).
// Importante: nenhuma solução é marcada como testada por omissão — só após execução real verificada.

export interface SolucaoProfessor {
  missaoId: string;
  codigoPython: string;
  notasPedagogicas: string;
}

export const SOLUCOES_PROFESSOR: SolucaoProfessor[] = [
  {
    missaoId: 'missao-1',
    codigoPython: 'descolar(2)\nfrente(4)\naterrar()\n',
    notasPedagogicas: 'Sequência linear básica: descolagem vertical, avanço até (0, 4) e aterragem.',
  },
  {
    missaoId: 'missao-2',
    codigoPython: 'descolar(2)\nfrente(3)\ndireita(3)\nsubir(1)\nfrente(3)\naterrar()\n',
    notasPedagogicas: 'Navegação 3D pelas 3 estrelas com subida intermédia de 1 metro.',
  },
  {
    missaoId: 'missao-3',
    codigoPython: 'descolar(2)\nfor i in range(4):\n    frente(4)\n    rodar_dir(90)\naterrar()\n',
    notasPedagogicas: 'Uso de ciclo for para desenhar um quadrado de 4 m de lado e regressar à base.',
  },
  {
    missaoId: 'missao-4',
    codigoPython:
      'descolar(2)\nir_para(-2, 3, 2)\nir_para(2, 6, 2.5)\nir_para(-2, 9, 2)\nir_para(0, 11, 1.5)\naterrar()\n',
    notasPedagogicas: 'Navegação por coordenadas cartesianas (x, y, z) através dos 3 arcos.',
  },
  {
    missaoId: 'missao-5',
    codigoPython:
      'descolar(2)\ninclinar(-35)\nir_para(0, 2.6, 1.8)\ninspecionar()\nir_para(3, 2.6, 1.8)\ninspecionar()\naterrar()\n',
    notasPedagogicas: 'Inclinação da câmara e inspeção visual dos marcadores vermelho e verde.',
  },
  {
    missaoId: 'missao-6',
    codigoPython:
      'descolar(2.2)\ninclinar(-30)\nir_para(-2, 2.6, 2)\ninspecionar()\nir_para(2, 3.6, 2)\ninspecionar()\nfoto()\n',
    notasPedagogicas: 'Inspeção de viaturas e registo fotográfico pela câmara de bordo.',
  },
  {
    missaoId: 'missao-7',
    codigoPython:
      'descolar(2)\ninclinar(-20)\nir_para(0, 2.4, 2)\ninspecionar()\nalerta("obstaculo", "Torre no trajeto")\nir_para(2.2, 3.5, 2)\nir_para(2.2, 6, 2)\nir_para(0, 8, 2)\naterrar()\n',
    notasPedagogicas: 'Deteção de obstáculo, emissão de alerta e contorno lateral seguro.',
  },
  {
    missaoId: 'missao-8',
    codigoPython:
      'descolar(2.2)\ncamara_termica(True)\ninclinar(-30)\nir_para(2, 3.6, 2)\ninspecionar()\n',
    notasPedagogicas: 'Ativação da câmara térmica FLIR e inspeção do foco de calor.',
  },
  {
    missaoId: 'missao-9',
    codigoPython:
      'descolar(2.2)\ncamara_termica(True)\ninclinar(-30)\nir_para(-3, 3.6, 2)\ninspecionar()\nalerta("incendio", "Incêndio ativo")\nfoto()\n',
    notasPedagogicas: 'Confirmação térmica de incêndio, alerta com sirene/voz e fotografia.',
  },
  {
    missaoId: 'missao-10',
    codigoPython:
      'descolar(2.5)\ncamara_termica(True)\ninclinar(-30)\nir_para(3, 5.6, 2)\ninspecionar()\nalerta("pessoa", "Pessoa localizada na neblina")\n',
    notasPedagogicas: 'Busca e salvamento com penetração térmica em nevoeiro denso.',
  },
  {
    missaoId: 'missao-11',
    codigoPython:
      'descolar(2.5)\nled("#feca1d")\ncamara_termica(True)\ninclinar(-30)\nir_para(-3, 2.6, 2)\ninspecionar()\nir_para(4, 5.6, 2)\ninspecionar()\nalerta("pessoa", "Duas pessoas localizadas")\n',
    notasPedagogicas: 'Operação noturna com LED de sinalização e inspeção de duas pessoas.',
  },
  {
    missaoId: 'missao-12',
    codigoPython:
      'descolar(2.2)\ncamara_termica(True)\ninclinar(-30)\nir_para(0, 3.6, 2)\ninspecionar()\nalerta("falso_alarme", "Chapa metálica fria")\n',
    notasPedagogicas: 'Identificação de falso alarme pela temperatura ambiente (< 25°C).',
  },
  {
    missaoId: 'missao-13',
    codigoPython:
      'descolar(2.4)\ncamara_termica(True)\ninclinar(-30)\nir_para(-3, 3.6, 2)\ninspecionar()\nalerta("falso_alarme", "Painel solar frio")\nir_para(3, 3.6, 2)\ninspecionar()\nalerta("incendio", "Foco florestal ativo")\n',
    notasPedagogicas: 'Triagem dupla comparando temperatura de falso alarme e incêndio real.',
  },
  {
    missaoId: 'missao-14',
    codigoPython:
      'descolar(2)\ninclinar(-25)\nir_para(0, 3.4, 2)\ninspecionar()\nalerta("animal", "Corço na pista")\nir_para(2.4, 5, 2)\nir_para(0, 9, 2)\naterrar()\n',
    notasPedagogicas: 'Proteção de fauna na pista com desvio seguro até à meta.',
  },
  {
    missaoId: 'missao-15',
    codigoPython:
      'descolar(2.2)\ncamara_termica(True)\ninclinar(-30)\nir_para(-2, 3.6, 2)\ninspecionar()\nir_para(2, 5.6, 2)\ninspecionar()\nalerta("veiculo", "Motor sobreaquecido")\nfoto()\n',
    notasPedagogicas: 'Inspeção térmica comparativa entre viatura desligada e motor quente.',
  },
  {
    missaoId: 'missao-16',
    codigoPython:
      'descolar(2)\ncamara_termica(True)\ninclinar(-20)\nir_para(0, 3, 2)\nir_para(2, 7, 2)\nir_para(0, 8.6, 2)\ninspecionar()\nalerta("pessoa", "Vítima localizada na meta")\n',
    notasPedagogicas: 'Corredor de emergência por arcos contornando o poste central.',
  },
  {
    missaoId: 'missao-17',
    codigoPython:
      'descolar(2.4)\ncamara_termica(True)\ninclinar(-30)\nir_para(-4, 3.6, 2)\ninspecionar()\nalerta("incendio", "Foco Oeste")\nir_para(0, 4.6, 2)\ninspecionar()\nalerta("falso_alarme", "Chapa metálica fria")\nir_para(4, 3.6, 2)\ninspecionar()\nalerta("pessoa", "Pessoa Este")\n',
    notasPedagogicas: 'Triagem completa de 3 ocorrências distintas em sequência.',
  },
  {
    missaoId: 'missao-18',
    codigoPython:
      'descolar(2.5)\nled("#00a3ad")\ncamara_termica(True)\ninclinar(-30)\nir_para(0, 3, 2.5)\nir_para(3, 6, 2.5)\nir_para(3, 6.8, 2)\ninspecionar()\nalerta("falso_alarme", "Sucata fria")\nir_para(-3, 6.8, 2)\ninspecionar()\nalerta("pessoa", "Sobrevivente localizado")\nfoto()\nir_para(0, 0, 2)\naterrar()\n',
    notasPedagogicas: 'Operação final noturna com nevoeiro, recolha, classificação, foto e regresso.',
  },
  {
    missaoId: 'missao-19',
    codigoPython:
      'descolar(3.2)\nir_para(0, 5, 3.2)\nir_para(-4, 6, 3.5)\nir_para(4, 6, 3.5)\nir_para(0, 1, 2)\naterrar()\n',
    notasPedagogicas: 'Sobrevoo da Fonte do Rossio acima de 3,2 m e recolha lateral sem colisões.',
  },
  {
    missaoId: 'missao-20',
    codigoPython:
      'descolar(3)\ninclinar(-25)\nir_para(0, 2.2, 2.6)\ninspecionar()\nir_para(0, 8.2, 3.2)\ninspecionar()\nfoto()\n',
    notasPedagogicas: 'Inspeção patrimonial da Fonte do Rossio e Paços do Concelho.',
  },
  {
    missaoId: 'missao-21',
    codigoPython:
      'descolar(3)\ncamara_termica(True)\ninclinar(-30)\nir_para(-4, 2.6, 2.4)\ninspecionar()\nalerta("foco_calor", "Aquecedor na esplanada")\nir_para(4, 2.6, 2.4)\ninspecionar()\nalerta("falso_alarme", "Toldo metálico frio")\n',
    notasPedagogicas: 'Vigilância térmica urbana no Rossio separando calor real de reflexo.',
  },
  {
    missaoId: 'missao-22',
    codigoPython:
      'descolar(3.5)\nir_para(-3.5, 4, 3.5)\nir_para(0, 8.5, 4.2)\nir_para(3.5, 4, 3.5)\nir_para(0, 0, 3)\naterrar()\n',
    notasPedagogicas: 'Circuito aéreo de 3 arcos em torno do Rossio com regresso à base.',
  },
  {
    missaoId: 'missao-23',
    codigoPython:
      'descolar(2)\nenxame_iniciar(12)\nenxame_cor("turquesa")\nenxame_formacao("circulo", 4.5, 3.6)\nenxame_cor("arco_iris")\nenxame_formacao("coracao", 4.8, 3.8)\nfoto()\nenxame_aterrar()\naterrar()\n',
    notasPedagogicas: 'Espetáculo noturno com 12 drones LOD, duas formações, duas cores e foto.',
  },
];
