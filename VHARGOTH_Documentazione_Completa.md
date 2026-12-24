# VHARGOTH — Documentazione completa del progetto

**Versione analizzata:** `0.5.3` (valore dichiarato in `js/core/Version.js`)  
**Pacchetto analizzato:** `Vargoth_Modificato.zip`  
**Tipologia:** action RPG dark fantasy, demo giocabile in HTML, CSS e JavaScript  
**Piattaforme previste dalla struttura attuale:** browser desktop e mobile; installazione PWA; variante 3D sperimentale.

> Questo documento descrive ciò che è presente nel pacchetto esaminato e distingue le funzionalità implementate dai contenuti progettuali ancora descritti nella Bibbia Narrativa V3. Non tutto ciò che compare nella Bibbia è già giocabile nella demo.

---

## 1. Panoramica del progetto

**Vhargoth — Cronache dell'Anima Spezzata** è un action RPG dark fantasy costruito attorno a un'idea centrale: l'anima umana non è semplicemente buona o malvagia, ma può essere ferita, deformata, corrotta, purificata o portata a un equilibrio difficile.

Il progetto combina:

- esplorazione di ambienti interconnessi;
- combattimento in tempo reale con armi, abilità e schivata;
- boss dotati di pattern e fasi di combattimento;
- progressione tramite essenze e potenziamento delle statistiche;
- una meccanica di corruzione dell'anima che modifica il percorso e il finale;
- narrazione ambientale, descrizioni degli oggetti, testi introduttivi e sequenze cinematiche;
- atmosfera gotica costruita con fondali illustrati, luci, nebbia, acqua animata, particelle e musica.

L'ispirazione è quella degli action RPG impegnativi e atmosferici: il combattimento deve essere leggibile ma pericoloso, il mondo deve suggerire una storia anche senza spiegarla continuamente e ogni luogo deve avere una propria identità.

## 2. Stato reale: demo implementata e visione futura

È importante separare due livelli del progetto.

### 2.1 Ciò che il pacchetto implementa

Nel codice della versione esaminata sono presenti:

- una demo 2D avviabile da `index.html`;
- una modalità 3D avviabile da `play3d.html`, basata su Three.js locale;
- menu iniziale e creazione del personaggio;
- controlli da tastiera, controller e touch;
- tutorial composto da cappella, tre aree del Bosco Spoglio, cortile e arena del Custode;
- Santuario del Legame come hub;
- zone ulteriori del mondo definite nei dati, con collegamenti, nemici, oggetti e punti di interesse;
- sistema di combattimento, nemici comuni e boss;
- sistema di anima/corruzione e scelta tra purificazione e assorbimento;
- statistiche, essenze, equipaggiamento e potenziamenti;
- inventario, testi di lore, mappa, salvataggi multipli e impostazioni;
- effetti ambientali e audio.

### 2.2 Ciò che la Bibbia Narrativa V3 progetta

Il file `docs/VHARGOTH_Bibbia_Narrativa_V3_Completa.md` è un documento di worldbuilding molto più ampio della demo. Descrive la storia del mondo, il Nucleo dell'Anima, la Frattura, i sette Frammenti Primordiali, numerose regioni, boss, NPC, armi, armature, magie, missioni, finali e possibili contenuti futuri.

Questi contenuti costituiscono la direzione narrativa e di produzione, ma non devono essere considerati automaticamente già implementati o accessibili nel gioco. La presenza di una regione o di un boss nei documenti non garantisce che la relativa area sia completa o giocabile.

## 3. Identità narrativa e ambientazione

### 3.1 Il tema dell'anima

Il fulcro tematico è la trasformazione dell'anima. Le emozioni e le fragilità umane non vengono trattate come semplici etichette morali: possono diventare forze distruttive quando dominano completamente una persona, ma possono anche essere comprese e integrate.

La corruzione è quindi sia un fenomeno del mondo sia una metafora delle scelte del protagonista. Le azioni del giocatore non determinano soltanto quanto è forte il personaggio: contribuiscono a stabilire che cosa diventerà.

### 3.2 Il mondo prima e dopo la Frattura

La Bibbia V3 racconta un mondo un tempo organizzato attorno a istituzioni, regni e luoghi sacri. Il Nucleo dell'Anima è un elemento fondamentale dell'ordine del mondo. Il suo potere, tuttavia, comporta un prezzo: il contatto con l'anima e con le sue parti più profonde può alterare chi lo utilizza.

La tragedia centrale è legata ad **Aldric Veyr, il Re Senza Alba**, e alla **Frattura**. Il disastro altera il regno e lascia dietro di sé frammenti di potere e manifestazioni mostruose. La storia non dovrebbe essere raccontata tutta in una volta: il giocatore deve ricostruirla attraverso luoghi, personaggi, iscrizioni e oggetti.

### 3.3 I sette Frammenti Primordiali

La Bibbia V3 individua sette grandi nuclei tematici:

1. **Il Lamento** — sofferenza.
2. **La Brama** — desiderio.
3. **L'Ira** — vendetta.
4. **Il Dogma** — fede assolutizzata.
5. **L'Avidità** — possesso.
6. **Il Terrore** — paura.
7. **Il Vuoto** — rinuncia.

Sono principi narrativi che possono tradursi in regioni, boss, nemici, oggetti e prove. Nella demo attuale, invece, la progressione dei boss e la corruzione sono rappresentate da un insieme più contenuto di incontri.

