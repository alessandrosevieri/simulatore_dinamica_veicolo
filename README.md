# Dinamica del veicolo

Simulatore didattico 3D per capire come si muovono auto e moto, come lavorano le sospensioni e che cosa cambia modificando gli angoli. Funziona nel browser, senza server e senza installare nulla.

## Che cosa contiene questa versione

- **Auto**: McPherson davanti; dietro si scelgono dieci tipi: quadrilateri con bracci disuguali o uguali, multilink, bracci longitudinali, bracci obliqui, ponte torcente, ponte rigido con balestre o con molle, De Dion, push-rod.
- **Moto**: sette avantreni (forcella rovesciata, tradizionale, a parallelogramma, Earles, Telelever, Hossack, sterzo nel mozzo) e cinque retrotreni (leveraggio, doppio ammortizzatore, cantilever, monobraccio, cardano).
- Il tipo scelto cambia misure, modello 3D e prova su strada.
- **Angoli e misure** disegnati sul modello, con valore e segno. Accanto a ogni voce e a ogni cursore c'è scritto che cosa succede se aumenta e se diminuisce. Per campanatura, convergenza e incidenza c'è un cursore che esagera il disegno.
- **Prove su strada**: frenata, accelerazione, curva, slalom, cambio di corsia, dosso, buca, vento laterale; per la moto anche il colpo al manubrio (sbacchettamento e serpeggiamento). Rallentatore, pausa, ripetizione, sei telecamere, grafici, cerchio di aderenza. Per l'auto e per la moto c'è anche il rettilineo per controllare se va dritta.
- **Confronto**: le ultime otto prove restano in memoria, numerate. Si scelgono due prove e si guardano affiancate: ogni finestra ha la sua strada, il suo fondo e il suo carico.
- **Spiegazioni**: sotto ogni comando si legge come si regola in officina, l'effetto diretto e gli effetti indiretti. Quando lo si muove compaiono le altre misure cambiate, calcolate in quel momento.
- **Esplora**: regolazioni libere. **Guidata**: 23 clienti con un difetto da trovare, 12 per l'auto e 11 per la moto.
- **Lezioni**: 100 esperienze guidate, 61 per l'auto e 39 per la moto, su 13 argomenti e tre livelli. Ogni lezione ha cinque fasi: Leggi, Prepara, Osserva, Concludi, Riepilogo. Lampeggia un solo comando per volta e si può sempre tornare indietro. La scheda si compila da sola con valori, previsioni, risultati, risposte e passaggi, senza nomi. Aggiungendo `?lezione=41` all'indirizzo si apre subito quella lezione. Tutto resta nel browser solo finché la scheda è aperta.
- **Verifica**: un cliente a sorpresa, una sola consegna, punteggio su 100 e scheda finale da stampare o copiare. I valori si leggono solo dopo averli misurati. Non viene salvato nessun dato dello studente.
- **Area docente**: si scelgono da uno a otto veicoli, il tempo, l'ordine e che cosa vede lo studente alla fine. Si ottengono un link e un codice.

## Area docente: come funziona

1. Si apre l'indirizzo del sito aggiungendo in fondo `?docente`. Senza quella parola il pulsante non compare, quindi gli studenti non lo vedono. In fondo al pannello si preme «Area docente», si scelgono i veicoli e si copia il link o il codice.
2. Con il link si apre subito la prova. Con il codice si va in «Verifica» e lo si scrive in «Hai un codice?».
3. Alla fine lo studente trova «Consegna al docente» sotto il punteggio: scrive nome e classe e consegna. Il risultato arriva per posta o nel foglio Google scelto dal docente nel portale. Il link contiene già la destinazione; con il codice scritto a mano il pannello chiede l'email del docente.
4. Una prova già consegnata non si rifà ricaricando la pagina. Se la si ricomincia, la consegna dice quante volte è stata aperta su quel dispositivo.

La consegna usa il modulo comune `https://alessandrosevieri.github.io/consegna.js`, che non si copia qui: lo carica `js/consegna-docente.js`. Lezioni, Guidata e Verifica libera non consegnano nulla. Email e parametro `consegna` non finiscono mai nelle segnalazioni.

**Se lo studente esce dalla prova.** L'app se ne accorge quando cambia scheda, finestra o app, quando lascia lo schermo intero e quando chiude o ricarica la pagina. Copre la prova, segna ora e durata nella scheda e toglie i punti decisi dal docente. Se è impostata la consegna anticipata, la prova si chiude da sola. Un sito non può impedire di uscire e non vede un secondo telefono sul banco.

Il lavoro si salva nel browser, senza nomi: dopo una ricarica si riprende da dove si era.

Il codice contiene la prova ma non è una protezione: chi legge il programma può trovare i casi. Nel browser restano l'ultima prova svolta e quante volte è stata iniziata, senza nomi. Un link già dato può non funzionare più se si tolgono casi da `js/casi.js`.

