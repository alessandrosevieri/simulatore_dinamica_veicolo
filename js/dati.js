// DATI DEI VEICOLI: valori didattici e indicativi, da far controllare ai docenti di laboratorio.
// Non descrivono nessun modello reale. Misure in metri, kg, N/m, N·s/m; angoli in gradi.
// Assi: X sinistra, Y alto, Z avanti. I punti sono quelli del lato SINISTRO; il destro è speculare.

export const AUTO = {
  massa: 1250, baricentro: { y: .53, z: .126 }, Ixx: 480, Iyy: 1750, Izz: 1900,
  massaRuota: [38, 38, 35, 35], raggio: .315, passo: 2.52, carreggiata: 1.51,
  nominali: {                                      // regolazioni corrette, per lato
    ant: { campanatura: -.7, convergenza: .1, incidenza: 4.5 },
    post: { campanatura: -1.2, convergenza: .15 }
  },
  tolleranze: {                                    // [min, max] per il colore verde o rosso al banco
    ant: { campanatura: [-1.3, -.1], convergenza: [-.05, .25], incidenza: [3.8, 5.2] },
    post: { campanatura: [-1.8, -.6], convergenza: [0, .3] },
    altezza: [-10, 10], diffLati: { campanatura: .5, incidenza: .5 }, spinta: [-.12, .12]
  },
  ant: {                                           // McPherson
    tipo: 'mcpherson', centro: [.755, .315, 1.26],
    snodo: [.70, .205, 1.265], duomo: [.541, .83, 1.216],
    braccio: [[.36, .222, 1.35], [.36, .222, 1.06]],
    tirante: [.663, .262, 1.13], cremagliera: [.33, .272, 1.13],
    biella: .72                                     // punto della barra antirollio lungo il braccio (0 = telaio, 1 = snodo)
  },
  post: {                                          // quadrilateri con bracci disuguali
    tipo: 'quadrilateri', centro: [.755, .315, -1.26],
    snodo: [.68, .185, -1.26], braccio: [[.30, .197, -1.08], [.30, .197, -1.44]],
    snodoAlto: [.655, .46, -1.275], braccioAlto: [[.40, .435, -1.06], [.40, .435, -1.47]],
    tirante: [.67, .225, -1.405], cremagliera: [.335, .2285, -1.405],
    mollaBasso: [.56, .19, -1.26], mollaAlto: [.475, .68, -1.26], biella: .55
  },
  // rigidezze riferite alla ruota; il programma le riporta alla molla con il rapporto di leva
  molla: [19000, 19000, 18000, 18000], ammCompr: [1100, 1100, 950, 950], ammEst: [2100, 2100, 1850, 1850],
  antirollio: [14000, 5000],
  vento: { y: .68, z: .32, area: 2.1, cy: 1.5 },    // punto dove spinge il vento laterale (z: davanti al baricentro), superficie frontale
  corsa: .075, tampone: 250000,                    // escursione libera attorno alla quota di marcia, rigidezza dei tamponi
  gomma: { rigidezza: 210000, smorz: 350, c1: 75000, c2: 6500, forma: 1.35, sensib: .12, Fz0: 3100, rilassamento: .35, spintaCamber: .10 }
};

export const MOTO = {
  massa: 190, pilota: 75, Ixx: 28, Iyy: 38, massaRuota: [16, 20],
  baricentroMoto: { y: .53, z: .04 }, baricentroPilota: { y: .93, z: -.13 }, baricentroPasseggero: { y: .98, z: -.42 },
  raggio: [.298, .315], corona: [.055, .08],       // raggio ruota e raggio della corona (sezione del battistrada)
  cannotto: 24.5, offset: .030, ruotaAnt: [0, .298, .71], ruotaPost: [0, .315, -.70],
  perno: [0, .42, -.10],
  leveraggio: { forcellone: [0, .335, -.34], bilanciere: [0, .22, -.17], biella: [0, .23, -.33], ammBilanciere: [0, .25, -.31], ammTelaio: [0, .61, -.20] },
  corsa: [.120, .125], sagNominale: [.035, .035],  // corsa totale e SAG con pilota da 75 kg
  mollaAnt: 20500, mollaPost: 23500,               // riferite alla corsa della ruota
  smorzAnt: [800, 1500], smorzPost: [750, 1500],   // compressione, estensione
  tampone: 160000, gomma: { rigidezza: 160000, smorz: 250, mu: 1.1 },
  vento: { y: .78, area: .75, cy: 1.1 }, pignone: [.405, -.045, .033], corona_: .095,   // pignone: y, z, raggio; raggio della corona
  pedana: [.28, .300, -.16],                       // primo punto che tocca terra in piega
  tolleranze: { sagPilota: [28, 42], sagStatico: [8, 25], cannotto: [23.9, 25.3], avancorsa: [99, 109], giri: [1, 2] }
};

export const FONDI = {
  asciutto: { nome: 'Asfalto asciutto', mu: 1.0 },
  bagnato: { nome: 'Asfalto bagnato', mu: .62 },
  sconnesso: { nome: 'Asfalto sconnesso', mu: .95, ruvido: .0055 }
};