## 4. Il protagonista e il personaggio giocabile

La figura del protagonista è definita nella Bibbia come **il Rimanente**: una persona sopravvissuta alla Frattura, legata in qualche modo al destino dell'anima e del mondo.

Nel gioco attuale la schermata **Crea Partita** consente di:

- scegliere un aspetto predefinito, tra cui Il Vegliante ed Edran;
- selezionare un aspetto personalizzato;
- impostare il nome del personaggio;
- modificare i colori dell'abito e dei capelli.

### 4.1 Il Vegliante

Il Vegliante è il modello visivo principale del personaggio giocabile nella build esaminata. È caratterizzato da un abbigliamento scuro e da una silhouette riconoscibile. Il suo sprite dispone di numerose pose: inattività, camminata, corsa, attacco, schivata, danno subito e morte.

Il movimento è stato ampliato per supportare le otto direzioni. I frame sono selezionati in base all'angolo di mira e alla direzione di movimento; quando necessario, gli sprite vengono specchiati. La stessa logica di posa viene riutilizzata dalla versione 2D e dalla rappresentazione 3D a billboard.

### 4.2 Ren e Aurexar

Ren e Aurexar appartengono al materiale di lore e alla direzione creativa sviluppata per il mondo di Vhargoth. Ren è concepito come il primo studioso dell'anima e una figura di grande autorità, imponente ma non malvagia; Aurexar è il cavaliere del fulmine e protettore dell'Altare e dell'anima. La loro storia e il loro ruolo vanno mantenuti coerenti con il documento specifico dedicato ai due personaggi.

Nel pacchetto di gioco esaminato non risultano però implementati come personaggi giocabili o come sistemi narrativi autonomi: non vanno confusi con il personaggio selezionabile nella schermata Crea Partita.

## 5. Struttura del mondo e progressione

### 5.1 Il percorso iniziale effettivamente costruito

La sequenza introduttiva presente nei dati del mondo è:

1. **Atrio del Risveglio** (`tut_1`) — cappella in rovina in cui il giocatore apprende i comandi fondamentali.
2. **Ponte del Fiume Nero** (`foresta_1`) — primo tratto del Bosco Spoglio, con ponte, acqua e nemici iniziali.
3. **Crocevia delle Lanterne** (`foresta_2`) — area boschiva con lanterne, ruscello, nebbia e avversari differenti.
4. **Edicola del Sentiero** (`foresta_3`) — terza zona del bosco, con edicola, candela e ulteriori incontri.
5. **Corridoio delle Prove** (`tut_2`) — cortile con salice piangente e prove di combattimento.
6. **Soglia del Guardiano** (`tut_3`) — arena in cui si affronta il Custode della Soglia.
7. **Santuario del Legame** (`santuario`) — hub centrale della demo.

Le aree del tutorial sono collegate anche in direzione inversa, così da poter ripercorrere il sentiero. Le zone illustrate dispongono di punti di ripartenza/checkpoint gestiti dal gioco.

### 5.2 Il Santuario del Legame

Il Santuario è il centro della demo e il punto di riferimento per la progressione. È concepito come luogo di tregua, preparazione e ritorno. Il codice del mondo lo tratta come hub e contiene collegamenti verso altre regioni.

Nella visione di gioco più ampia, l'hub deve diventare il luogo in cui il giocatore interpreta ciò che ha raccolto, migliora il proprio personaggio e prepara le spedizioni successive.

### 5.3 Altre regioni definite nel codice

`js/data/world.js` contiene ulteriori aree del mondo, tra cui:

- Borgo di Oakhaven (`villaggio`);
- Foresta Cinerea (`foresta`);
- Cratere (`cratere`);
- Catacombe (`catacombe`);
- Palude (`palude`);
- Torre (`torre`);
- Giardino (`giardino`);
- Gola (`gola`);
- Monte (`monte`);
- area del Tesoro (`tesoro`);
- Bastione (`bastione`);
- Cattedrale (`cattedrale`).

Queste aree sono definite con coordinate, collegamenti, elementi ambientali, nemici e altri dati. Il loro stato di completamento e la loro effettiva accessibilità vanno verificati direttamente in gioco: la loro definizione nel file dati non equivale a una campagna completa.

## 6. Combattimento

Il combattimento è in tempo reale e si basa sulla gestione di distanza, direzione, tempismo e risorse.

### 6.1 Azioni principali

Il personaggio dispone di:

- attacco con la spada;
- abilità a distanza basata sull'energia dell'anima;
- abilità aggiuntiva/onda runica;
- schivata o scatto;
- uso della fiaschetta di cura, quando disponibile;
- interazione con oggetti e punti del mondo.

Il codice del personaggio gestisce animazioni, stamina, mana/energia, vita, invulnerabilità e ricezione del danno. I proiettili sono gestiti da una classe dedicata.

### 6.2 Leggibilità degli attacchi

Gli attacchi dei nemici e dei boss devono avere una preparazione riconoscibile, una fase attiva e un recupero. Questo permette al giocatore di capire quando schivare, quando contrattaccare e quando mantenere la distanza.

Il sistema dei boss comprende diverse famiglie di mosse, tra cui attacchi ad area, proiettili mirati, spirali, cariche, teletrasporti, piogge di colpi, anelli e attacchi a inseguimento. Ogni boss combina un sottoinsieme di queste mosse.