## Tastiera

In officina: W e S beccheggio, A e D rollio o piega, Q ed E su e giù, frecce per lo sterzo. Si possono tenere premuti insieme.
Durante la prova: spazio pausa, R ripeti, L rallentatore, C telecamera, frecce avanti e indietro.

## Segni

Assi: X a sinistra, Y in alto, Z in avanti. Campanatura positiva: parte alta della ruota verso l'esterno. Convergenza positiva: parte davanti verso l'interno. Incidenza positiva: parte alta dell'asse di sterzo all'indietro.

## Che cosa è semplificato

- Bracci, boccole e telai sono rigidi; non c'è aerodinamica; i freni non bloccano le ruote.
- Moto: telaio e forcella non flettono. Sbacchettamento (wobble) e serpeggiamento (weave) usano un modello a parte, per piccole oscillazioni e con pilota quasi passivo: frequenze realistiche, velocità solo indicative.
- Vento: la spinta usa coefficienti indicativi. Guidatore e pilota sono modelli semplici, non professionisti.
- Tipi di sospensione: la massa di un ponte rigido è divisa tra le due ruote; la barra di torsione del ponte torcente è quella dell'auto di serie.
- Il consumo delle gomme è una stima indicativa.
- Tutti i valori sono didattici: vanno controllati dai docenti di laboratorio.

## File da correggere

- `js/dati.js`: misure, masse, rigidezze, tolleranze
- `js/casi.js`: testi e valori dei casi; in fondo le risposte proposte nella Verifica
- `js/grandezze.js`: spiegazioni di angoli e misure
- `js/verifica.js`: pesi del punteggio (`PUNTI`), con i calcoli separati dall'interfaccia
- `js/consegna-docente.js`: passa il risultato della prova al modulo comune di consegna
- `js/prova.js`: codice, tempo e svolgimento della prova preparata dal docente
- `js/guardia.js`: controllo delle uscite durante la prova
- `js/lezioni.js`: valori, domande e conclusioni delle 100 lezioni, da correggere qui; `js/lezioni-testi.js`: spiegazione iniziale, comportamento corretto e pericoli, da correggere qui; `js/lezioni-stato.js` calcola istruzioni e risultati, `js/lezioni-ui.js` le mostra
- `js/segnalazioni.js`, `js/segnalazioni-ui.js`, `js/segnalazioni-config.js`: pulsante «Segnala un problema», invio al foglio Google e codice del caso
- `strumenti/segnalazioni.mjs`: rilegge una cartella e ricalcola i voti
- `js/variabili.js`: come si regola ogni variabile e che cosa comporta
- `js/tipi.js`: pregi e limiti dei tipi di sospensione
- `js/esiti.js`: frasi che descrivono le prove

Gli altri: `js/fisica/` calcoli, `js/grafica/` modelli e scena, `js/officina/` carrozzeria e officina copiate dal Banco diagnosi officina, `js/app.js` interfaccia, `js/vendor/` Three.js (licenza MIT).

## Controlli e prova in locale

    npm test                     # controlli numerici (serve Node)
    python3 -m http.server 8000  # poi apri http://localhost:8000

## GitHub Pages

Settings -> Pages -> Deploy from a branch -> `main` -> `/ (root)` -> Save. Con un account gratuito il repository deve essere pubblico.

## Segnalazioni

Il pulsante «Segnala un problema» è sempre in alto a sinistra, anche durante il compito. L'app allega da sola la situazione: valori impostati e risultati. Non chiede nomi.

Ogni segnalazione parte da sola verso un foglio Google con due schede: **Lezioni** e **Verifiche** (prova del docente o Verifica). «Arrivata» compare solo quando il foglio ha confermato. Senza rete resta sul dispositivo e riparte dopo. Il foglio scarta i doppioni.

Il foglio è riempito da un programma Apps Script. L'indirizzo sta in `js/segnalazioni-config.js` e serve solo ad aggiungere righe. Il foglio vero si usa solo dal sito; in locale (`localhost`) l'indirizzo è finto. A ogni aggiornamento dell'app si cambia `VERSIONE` nello stesso file.

**Codice del caso**, uguale per tutte le segnalazioni nate nello stesso punto: `LEZ-041-FACILE-OSSERVA-2` (lezione, numero, livello, fase, prova), `GUI-A05` (Guidata), `VER-M03` (Verifica libera), `PRO-A05` (prova del docente), `ESP-AUTO-CURVA` (Esplora).

**Rivedere le segnalazioni:** si scarica il foglio in Excel e si esegue `node strumenti/segnalazioni.mjs file.xlsx`. Il comando elenca le segnalazioni, rifà ogni prova con la versione attuale dell'app e ricalcola i voti. Si corregge solo quello che il docente ha confermato.

Nel compito ogni segnalazione ha un numero, scritto anche nella scheda finale: il docente sa di chi è senza nomi nel foglio.
