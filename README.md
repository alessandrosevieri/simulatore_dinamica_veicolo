# Dinamica del veicolo — simulatore didattico 3D

Simulatore didattico 3D di dinamica del veicolo (auto e moto) per il browser: angoli caratteristici delle sospensioni, movimento del veicolo, trasferimento di carico, sottosterzo/sovrasterzo e piega in curva. Funziona senza server esterno, su qualsiasi sistema operativo.

Ispirato, per stile e struttura, al simulatore di diagnosi guasti dello stesso autore (repository separato, non modificato).

## Versione attuale (fase 2 del percorso di sviluppo)

- **Auto**: sospensione anteriore McPherson, posteriore a quadrilateri a bracci disuguali. Angoli visibili e modificabili: campanatura, convergenza, incidenza.
- **Moto**: forcella anteriore rovesciata, forcellone con monoammortizzatore a leveraggio.
- **3 prove di guida**: frenata, curva a raggio costante, dosso (per la moto: dosso ripetuto, per mostrare l'impacchettamento).
- **4 casi con malfunzionamento**: 2 per l'auto (convergenza errata dopo urto, molla posteriore cedimento), 2 per la moto (SAG sbagliato per il peso del pilota, estensione troppo chiusa).
- **Modalità**: Esplora (cursori liberi), Guidata (i 4 casi, con cursore di correzione parziale), Verifica (le 3 prove con numeri calcolati dal modello fisico).

## Convenzione dei segni

Dichiarata in `js/suspkinematics.js`: assi X laterale, Y verticale, Z longitudinale; camber negativo = ruota inclinata in alto verso l'interno; toe positivo = convergenza; caster positivo = asse di sterzo inclinato verso il retro in alto.

## Fisica e verifica

Le formule (trasferimento di carico, rigidezza pneumatico/carico, gradiente di sottosterzo, piega moto, massa-molla-smorzatore) sono in `js/vehdyn.js`, senza dipendenze da Three.js. Sono verificate con numeri reali in `verify/verify.mjs`:

    node verify/verify.mjs

Risultati dell'ultima verifica: tutte le prove tornano (somma dei carichi = peso; più rigidezza antirollio davanti aumenta il sottosterzo; frequenza propria scocca nel range 1-1.5 Hz; piega teorica e piega da modello coerenti entro una piccola correzione dovuta alla corona del pneumatico).

Semplificazioni dichiarate: nessuna elasto-cinematica delle boccole, nessuna aerodinamica, un solo parametro di sensibilità al carico per il pneumatico, nessun modello dinamico di wobble/weave della moto (solo accennati nel testo).

## File

- `js/suspkinematics.js`: cinematica delle sospensioni dai punti di attacco reali (auto) e geometria forcella (moto)
- `js/vehdyn.js`: fisica verticale, trasferimento di carico, pneumatico, sottosterzo/sovrasterzo, piega moto
- `js/car3d.js`, `js/moto3d.js`: geometria 3D, aggiornata dalla stessa cinematica usata per i numeri
- `js/cases.js`: i 4 casi con malfunzionamento
- `js/tests.js`: le 3 prove di guida
- `js/app.js`: interfaccia e collegamento di tutto
- `js/vendor/`: Three.js e utilità (licenza MIT), copiate dall'altro repository dell'autore
- `verify/verify.mjs`: verifica numerica della fisica (da lanciare con Node, non fa parte del sito)

## Prova in locale

Dalla cartella del progetto:

    python3 -m http.server 8000

poi apri http://localhost:8000

## Pubblicazione su GitHub Pages

Il repository è attualmente **privato**: GitHub Pages gratuito richiede un repository pubblico. Per pubblicarlo: rendi il repository pubblico (Settings → General → Danger Zone → Change visibility), poi Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save.

## Prossime fasi

Altre sospensioni (quadrilateri anteriori, ponte rigido, multilink...), altri fenomeni (bump steer più completo, effetto giroscopico moto), tutti i casi previsti dalla specifica, poi modalità Verifica con punteggio e area docente (riusata dall'altra app).