### 6.3 Nemici comuni

Il sistema `Minion` supporta diversi stili di comportamento. Tra quelli documentati nel progetto:

- nemici rapidi che scattano verso il giocatore;
- nemici che saltano o attaccano ad area;
- nemici che mantengono la distanza e sparano;
- avversari che si teletrasportano o usano attacchi circolari;
- lupi che si muovono in branco ma alternano gli assalti;
- uomini del bosco più lenti e corazzati, con colpi pesanti caricati;
- arcieri che prendono la mira prima di scoccare, talvolta con raffiche.

I nemici hanno percezione del giocatore, possono perdere il bersaglio e tornare verso la posizione iniziale. Essere colpiti può renderli immediatamente ostili.

## 7. Boss presenti nella struttura della demo

Le classi dei boss sono definite in `js/entities/bosses/Bosses.js`.

| Boss | Ruolo nella demo | Dati/identità nel codice |
|---|---|---|
| Custode della Soglia | Boss del tutorial | Cavaliere oscuro, 600 HP, seconda fase sotto il 40% della vita |
| Rabbia | Boss legato alla collera | 520 HP, attacchi aggressivi e cariche |
| Paura | Boss legato al terrore | 620 HP, teletrasporto e attacchi a distanza/area |
| Invidia | Boss legato al desiderio di ciò che manca | 720 HP, attacchi a inseguimento e controllo dello spazio |
| Avidità | Boss aggiuntivo presente nel registro delle classi | 680 HP, attacchi ad area e pressione costante |
| Vaelgrim, il Senza Volto | Finale oscuro | 1200 HP |
| Serathiel, la Regina Annegata | Finale luminoso | 1200 HP |
| Mordrath, il Padre delle Radici | Finale dell'equilibrio | 1000 HP |

I nomi e i valori riportati sono quelli dichiarati dalle classi del pacchetto analizzato. Il fatto che una classe esista non dimostra che il relativo incontro sia già raggiungibile in ogni percorso della demo.

### 7.1 Il Custode della Soglia

Il Custode è il boss conclusivo del percorso tutorial. È un cavaliere dall'armatura scura e rappresenta la prova che separa il risveglio dall'accesso al Santuario.

Il combattimento comprende fendenti orizzontali, colpi dall'alto, combo, affondi, attacchi circolari, cariche e salti con schiacciata. Le mosse sono costruite con fasi di preparazione, impatto e recupero.

Quando scende sotto il 40% della vita, il Custode interrompe lo scontro e avvia una transizione con effetti visivi e sonori. Nella seconda fase diventa più aggressivo, accelera e combina più frequentemente gli attacchi. La sequenza di risveglio iniziale è gestita dall'arena e introduce il boss prima che inizi il combattimento vero e proprio.

## 8. Anima, corruzione e finali

Il sistema dell'anima è una delle meccaniche distintive del progetto. Nel sistema della demo la corruzione è rappresentata da un valore che influenza la scelta del finale.

Dopo alcuni boss il giocatore può scegliere tra due approcci:

- **Purificare:** riduce la corruzione e orienta la crescita verso una maggiore resistenza/sopravvivenza.
- **Assorbire:** aumenta la corruzione e offre una ricompensa offensiva/risorse.

Il README del pacchetto descrive una regola a soglie per il boss finale:

- corruzione almeno al 75%: finale oscuro, contro il Re Oscuro;
- corruzione al massimo al 25%: finale luminoso, contro l'Angelo della Luce;
- valori intermedi: finale dell'equilibrio, contro l'Ombra dell'Equilibrio.

Nel codice delle classi i tre incontri finali sono rappresentati rispettivamente da Vaelgrim, Serathiel e Mordrath. La lore associata propone tre esiti diversi: diventare il nuovo padrone corrotto, restare una presenza luminosa oppure accettare la convivenza tra luce e buio.

La Bibbia V3 contiene anche una struttura narrativa più ampia dei finali. Le soglie e i nomi della demo vanno considerati una rappresentazione implementata/prototipale del tema, non necessariamente la versione definitiva di tutta la trama.

## 9. Progressione, statistiche ed equipaggiamento

Il sistema `Upgrades.js` definisce nove attributi principali, con valore base 10 e limite 99:

| Attributo | Funzione principale |
|---|---|
| Vigore | Aumenta la vita massima |
| Mente | Aumenta mana/energia e rigenerazione |
| Tempra | Aumenta la stamina massima |
| Vitalità | Aumenta il carico equipaggiabile |
| Forza | Migliora il rendimento delle armi pesanti |
| Destrezza | Migliora il rendimento delle armi agili |
| Intelligenza | Potenzia la Sfera d'Anima |
| Fede | Potenzia l'Onda runica |
| Fortuna | Aumenta le essenze ottenute |

La crescita utilizza rendimenti decrescenti e soglie morbide, così che investire sempre nella stessa statistica non produca un aumento lineare illimitato.

Le essenze sono la risorsa usata per la progressione. Il codice include costi per i potenziamenti delle statistiche e per il miglioramento delle armi. Gli oggetti e le armi sono descritti nei dati di `js/data/items.js`.

## 10. Oggetti, inventario e lore

Il progetto non usa gli oggetti soltanto come strumenti di gioco: le descrizioni contribuiscono a raccontare il mondo.

