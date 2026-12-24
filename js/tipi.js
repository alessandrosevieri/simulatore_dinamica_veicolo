// Testi sui tipi di sospensione. Correggibili da un docente.
export const TESTI_AUTO = {
  quadrilateri: ['Due bracci a triangolo tengono il portamozzo. Quello sopra è più corto.', 'Quando la ruota sale, la campanatura diventa più negativa: in curva la gomma esterna resta bene appoggiata.', 'Costa e occupa spazio.'],
  uguali: ['Due bracci lunghi uguali e paralleli: con il portamozzo formano un parallelogramma.', 'Salendo e scendendo la ruota resta dritta rispetto alla scocca.', 'In curva la ruota si inclina insieme alla scocca: non recupera campanatura.'],
  multilink: ['Cinque bracci separati, ognuno con un compito. Qui la molla è ad aria.', 'I progettisti scelgono quasi liberamente come cambiano campanatura e convergenza.', 'Molti snodi: più usura, regolazione più lunga.'],
  longitudinali: ['Un braccio per lato, che ruota attorno a un asse trasversale. La molla è una barra di torsione, che si torce invece di accorciarsi.', 'Occupa poca altezza e lascia spazio nel bagagliaio.', 'In curva la ruota si inclina quanto la scocca, e il passo cambia con l\'escursione.'],
  obliqui: ['Un braccio per lato, con le due boccole su una linea obliqua.', 'Più semplice dei quadrilateri, ma recupera un po\' di campanatura.', 'Campanatura e convergenza cambiano molto con l\'escursione e il carico.'],
  torcente: ['Due bracci longitudinali uniti da una traversa che si può torcere.', 'Pochi pezzi, leggero ed economico. La traversa fa anche da barra antirollio.', 'Una ruota influenza un po\' l\'altra. Gli angoli di solito non si regolano.'],
  balestre: ['Un tubo unico collega le ruote. Le balestre, lamine d\'acciaio flessibili, fanno da molla e guidano il ponte.', 'Robusto, porta carichi pesanti, pochi pezzi.', 'Pesa molto sotto le molle e se una ruota sale inclina anche l\'altra.'],
  molle: ['Ponte rigido guidato da bracci. La barra Panhard, quella di traverso, lo tiene centrato.', 'Molle più morbide delle balestre e guida più precisa del ponte.', 'Resta pesante e le ruote non sono indipendenti.'],
  dedion: ['Un tubo unisce le ruote, ma il differenziale è fissato alla scocca. I semiassi portano solo il movimento.', 'Ruote sempre parallele come nel ponte rigido, con molto meno peso sotto le molle.', 'Se una ruota sale, si inclina anche l\'altra.'],
  pushrod: ['Quadrilateri con un\'asta, il push-rod, che spinge un bilanciere. Il bilanciere comprime la molla, messa dentro la scocca.', 'Meno peso e meno resistenza all\'aria vicino alla ruota. Il bilanciere fa scegliere il rapporto di leva.', 'Costosa e delicata: si usa nelle competizioni.']
};
export const TESTI_ANT = {
  rovesciata: ['I foderi larghi stanno in alto, fissati alle piastre. Gli steli sottili stanno in basso con la ruota.', 'La parte più robusta è dove la forcella si piega di più.', 'In frenata affonda e l\'avancorsa si riduce, come nella tradizionale.'],
  tradizionale: ['Gli steli sottili stanno in alto, i foderi larghi in basso con la ruota.', 'Semplice, economica, facile da revisionare.', 'Flette di più della rovesciata e in frenata affonda.'],
  parallelogramma: ['Un telaietto porta la ruota ed è collegato al cannotto da due coppie di biellette.', 'Si usava prima delle forcelle idrauliche.', 'Corsa breve e molti perni da ingrassare. L\'avancorsa cambia con l\'escursione.'],
  earles: ['La ruota è portata da un forcellone anteriore, con il perno dietro la ruota.', 'In frenata la moto quasi non affonda: la forza del freno spinge in su il braccio.', 'Pesante lontano dall\'asse di sterzo. L\'avancorsa cambia molto con la corsa.'],
  telelever: ['La forcella guida e sterza. Un braccio collegato al telaio porta la molla e le spinte della frenata.', 'In frenata affonda molto meno e l\'avancorsa resta alta.', 'Più pezzi e meno sensazione di quanto si sta frenando.'],
  hossack: ['Due bracci sovrapposti tengono un portaruota rigido, come i quadrilateri dell\'auto.', 'Affonda meno della forcella e il telaio lavora più in basso.', 'Lo sterzo ha bisogno di un collegamento snodato con il manubrio.'],
  mozzo: ['Un forcellone anteriore porta la ruota. L\'asse di sterzo è dentro il mozzo.', 'Separa del tutto sterzo e sospensione: l\'avancorsa resta quasi costante.', 'Lo sterzo passa da aste e snodi: meno diretto e poco angolo.']
};
export const TESTI_POST = {
  leveraggio: ['Forcellone, bielletta e bilanciere comprimono un solo ammortizzatore.', 'È progressivo: morbido all\'inizio, più duro verso fondo corsa.', 'I perni vanno ingrassati, altrimenti si bloccano.'],
  doppio: ['Due ammortizzatori, uno per lato, tra forcellone e telaio.', 'Semplice da controllare e sostituire.', 'Rapporto di leva quasi costante: poca progressione.'],
  cantilever: ['Un triangolo sopra il forcellone spinge un ammortizzatore quasi orizzontale.', 'Un solo ammortizzatore, senza biellette.', 'Poca progressione e peso messo in alto.'],
  monobraccio: ['Il forcellone ha un solo braccio. Qui il leveraggio è lo stesso del monoammortizzatore.', 'La ruota si smonta in fretta, come su un\'auto.', 'Per essere rigido il braccio deve essere più grosso e pesante.'],
  cardano: ['Un albero al posto della catena. Un braccio di reazione tiene ferma la scatola della coppia conica.', 'Niente catena da tendere e lubrificare.', 'Pesa di più sotto la molla.']
};