Il file `js/data/items.js` raccoglie i dati degli oggetti; `js/data/lore.js` contiene testi introduttivi, presentazioni dei boss, descrizioni e testi conclusivi. Il giocatore può consultare gli oggetti e i relativi frammenti narrativi dall'interfaccia di inventario/diario.

Nel mondo sono inoltre presenti elementi interagibili e raccoglibili, come forzieri, cadaveri, oggetti chiave, essenze e punti di interesse. La Bibbia V3 espande questa impostazione con armi uniche, reliquie, anelli, set di armature e discipline magiche.

## 11. Direzione artistica

### 11.1 Linguaggio visivo

La direzione artistica è dark fantasy gotica. Architetture in rovina, cappelle, ponti, boschi, statue, altari, cattedrali e strutture monumentali devono comunicare un mondo antico, sacro e ormai compromesso.

La palette alterna ombre fredde, viola e blu, luci calde di candele e lanterne, bagliori d'anima e colori specifici per le presenze ostili.

### 11.2 Fondali e livelli

Le aree illustrate sono immagini di sfondo su cui il gioco sovrappone il personaggio, nemici, oggetti, effetti e collisioni. I dati di `world.js` definiscono perimetri calpestabili, ostacoli, sagome di profondità, uscite, punti di ripartenza e posizioni dei nemici.

Il tasto F2 è indicato nella documentazione interna come strumento per visualizzare le collisioni nelle aree che lo supportano. Questo è utile durante la modifica delle mappe: permette di confrontare le zone percorribili con il disegno di sfondo.

### 11.3 Sprite del Vegliante

Gli sprite del protagonista sono organizzati in frame distinti. Le direzioni supportate includono frontale, posteriore, laterale e diagonali, con specchiatura dove necessario. Il codice cerca di mantenere costante la dimensione apparente del personaggio tra le diverse viste, evitando che cambi altezza quando ruota.

Sono presenti anche sprite per il Lupo di Vetro/Lupi del bosco, boss, nemici e oggetti. I nomi dei file sono utilizzati dal sistema di caricamento degli asset.

### 11.4 Effetti ambientali

Il progetto include:

- particelle ASCII legate a fonti ambientali;
- polvere, cenere, foglie e lucciole;
- luci tremolanti di torce e candele;
- chiome degli alberi che fioriscono dopo il risveglio del Cristallo;
- salice piangente animato nel cortile;
- acqua animata nel fiume;
- nebbia bassa in alcune zone;
- effetti di impatto, aura, particelle e vibrazione dello schermo durante i combattimenti.

Gli effetti sono configurati per area, in modo da evitare che ogni zona abbia la stessa atmosfera.

## 12. Musica e audio

Nel pacchetto sono presenti tracce audio in formato MP3, sia nella cartella principale sia in `assets/audio/`. I titoli includono:

- `The Frameless Gate`;
- `Stone Corridors of the Chapel`;
- `Wistful Solemnity`;
- `The Sanctuary Loop`;
- `The Oath That Outlived the`.

Il sistema audio è gestito da `js/core/AudioFX.js`. Le tracce accompagnano l'atmosfera delle aree e gli effetti sonori possono essere generati/gestiti dal sistema audio del gioco. Il volume generale è configurabile nelle impostazioni.

### 12.1 Precaricamento con priorità (v0.5.5)

Le musiche non vengono più create al momento del bisogno: `js/core/Preload.js` le scarica subito, appena inizia a caricarsi la pagina, insieme a sprite e fondali. Il browser le riceve come blob locali (`window.AUDIO_DATA`, già letto da `AudioFX.getTrack`), quindi il cambio di brano non attende la rete.

- Musiche scaricate subito (in ordine di necessità): `The Frameless Gate` (titolo, filmati, boss) → `Stone Corridors of the Chapel` (tutorial) → `The Oath That Outlived the` (Custode della Soglia) → `The Sanctuary Loop` (Santuario del Legame).
- `Wistful Solemnity` non è più usata da `AudioFX.MUSIC` (il Santuario usa `The Sanctuary Loop`): non viene scaricata. Il file resta in `assets/audio/` per eventuali usi futuri.

## 13. Controlli

I controlli possono essere consultati e regolati nel menu impostazioni. Il README incluso nello ZIP descrive la seguente mappatura di riferimento:

| Azione | Tastiera/mouse | Controller (mappatura documentata nel README) |
|---|---|---|
| Movimento | WASD | Stick sinistro |
| Attacco spada | Spazio / clic sinistro | X / □ |
| Sfera d'anima | K / clic destro | Y / △ |
| Schivata/scatto | Shift | B / ○ |
| Interazione | E | A / ✕ |
| Onda | — | LB / L1 |
| Fiaschetta | — | RB / R1 |
| Diario | I | LT / L2 |
| Mappa | — | RT / R2 |
| Impostazioni | — | Options / Menu |

**Nota:** la build contiene anche pulsanti touch per attacco, abilità, scatto, interazione, mappa e inventario. La mappatura effettiva può essere personalizzata e il codice delle impostazioni supporta la rimappatura dei pulsanti del controller. Poiché il README può non riflettere ogni modifica recente, per la mappatura definitiva fa fede il menu Controlli della build avviata.

### 13.1 Controller e menu

Il progetto include gestione del gamepad, selezione nei menu, regolazione della deadzone e della sensibilità, oltre alla rimappatura. Il comportamento va testato sia nella schermata iniziale sia nei menu interni e durante il gioco: il supporto del controller non si limita al movimento del personaggio.

### 13.2 Touch

Su smartphone e tablet compaiono controlli touch. Il gioco è pensato per essere utilizzato in orizzontale. Alcune azioni possono usare la mira automatica quando non è disponibile un puntamento preciso tramite mouse.

Aggiornamento v0.5.5: i comandi touch sono stati ridisegnati (vedi sezione 25). Stick e pulsanti dipendono dall'altezza visibile del telefono e dalle aree sicure (notch, barra dei gesti), non si sovrappongono e restano dentro lo schermo; i pulsanti hanno un'area di tocco più ampia di quella disegnata. In alto a destra stanno, in fila, la guida ai comandi, ⚙ Impostazioni, mappa e diario.

### 13.3 Iconcine dei dispositivi di input (v0.5.5)

Quattro iconcine (tastiera, mouse, controller, touch) indicano il dispositivo in uso (si illumina quello attivo) e, se cliccate/toccate, aprono una guida con la posizione dei comandi: schema della tastiera con i tasti usati evidenziati, mouse con i due tasti, controller con i pulsanti e la loro funzione, schermo touch. Dal pannello touch il pulsante «Mostra i comandi sullo schermo» fa comparire per alcuni secondi un'etichetta su ogni pulsante vero. Il controller compare solo se ne è collegato uno. Mentre il pannello è aperto il gioco è in pausa; si chiude con Esc, con il pulsante ✕ o toccando fuori. Codice: `js/core/DeviceHelp.js` (stile in `css/style.css`).

## 14. Interfaccia e impostazioni

La build include HUD di combattimento e menu per la gestione del gioco. Le impostazioni comprendono almeno:

- volume generale;
- modalità finestra/schermo intero;
- dimensione dell'area di gioco/risoluzione CSS;
- scala dell'interfaccia;
- limite FPS;
- deadzone del controller;
- sensibilità del movimento e della mira;
- rimappatura dei pulsanti.

La risoluzione configurata riguarda l'area CSS del gioco: il canvas logico 2D rimane 960 × 540. Il browser gestisce la sincronizzazione verticale. La modalità senza bordi non è disponibile in una normale pagina web, salvo supporto di un wrapper desktop esterno.

Le impostazioni sono memorizzate localmente. Alcune modifiche video richiedono conferma e vengono annullate automaticamente se non confermate entro il tempo previsto.

## 15. Salvataggi e checkpoint

`js/systems/Save.js` gestisce salvataggi multipli tramite `localStorage`. Ogni personaggio può occupare uno slot distinto. I dati registrati comprendono, tra le altre cose:

- configurazione del personaggio;
- essenze e statistiche;
- oggetti ed equipaggiamento;
- arma e livelli di potenziamento;
- valore di corruzione;
- stato della campagna;
- fiaschette;
- zona e checkpoint;
- aree visitate e falò attivati;
- boss sconfitti e scorciatoie;
- reliquie e testi di lore trovati;
- stato del Cristallo;
- progressi della prova del Custode.

I salvataggi sono locali al browser/dispositivo: non sono automaticamente sincronizzati tra dispositivi o browser diversi. Cancellare i dati del sito può comportare la perdita dei salvataggi locali.

## 16. Versione 2D e versione 3D

### 16.1 Versione 2D

`index.html` avvia la versione 2D. Il gioco utilizza un canvas logico 960 × 540 e un renderer dedicato. Il mondo è rappresentato tramite fondali, sprite, effetti e livelli di profondità.

### 16.2 Versione 3D

`play3d.html` avvia una variante 3D basata su Three.js, inclusa localmente in `lib/three.min.js`. La documentazione del progetto specifica che la variante 3D riutilizza la logica di gioco, le scene, i boss, la progressione dell'anima, i potenziamenti, la lore e l'HUD della versione 2D; cambia soprattutto la rappresentazione del mondo.

I modelli del personaggio e dei boss sono generati proceduralmente tramite primitive in `Models3D.js`. La camera segue il giocatore da una prospettiva dall'alto e da dietro. Il puntamento tramite mouse viene proiettato sul pavimento; su touch può essere automatizzato.

**Limite noto documentato:** alcuni effetti ambientali avanzati della versione 2D — come chiome, acqua e nebbia — non sono ancora riprodotti nella variante 3D. La modalità 3D va quindi considerata una versione parallela/sperimentale, non una conversione grafica completamente equivalente.

## 17. Installazione come applicazione web (PWA)

Il progetto include:

- `manifest.webmanifest`;
- `sw.js` (service worker);
- icone in `assets/icons/`.

Questi file permettono di installare il gioco come PWA su browser compatibili. Perché il service worker funzioni, il gioco deve essere servito tramite HTTPS o un ambiente locale supportato: aprire direttamente il file HTML con `file://` non attiva tutte le funzioni PWA.

Dopo il primo caricamento, il service worker può conservare in cache le risorse necessarie e consentire l'avvio offline. Quando si pubblica una nuova versione, è necessario aggiornare il nome/identificatore della cache in `sw.js`, altrimenti alcuni dispositivi potrebbero continuare a utilizzare file precedenti.

Aggiornamento v0.5.5: il service worker pre-carica soltanto il «guscio» (HTML, CSS, JS, icone). Sprite, fondali e musiche non si scaricano più nell'installazione, per non competere con `Preload.js`; vengono messi in cache al primo utilizzo e poi serviti dalla cache senza riscaricarli a ogni apertura (prima la strategia rifaceva la richiesta di rete ogni volta). Il nome della cache è `vhargoth-v0.5.5`: va cambiato a ogni versione.

## 18. Architettura tecnica e struttura delle cartelle

Il progetto è realizzato con JavaScript classico e script caricati in sequenza dalle pagine HTML. Non usa un processo di build obbligatorio per la demo così come è confezionata.

```text
vhargoth/
├── index.html                 # Avvio versione 2D
├── play3d.html                # Avvio versione 3D
├── manifest.webmanifest       # Metadati PWA
├── sw.js                      # Cache/offline PWA
├── README.md                  # Istruzioni sintetiche
├── docs/
│   └── VHARGOTH_Bibbia_Narrativa_V3_Completa.md
├── css/
│   ├── style.css
│   └── title.css
├── lib/
│   └── three.min.js           # Libreria 3D locale
├── js/
│   ├── main.js                # Avvio e collegamento dei sistemi
│   ├── core/                  # Loop, input, rendering, audio, effetti, impostazioni
│   ├── data/                  # Dati del mondo, lore e oggetti
│   ├── entities/              # Giocatore, nemici, proiettili e boss
│   ├── render3d/              # Camera, modelli e renderer 3D
│   ├── scenes/                # Mondo, arene, menu e sequenze cinematiche
│   └── systems/               # Anima, potenziamenti e salvataggi
├── assets/
│   ├── audio/                 # Musiche
│   ├── backgrounds/           # Fondali delle aree
│   ├── icons/                 # Icone PWA
│   ├── sprites/               # Sprite di personaggi, nemici e oggetti
│   └── video/                 # Spazio per filmati
└── *.mp3 / immagini           # Alcuni asset audio e immagini di progetto
```

### 18.1 Moduli principali

| Percorso | Responsabilità |
|---|---|
| `js/core/Game.js` | Ciclo principale e coordinamento del gioco |
| `js/core/Input.js` | Tastiera, mouse e controller |
| `js/core/Touch.js` | Controlli touch |
| `js/core/Renderer2D.js` | Disegno della scena 2D |
| `js/core/Manifest.js` | Elenco centrale di sprite, fondali e musiche, con quali sono «critici» (fino al Santuario) |
| `js/core/Preload.js` | Precaricamento con priorità e barra di avanzamento |
| `js/core/Assets.js` | Accesso agli asset grafici già caricati (`Assets.img`) |
| `js/core/DeviceHelp.js` | Iconcine dei dispositivi di input e guida ai comandi |
| `js/core/AudioFX.js` | Musica ed effetti audio |
| `js/core/Settings.js` | Menu e persistenza delle impostazioni |
| `js/core/EnvFX.js` | Effetti ambientali non ASCII, come acqua e nebbia |
| `js/core/AsciiFX.js` | Particelle e atmosfera ASCII |
| `js/data/world.js` | Zone, coordinate, collisioni, uscite e nemici |
| `js/data/lore.js` | Testi narrativi, boss e finali |
| `js/data/items.js` | Oggetti e relative definizioni |
| `js/entities/Player.js` | Movimento, pose, statistiche e azioni del giocatore |
| `js/entities/Foes.js` | Nemici comuni e comportamenti |
| `js/entities/bosses/Boss.js` | Logica condivisa dei boss e delle mosse |
| `js/entities/bosses/Bosses.js` | Classi dei singoli boss |
| `js/scenes/WorldScene.js` | Esplorazione, zone, interazioni e combattimenti nel mondo |
| `js/scenes/ArenaScene.js` | Gestione delle arene |
| `js/scenes/CutsceneScene.js` | Sequenze narrative/cinematiche |
| `js/scenes/MenuScenes.js` | Schermate di scelta, sconfitta e conclusione |
| `js/systems/Soul.js` | Stato della corruzione dell'anima |
| `js/systems/Upgrades.js` | Statistiche e costi dei potenziamenti |
| `js/systems/Save.js` | Salvataggi locali multipli |
| `js/render3d/` | Rappresentazione 3D, modelli e camera |

## 19. Come avviare il progetto

### 19.1 Avvio rapido

- Per la versione 2D, aprire `index.html` in un browser moderno.
- Per la versione 3D, aprire `play3d.html`.
- Per la distribuzione online e le funzioni PWA, caricare la cartella su un hosting HTTPS.

La modalità offline/PWA va verificata tramite un hosting o server locale compatibile, non tramite apertura diretta `file://`.

### 19.2 Pubblicazione web

Per pubblicare il gioco è sufficiente caricare la cartella del progetto mantenendo la struttura dei percorsi. I riferimenti a immagini, audio, script e librerie sono relativi: rinominare o spostare file senza aggiornare i riferimenti può interrompere il caricamento.

Dopo ogni aggiornamento:

1. verificare entrambe le pagine HTML;
2. controllare console ed errori di caricamento;
3. provare tastiera, controller e touch;
4. verificare collisioni, uscite e checkpoint;
5. testare salvataggio e caricamento;
6. aggiornare la cache del service worker;
7. provare il gioco su un browser pulito o dopo aver svuotato la cache.

## 20. Come estendere il progetto

### 20.1 Aggiungere una zona

La struttura delle zone è centralizzata in `js/data/world.js`. Per una nuova area occorre definire almeno:

- identificativo univoco;
- nome e descrizione;
- dimensioni e posizione sulla mappa;
- fondale o configurazione grafica;
- perimetro calpestabile e ostacoli;
- uscite e destinazioni;
- checkpoint;
- nemici, oggetti e interazioni;
- luci ed effetti ambientali;
- eventuale musica/area musicale.

È importante controllare che le coordinate delle collisioni corrispondano al fondale. Il debug delle collisioni è particolarmente utile per evitare che il personaggio attraversi muri o rimanga bloccato.

### 20.2 Aggiungere un nemico

I comportamenti dei nemici comuni sono gestiti da `Foes.js`. I dati di posizionamento e configurazione vengono poi assegnati nella definizione della zona in `world.js`. Un nuovo nemico dovrebbe avere un ruolo leggibile: inseguitore, attaccante pesante, tiratore, creatura evasiva o controllore dello spazio.

### 20.3 Aggiungere un boss

La classe base `Boss` mette a disposizione le logiche comuni e le famiglie di attacchi. Le classi specifiche sono registrate in `Bosses.js`; occorre aggiungere la relativa chiave e collegare testi e progressione nei dati narrativi/campagna.

Un boss ben costruito dovrebbe avere:

- identità visiva e narrativa;
- statistiche coerenti con la fase della campagna;
- un set limitato ma riconoscibile di mosse;
- segnali visivi e sonori prima degli attacchi;
- hitbox coerenti con l'animazione;
- finestre di recupero;
- eventuali fasi o trasformazioni;
- ricompensa e conseguenza narrativa.

### 20.4 Sostituire gli sprite

Gli sprite sono caricati tramite nomi/percorso convenzionali in `assets/sprites/`. Quando si sostituisce un frame, bisogna mantenere proporzioni, punto d'appoggio e allineamento con gli altri frame della stessa animazione. In particolare, i piedi devono rimanere allineati alla base del frame, altrimenti il personaggio sembrerà scivolare o saltare durante il movimento.

### 20.5 Modificare la versione 3D

I modelli procedurali sono gestiti da `Models3D.js`, mentre `View3D.js` sincronizza lo stato del gioco con le mesh e la camera. La variante 3D riutilizza il più possibile la logica condivisa: le modifiche al gameplay dovrebbero quindi essere fatte nei sistemi comuni, evitando di duplicare regole differenti per 2D e 3D.

## 21. Aspetti da verificare e priorità di qualità

La documentazione presente nel pacchetto e il codice mostrano un progetto già articolato, ma in evoluzione. Prima di considerare una build pronta per una distribuzione più ampia, è consigliabile verificare sistematicamente:

1. **Coerenza dei controlli:** la mappatura riportata nel README va confrontata con quella effettiva del menu impostazioni.
2. **Controller nei menu:** verificare navigazione, conferma, annullamento, slider, selettori e rimappatura in tutte le schermate.
3. **Bilanciamento:** danni, stamina, mana, costi, ricompense e difficoltà dei boss devono essere provati con personaggi di livello diverso.
4. **Telegraphing dei boss:** ogni attacco deve essere leggibile e avere una hitbox corretta.
5. **Collisioni:** controllare ogni uscita, forziere, nemico e punto d'interazione in tutte le zone effettivamente giocabili.
6. **Salvataggi:** provare più slot, caricamento, morte, cambio zona e aggiornamenti del formato dati.
7. **PWA e cache:** verificare aggiornamenti e funzionamento offline su dispositivi reali.
8. **Versione 3D:** controllare che input, camera, collisioni, sprite e feedback siano coerenti con la 2D.
9. **Accessibilità e leggibilità:** dimensione dei testi, contrasto, feedback dei danni e chiarezza dell'HUD.
10. **Coerenza narrativa:** distinguere sempre il canone della Bibbia V3 dai contenuti già presenti nella demo.

## 22. Questioni di continuità da tenere sotto controllo

- Il nome del progetto compare in alcuni file e testi come **Vhargoth** e in altri riferimenti come **Vargoth**. La forma del titolo mostrata nel gioco è `VHARGOTH`; conviene uniformare il nome nei documenti e nei metadati.
- Il README incluso nello ZIP riporta una versione storica (`v0.2.1`), mentre `Version.js` dichiara `0.5.3`. Per identificare la build fa fede il valore nel codice, aggiornando il README quando possibile.
- Il documento narrativo V3 descrive una campagna molto più ampia della demo. Prima di aggiungere contenuti bisogna decidere se la demo segue fedelmente la Bibbia o se alcune parti sono state adattate per il prototipo.
- I nomi dei boss finali nella demo (Vaelgrim, Serathiel e Mordrath) devono essere coordinati con la nomenclatura e le identità narrative definitive della Bibbia.
- Le regioni definite nei dati non devono essere presentate come contenuti finiti senza un test di accessibilità e completamento.
- La variante 3D non riproduce ancora ogni effetto ambientale presente nella 2D.

## 23. Visione di sviluppo consigliata

Per portare il progetto da demo a gioco completo, conviene procedere per blocchi verificabili:

1. **Consolidare la vertical slice:** rendere eccellenti il tutorial, il Custode, il Santuario e il primo tratto esplorabile.
2. **Stabilizzare i sistemi fondamentali:** movimento, combattimento, controller, HUD, inventario, salvataggi e impostazioni.
3. **Definire il formato dei contenuti:** zone, nemici, boss, oggetti e dialoghi dovrebbero essere aggiungibili senza riscrivere il motore.
4. **Completare una regione alla volta:** area, nemici, scorciatoie, boss, ricompense e lore devono formare un'esperienza coerente.
5. **Integrare la narrativa:** ogni regione dovrebbe rivelare una parte della Frattura e dei Frammenti Primordiali.
6. **Rifinire la presentazione:** sequenze cinematiche, animazioni, musica, effetti e transizioni.
7. **Eseguire test di regressione:** ogni nuova funzione deve essere provata in 2D, 3D, controller e touch, dove applicabile.

---

## 24. Riferimenti interni consultati

Questa documentazione è stata redatta esaminando il contenuto del pacchetto `Vargoth_Modificato.zip`, in particolare:

- `README.md`;
- `docs/VHARGOTH_Bibbia_Narrativa_V3_Completa.md`;
- `js/core/Version.js`;
- `js/core/Game.js`, `Input.js`, `Settings.js`, `AudioFX.js`, `EnvFX.js`, `AsciiFX.js`;
- `js/data/world.js`, `lore.js`, `items.js`;
- `js/entities/Player.js`, `Foes.js`, `bosses/Boss.js`, `bosses/Bosses.js`;
- `js/scenes/WorldScene.js`, `ArenaScene.js`, `CutsceneScene.js`, `MenuScenes.js`;
- `js/systems/Soul.js`, `Upgrades.js`, `Save.js`;
- `js/render3d/Models3D.js`, `View3D.js`, `Game3D.js`, `Sprites3D.js`;
- `index.html`, `play3d.html`, `manifest.webmanifest` e `sw.js`.

## 25. Registro delle modifiche

Le voci sono in ordine cronologico; ogni passo è stato aggiunto qui appena completato.

### v0.5.5 — Correzioni tecniche: precaricamento, mobile, icone dei comandi

**Passo 1 — Precaricamento con priorità.**
- Nuovi `js/core/Manifest.js` e `js/core/Preload.js`, caricati come primi script di `index.html` e `play3d.html`: il download parte appena la pagina comincia a caricarsi, in parallelo.
- Scaricato subito: sprite del Vegliante (tutte le pose e direzioni), Edran, Lupo di Vetro, oggetti e Monumento del Vincolo; i fondali `tut_1`, `foresta_1`, `foresta_2`, `foresta_3`, `tut_2`, `tut_3`, `santuario`; le musiche `gate`, `chapel`, `oath`, `sanctuary`. Le immagini sono anche decodificate in anticipo per evitare scatti al primo disegno. La pagina 3D scarica in più le versioni `_hd`, che la 2D non usa.
- Dopo il Santuario (boss, finali) gli sprite arrivano a bassa priorità a caricamento concluso. I fondali delle zone senza disegno si provano solo quando il giocatore entra nella zona (`Preload.tryBg`): prima ogni avvio generava decine di richieste 404.
- Barra di avanzamento sotto il titolo. Se si preme «Inizia» o «Continua» prima che tutto sia pronto compare una schermata di attesa con percentuale; dopo 8 secondi appare «Avvia comunque».
- `Assets.js` usa lo stesso archivio di `Preload.js`; `sw.js` non pre-carica più sprite, fondali e musiche (vedi sezione 17).
- Verifica (Chromium headless, server locale): tutti gli asset critici pronti in circa 2 secondi, nessun errore HTTP né in console, sia in 2D sia in 3D.

**Passo 2 — Versione responsive per telefono.**
- Comandi touch ridisegnati in `css/style.css`: griglia a destra (Spada e Schivata grandi, Sfera e Interagisci al centro, Onda e Cura a sinistra), stick a sinistra, diario/mappa/impostazioni/guida in alto a destra. Misure in `dvh` e aree sicure; area di tocco allargata.
- Altezza dinamica (`dvh`) per la barra del browser mobile; schermata «Ruota il telefono» solo per telefoni in verticale (i tablet in verticale giocano normalmente).
- Menu iniziale, creazione personaggio, caricamento e impostazioni adattati agli schermi bassi (scorrimento, righe che vanno a capo, pulsanti alti almeno 40–44 px).
- Verifica con telefono emulato (844×390, 667×375, 568×320, 915×412, 740×360): nessuna sovrapposizione tra comandi e nessun elemento fuori schermo.

**Passo 3 — Iconcine dei dispositivi di input.**
- Nuovo `js/core/DeviceHelp.js` (vedi 13.3): icone tastiera, mouse, controller e touch; quella in uso si illumina; cliccandole si apre la guida ai comandi, con le etichette sui pulsanti veri su touch.

**Da verificare su dispositivi reali.** I test sono stati fatti con un browser emulato, non su telefoni fisici: conviene provare almeno un iPhone e un Android, soprattutto notch/barra dei gesti, schermo intero e comportamento dell'audio al primo tocco.

**Nota finale:** questo file è una guida descrittiva e tecnica alla build analizzata. Non modifica il codice del gioco e non sostituisce la Bibbia Narrativa V3: i due documenti hanno scopi diversi e dovrebbero essere mantenuti entrambi.
