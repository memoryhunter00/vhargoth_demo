# Vhargoth — Demo 2D (HTML + JS a oggetti) · v0.2.1

Apri `index.html` (2D) o `play3d.html` (3D) nel browser (nessun server, nessuna libreria). Per l'hosting basta caricare la cartella.

## Come si gioca
WASD muovi · Spazio / click sinistro = spada (para anche i proiettili) · Click destro / K = sfera d'anima (20 energia)
Shift = scatto · E = interagisci (altare potenziamenti, portale boss) · I = inventario/lore oggetti
- Controller: stick sinistro muove, stick destro mira; X/□ attacca, B/○ schiva, A/✕ interagisce, Y/△ lancia la sfera, LB/L1 usa l'onda, RB/R1 la fiaschetta, LT/L2 apre il diario e RT/R2 la mappa. Options/Menu apre le impostazioni.
- Nei menu usa croce direzionale o stick sinistro per spostare la selezione, X/A per confermare e Cerchio/B per tornare indietro. Le impostazioni del controller permettono di regolare deadzone e sensibilità e rimappare i pulsanti.
- HUD di combattimento: vita, mana (energia) e stamina.

## Video e Schermo
La sezione **Video e Schermo** delle impostazioni usa la Fullscreen API quando il browser la supporta; **Finestra senza bordi** resta disabilitata nella distribuzione web, perché il browser non può rimuovere i bordi della propria finestra. Un wrapper desktop può fornire prima del caricamento `window.VhargothDisplayAdapter` con `supports(mode)`, `getMode()` e `setMode(mode)` e notificare cambi esterni con l'evento `vhargothdisplaychange`. La voce risoluzione regola la dimensione CSS massima dell'area 16:9: il canvas logico resta 960 × 540 e la risoluzione fisica del monitor non viene modificata. Le modifiche a fullscreen e area di gioco richiedono conferma e vengono annullate automaticamente dopo 12 secondi. Scala UI e limite FPS sono salvati localmente; il limite FPS riduce i disegni, non gli aggiornamenti temporali della simulazione. La sincronizzazione verticale è gestita dal browser/compositore e non è esposta dal renderer.

## Versione 3D (`play3d.html`)
Stessa logica, scene, boss, anima, potenziamenti, lore e HUD della 2D: cambia solo il disegno del mondo (Three.js r155, in `lib/`, funziona anche offline). Si passa da una versione all'altra col link nella schermata iniziale.
- Camera dall'alto-dietro che segue il giocatore; il mouse mira sul pavimento (raycast), su touch la mira è automatica sul boss.
- Personaggio e boss sono modelli procedurali a primitive (`js/render3d/Models3D.js`). Per usare i tuoi: `Models3D.custom.player = cfg => gruppo` e `Models3D.custom.rabbia = boss => gruppo` (piedi a y=0, fronte verso +Z, 1 unità = 30 px).
- File 3D: `View3D.js` (scena, camera, sincronizza lo stato di gioco con le mesh), `Game3D.js` (loop), `Models3D.js` (modelli). HUD, menu e filmati restano sul canvas 2D sovrapposto.
- Mappatura: (x, y) del gioco → (X, Z) del mondo, 30 px = 1 unità.

## Smartphone e PWA
- **Comandi touch** (compaiono da soli su telefono/tablet): stick a sinistra per muoverti; a destra ⚔ spada, ✦ sfera d'anima, ⇢ scatto, E interagisci, I inventario. La mira è automatica sul boss (nell'hub colpisci nella direzione in cui ti muovi). Nei menu e nelle scelte si tocca lo schermo (altare: tocca la riga per comprare; scelta boss: sinistra = purifica, destra = assorbi).
- **PWA**: `manifest.webmanifest` + `sw.js` + icone in `assets/icons/`. Va servita via **HTTPS** (l'hosting va bene; da `file://` il service worker non parte). Su Android compare il pulsante "Installa app" (o menu del browser → Installa), su iPhone Condividi → Aggiungi a Home. Dopo il primo caricamento funziona offline.
- Quando modifichi i file cambia `CACHE` in `sw.js` (es. `vhargoth-v2`) altrimenti i telefoni tengono la vecchia versione. Gioca in orizzontale.

## Meccaniche della demo
- Creazione personaggio (nome, colori) → l'**Anima** è l'oggetto di default, parte all'80% oscura.
- Hub: altare (spendi essenze in Forza, Vitalità, Velocità, Potere dell'anima) e portale verso il prossimo boss.
- 3 boss emozione: Rabbia, Paura, Invidia. Dopo ognuno scegli **Purifica** (-20% oscurità: più vita/rigenerazione) o **Assorbi** (+10%, +30 essenze: più danno).
- Boss finale in base alla corruzione: **≥75% oscura** → Re Oscuro · **≤25%** (≥75% pura) → Angelo della Luce · altrimenti → Ombra dell'Equilibrio. Ogni finale ha il suo epilogo.

## Struttura
```
js/core/       Game (loop), Input, Touch (stick/pulsanti), Assets (sprite), Renderer2D, Utils
js/entities/   Entity → Player, Projectile, bosses/Boss (+ Bosses.js: Rabbia, Paura, Invidia, 3 finali)
js/systems/    Soul (corruzione), Upgrades (potenziamenti GDR)
js/scenes/     ArenaScene → HubScene, FightScene · CutsceneScene · MenuScenes (scelta, game over, fine)
js/data/lore.js  tutti i testi (intro, boss, oggetti con lore, finali)
```
Script classici (niente moduli ES) così funziona anche aprendo il file da disco.

## Aggiungere un boss
In `Bosses.js`: `class Gelosia extends Boss { constructor(){ super({key:'gelosia',name:'Gelosia',color:'#e91e63',hp:800,variant:'mask'}) } get moves(){ return ['homing','ring','charge'] } }`
poi registralo in `BOSS_CLASSES`, aggiungi la voce in `LORE` e la chiave in `CAMPAIGN` (lore.js).
Mosse pronte in `Boss.js`: ring, aimed, spiral, charge, teleport, homing, rain (sono generatori: `yield n` = attesa in secondi).

## Sprite e filmati
- Sprite: metti PNG in `assets/sprites/` con questi nomi e sostituiscono i segnaposto: `player, rabbia, paura, invidia, re_oscurita, angelo_luce, ombra_equilibrio` (quadrati: player 16×16, boss 32×32 o multipli).
- Filmati: in `lore.js` aggiungi `video: 'assets/video/intro.mp4'` a una slide; se manca il file resta il testo. La lore è anche negli **oggetti** (inventario, tasto I).

## Verso il 3D
- Logica e rendering sono separati: le entità usano solo `Renderer2D`. Per il 3D (Three.js) si scrive un `Renderer3D` con la stessa interfaccia (`sprite, circle, arc, bar, text…`) e si mappa (x, y) del gioco sul piano (x, z).
- Boss, mosse, Soul, Upgrades, lore e scene non cambiano; si sostituiscono solo `Renderer2D`, `Assets` (modelli al posto degli sprite) e `Input` (camera/mouse).

## Movimento direzionale del Vegliante (aggiornamento sprite v4)
Tre nuove tavole di riferimento (camminata laterale, frontale/schiena, diagonali) sono state ritagliate in **23 nuovi frame** (`assets/sprites/vegliante_*`), usati identici nel 2D (`index.html`) e nel 3D (`play3d.html`). Prima l'eroe camminava animato solo di profilo; ora cammina animato in tutte e 8 le direzioni.

| Direzione di vista | Frame | Note |
| --- | --- | --- |
| Laterale | `sr0`–`sr5` (6 frame) | guardano a destra; a sinistra si specchia. `sr0` è anche l'idle laterale |
| Frontale (verso lo spettatore) | `wf0`–`wf2` | ciclo a 4 passi `0,1,0,2`; `wf0` = idle |
| Di schiena | `wb0`–`wb2` | ciclo a 4 passi `0,1,0,2`; `wb0` = idle |
| Diagonale anteriore | `fd0`–`fd3` + `fdidle` | guarda in basso a destra; a sinistra si specchia |
| Diagonale posteriore | `bd0`–`bd4` + `bdidle` | guarda in alto a destra; a sinistra si specchia |

**Come funziona** (`Player.vegPose()` in `js/entities/Player.js`, unica fonte per 2D e 3D):
- La direzione si sceglie dall'angolo di mira (`face`) in 5 settori simmetrici (con lo specchio sono 8 direzioni): fronte `sin > 0.92`, diagonale anteriore `0.38–0.92`, laterale `|sin| ≤ 0.38`, diagonale posteriore `-0.92…-0.38`, schiena `< -0.92`.
- Ferma: idle della direzione corrente. In movimento: ciclo di camminata (10 frame/s, `walkT`). Se ti muovi in direzione opposta alla mira (indietreggi) il ciclo va al contrario.
- Restano com'erano le pose speciali (attacco, schivata, colpo subito, morte) e la **corsa in combattimento** (`run0`–`run4`, solo di profilo; nelle altre viste in combattimento si usa la camminata).
- `Player.VEG_K` (0.235) è la scala dei nuovi frame: l'eroe "in piedi" è alto 300 px nell'immagine e 70,5 px a schermo, come gli sprite statici storici, quindi non ci sono salti di dimensione cambiando direzione. Nel 3D la stessa altezza è `px * VEG_K / 30` unità (`View3D.js`).
- Se un frame non è ancora caricato si usa l'idle storico `vegliante_idle`, quindi non compaiono buchi all'avvio.
- Le vecchie viste `vegliante_front / q34 / back` (+ `_hd`) restano nel progetto: servono ancora all'anteprima di "Crea Partita".

**Come sono stati ricavati i frame**: `estrai_sprite_movimento.py` (nella radice dello zip, accanto alle tre tavole `Gemini_Generated_Image_*.jpeg`) rimuove lo sfondo grigio, le linee guida, le scritte e l'ombra a terra, porta ogni gruppo alla stessa statura, appoggia i piedi al bordo basso e centra il corpo (ancora = cappuccio/pelliccia) così i frame non "scivolano". Per rigenerarli: `python3 estrai_sprite_movimento.py` (servono `numpy`, `Pillow`, `scipy`).

**Per sostituire un frame**: sovrascrivi il PNG con lo stesso nome mantenendo piedi sul bordo basso e corpo centrato. Ricordati di cambiare `CACHE` in `sw.js` (ora `terra-fantasy-v11`).

**Da fare / idee**: le tavole contengono anche due frame di transizione frontale→3/4 non usati; non esiste una vera camminata verso sinistra (nella tavola laterale entrambe le righe guardano a destra, quindi la sinistra è lo specchio); non c'è ancora una camminata con la spada sguainata.

## Sprite reali (Vegliante, Lupo di Vetro, oggetti)
Ritagliati dalle tre tavole di riferimento (sfondo rimosso) in `assets/sprites/` e usati sia nel 2D che nel 3D.
- **Il Vegliante** (`vegliante_*`): aspetto predefinito dell'eroe (menu "Crea Partita" → Aspetto; "Personalizzato" riporta i colori scelti). Pose: idle, camminata (4 frame di profilo, ora sostituiti dai cicli direzionali v4 qui sopra), corsa (5, in combattimento), attacco, schivata, colpo subito, morte + viste fronte / 3/4 / schiena. Nel 3D è un billboard che sceglie la vista (versioni `_hd`) in base all'angolo rispetto alla camera.
- **Lupo di Vetro** (`lupo_*`): nemico nelle zone Giardino delle Spine e Gola di Cristallo (`sprite: 'lupo'` in `js/data/world.js`). Frame di idle, pedinamento, balzo (quando scatta) e le 5 viste del turnaround.
- **Oggetti** (`item_*`, dati in `js/data/items.js`): Lamento di Aldric (spada: arma di partenza, si vede nel fendente 2D e 3D), Lanterna del Viaggiatore (forziere dell'Abisso della Palude), Anello del Primo Sigillo (Catacombe dei Re), Campanella Muta (Cattedrale dell'Eclissi). Gli oggetti fluttuano sopra i forzieri, compaiono in un pannello all'apertura e nell'inventario (tasto I). Per ora sono oggetti di lore, senza bonus di gameplay.
- Per sostituire uno sprite basta sovrascrivere il PNG con lo stesso nome. Gli sprite sono PNG con trasparenza e i personaggi guardano a destra.

## Personaggi dalle tavole di riferimento
- L'eroe può essere selezionato come `Il Vegliante` o `Edran` nella schermata Crea Partita.
- `edran_*`: pose frontale, 3/4 e schiena di Edran.
- `re_oscurita_*`: Vaelgrim, il Senza Volto, finale oscuro.
- `angelo_luce_*`: Serathiel, la Regina Annegata, finale luminoso.
- `ombra_equilibrio_*`: Mordrath, il Padre delle Radici, finale dell'equilibrio.
- Rigenera le pose con `python estrai_personaggi.py` dalla radice del progetto.

## Hub (Santuario del Legame) con sfondo illustrato
- `assets/backgrounds/santuario.jpg` (1024×1024) è disegnato su tutto il mondo (1600×1600, scala 1.5625), non più a schermo: scorre con la camera. Nel 3D è il pavimento.
- In `js/data/world.js` la zona ha `art: true`: niente pavimento ASCII, niente prop casuali, muri `hidden` (solo collisione) e `blocks` (ostacoli circolari invisibili). Le coordinate sono **in pixel dell'immagine** (helper `hW`, `hB`, `hP`), così si ritoccano guardando il file.
- **F2** in gioco mostra le collisioni: rosso = muri, azzurro = ostacoli, verde = uscite.
- `lights` = torce dell'illustrazione (luci tremolanti 2D e PointLight 3D).
- Per dare lo stesso trattamento a un'altra zona: mettere `art: true`, un'immagine `assets/backgrounds/<id>.jpg` e `w/h` con lo stesso rapporto dell'immagine.

### Collisioni di precisione dell'hub (v7)
`js/core/Collide.js` + `Z.col` in `world.js` (coordinate in pixel immagine): `outer` = perimetro percorribile, `ell` = ellissi alla **base** degli oggetti (alberi, statue, pozzi, torce, colonne), `caps` = recinti e muretti spessi, `occ` = sagome per la **profondità** (dietro statue, colonne, torce e tronchi il personaggio viene coperto). F2 mostra tutto.

## Documentazione narrativa
`docs/VHARGOTH_Bibbia_Narrativa_V3_Completa.md` — Bibbia narrativa completa del mondo (solo riferimento: non viene caricata dal gioco né messa in cache dal service worker).

## Risveglio del cristallo e particelle ASCII dell'hub (v11)
- **Prima interazione col cristallo** (`WorldScene.startAwakening / tickAwaken / drawAwakenOverlay`): il cristallo parte spento; poi cariche ASCII convergono, lampo, onde d'urto di caratteri, anello di luce che fa divampare le torce, titolo "IL CRISTALLO SI RISVEGLIA" con effetto macchina da scrivere. Il flag `crystalAwake` è nel salvataggio (`Save.js` / `Game.js`): le volte successive si apre subito il menu del cristallo. In partita nuova torna spento. Spazio/Esc salta il finale dopo l'onda.
- **Particelle ambientali** (`AsciiFX.Ambient`, attive nelle zone `art`): braci dalle torce, polvere d'anima, cenere, nebbia e rune che orbitano il cristallo. Seguono il tasto M (ASCII on/off) e funzionano anche nel 3D.
- Corretto un bug preesistente: l'animazione del cristallo usava `r.line`, che non esisteva in `Renderer2D` (ora aggiunto).

## Titolo VHARGOTH, audio e natura nell'hub (v12)
- **Schermata iniziale** (`js/core/TitleFX.js` + `css/title.css`): "VHARGOTH" (come nella Bibbia) emerge dal buio lettera per lettera in stile Dark Souls II, poi il sottotitolo provvisorio «Cronache dell'Anima Spezzata», infine i tasti. Un tasto/click salta l'animazione. Tempi nel CSS (`animation-delay`) e `TitleFX.MENU_AT`. Rispetta `prefers-reduced-motion`.
- **Musica** (`AudioFX.MUSIC` in `js/core/AudioFX.js`): titolo, filmati e boss = *The Frameless Gate*; **solo l'hub (Santuario)** = *Wistful Solemnity*; le altre zone di esplorazione usano la musica procedurale. Cambio con dissolvenza. I browser bloccano l'audio finché non c'è un tasto/click: per questo compare «premi un tasto per attivare l'audio».
- **Bug corretto:** `window.AudioFX` non veniva mai assegnato, quindi tutti i controlli `if (window.AudioFX)` erano falsi e il gioco era muto (musica ed effetti). Ora `AudioFX.js` registra la classe su `window` e anche `play3d.html` lo carica.
- **Particelle dell'hub** (`AsciiFX.Ambient`): natura = foglie che cadono dalle chiome (ruotano), polline, soffioni; magia = lucciole, scintille, rune nell'aria e attorno al cristallo, polvere d'anima; atmosfera = braci, cenere, nebbia.

## Pulizia e titolo (v13)
- **Titolo con attesa del tasto:** i browser bloccano l'audio finché l'utente non fa un gesto, quindi si parte da uno schermo nero con «Premi un tasto per iniziare»; al primo tasto/click parte *The Frameless Gate* nello stesso istante in cui il titolo comincia a formarsi. Se il browser consente l'autoplay (es. app installata) la schermata d'attesa viene saltata (`AudioFX.canAutoplay`, `js/main.js`).
- **Sfondo del titolo** (`js/core/TitleBG.js`): astratto e calmo — il Nucleo dell'Anima che respira, i sette Frammenti Primordiali (Lamento, Brama, Ira, Dogma, Avidità, Terrore, Vuoto) che orbitano con i loro colori, fasci di luce, nebbia, polvere ASCII. Nessuna immagine.
- **Immagini duplicate rimosse:** `assets/backgrounds/tut_1.jpg`, `tut_2.jpg`, `tut_3.jpg` e `hub_iniziale.jpg` erano copie identiche (stesso md5) di `santuario.jpg`; le tre zone del tutorial tornano al pavimento procedurale. L'immagine dell'hub vive solo in `assets/backgrounds/santuario.jpg`.
- **Un solo cristallo:** tolto quello di `tut_1` (e dal suggerimento del tutorial); resta quello dell'hub.
- **Hub senza elementi disegnati col codice:** tolti falò (`bonfire.hidden`: le coordinate restano solo come punto di arrivo), stele, forziere e portali ASCII sulle uscite (si usano gli archi dell'illustrazione; il testo `[E]` compare comunque vicino a ogni uscita).

## Ritocchi hub (v14)
- **Scalini di pietra a sud-ovest e sud-est:** le lastre in diagonale ai due lati sono scalini, non muro: ora si passa (i muretti con i rovi accanto restano solidi). Dettaglio in `Z.col.caps` di `world.js`.
- **Porta di ferro a sud-ovest:** ci si ferma davanti, non si può più attraversare. L'uscita "Scala delle Catacombe" è davanti alla porta.
- **Aria vuota finché il cristallo è spento:** particelle ambientali, "meteo" ASCII e bordi d'anima compaiono solo dopo l'accensione (`WorldScene.particlesOn()`), con un crescendo di circa 2,5 secondi.

## Menu iniziale e salvataggi a più slot (v15)
- **Menu:** `Continua` (compare solo dopo la prima partita creata: riprende l'ultimo personaggio giocato) · `Crea Partita` · `Carica Partita` (elenco di tutti i personaggi salvati, con livello, zona, anima e data; «Elimina» chiede conferma con un secondo tocco; Esc torna al titolo). Il tasto «Gioca» è stato tolto.
- **Più personaggi:** ogni «Crea Partita» crea un nuovo slot. `js/systems/Save.js` salva in `vhargoth_saves_v2` (`{ last, slots }`); il vecchio salvataggio singolo viene migrato da solo al primo avvio.
- Per la logica del menu vedi `js/main.js` (`refreshMenu`, `openLoader`, `resumeGame`), per l'aspetto `css/title.css`.

## Zone del tutorial illustrate (v16)
Cappella, cortile e arena del boss usano ora le illustrazioni `cappella_iniziale.jpeg`, `zona_transitiva_tutorial.jpeg` e `arena_boss_tutorial.jpeg` (copiate in `assets/backgrounds/tut_1|2|3.jpg`), con lo stesso sistema dell'hub: `art: true` + `col` (perimetro `outer`, ingombri `ell`/`polys`, muretti `caps`, sagome di profondità `occ`) + `lights`. **F2** mostra le collisioni.
- Le coordinate sono in pixel dell'anteprima 1280×720 (immagine/2); il mondo è 1920×1080 (`TUT_K = 1.5`, helper `tP(x, y)` in `world.js`). `convertCol()` converte i dati come per l'hub.
- Percorso: cappella (portone a Nord) → cortile (arco a Sud ↔ scale a Nord) → arena (arco a Sud ↔ portone viola a Nord, che porta al Santuario dopo il Custode).
- Arena: `col.fight: true` mantiene le collisioni anche durante il combattimento (colonne e torce restano ostacoli); `arenaBounds` è il rettangolo in cui si muovono boss e giocatore. Il Custode si attiva attraversando la soglia `bossEntrance`, una sola volta, con una sequenza di risveglio: oscuramento, rumore profondo, il cavaliere si rialza e solleva la spada.
- `checkpoint: true` (tutte le zone illustrate, anche il Santuario): entrando nella zona diventa il punto di ripartenza dopo la morte, dato che non ci sono falò disegnati.
- I nemici comuni (`Minion`) ora rispettano `Z.col`.
- Le immagini hanno ancora la filigrana «DreaminaAI» in basso a destra e il badge «AI» in alto a sinistra: sostituisci i file con le versioni pulite quando le hai (stesso nome, stesse proporzioni, le collisioni restano valide).

## Palazzo di Vetro e atlante
- La mappa [mappa.jpeg](./mappa.jpeg) è lo sfondo dell’atlante in gioco; i collegamenti, la selezione con frecce/click e la scheda della zona restano interattivi.
- Dal Santuario del Legame si entra nella `foresta_pt1`; il cancello, le uscite e i portali del percorso si attivano con **E**.
- Nella prima radura sono presenti i folletti corazzati e la Druida Corazzata. Gli sprite ritagliati si trovano in `assets/sprites/`; le chiome delle due scene forestali usano collisioni separate dal livello di occlusione semitrasparente.

## Salice piangente e atmosfera per zona (v0.1.8)
- **Salice piangente** (`Canopy.js`, `style: 'willow'`): dopo il risveglio del Cristallo l'albero al centro del Corridoio delle Prove rifiorisce come un salice: cupola di foglie strette verde-argento e tende di rami (`strands`) che pendono fino a terra, ondeggiano col vento e sbocciano dall'alto verso il basso. Davanti al tronco le tende sono più corte, così il tronco resta visibile. Parametri in `Z.canopy` di `tut_2` (`crown` = cupola, `ground` = dove arrivano le tende, `strands` / `dome` = quantità). Le altre chiome (Santuario) restano come prima.
- **Particelle ASCII per zona** (`AsciiFX.ATMOS` + `AsciiFX.Ambient`): niente più mix casuale su tutto lo schermo. Ogni zona ha un profilo con vento, colori e fonti: ogni effetto nasce dalla sua fonte (vetrate, candele, altare, chioma, portali, cristallo) e segue il vento della zona (la stessa raffica che muove il salice).
  - Cappella: pulviscolo freddo, polvere viola che scende dalle vetrate, scintille di candela, fili viola dall'altare.
  - Cortile: foglie del salice, lucciole sotto i rami, nebbia bassa blu-grigia, polvere calda nelle nicchie.
  - Arena: cenere dall'alto, polvere viola dalle porte verso il cerchio, nebbia violacea, filo di luce blu; più fitta durante il combattimento.
  - Santuario: foglie dalle chiome, polline e lucciole sotto gli alberi, il resto nasce dal cristallo. Tolti cenere, soffioni, rune e scintille «a caso».
  - Il «meteo» a schermo intero (`AsciiFX.weather`) non si usa più nelle zone illustrate. Le particelle compaiono comunque solo a cristallo acceso.
- **Hitbox del cortile riviste:** angoli in alto a sinistra e destra e camere laterali ora calpestabili (macerie e muretti restano bloccati, con un varco nel muretto a destra); base del tronco più precisa e arrotondata per scivolare meglio.
- **Traslucenza:** altare, torce, candele, colonne, statue e tronco diventano semitrasparenti (alpha 0.45) quando il personaggio passa dietro, come la chioma.

## Correzioni v0.1.9
- **Particelle:** i profili di `AsciiFX.ATMOS` ora hanno anche emettitori che coprono l'intera zona (con il tipo e i colori giusti per quel luogo), non solo quelli legati a una fonte (alberi, cristallo, candele): così l'aria non resta vuota lontano dalle fonti. Quantità aumentate (limite 340 particelle). Nel Santuario tornano polline, soffioni, lucciole e polvere d'anima su tutto il prato; il cristallo resta il punto più denso.
- **Demo:** il Santuario permette di tornare indietro all'Arena del Custode (nella demo restano chiuse solo le uscite verso zone non incluse).

## Bosco Spoglio — tre nuove zone tra la cappella e il cortile (v0.2.0)
Nuovo percorso: **cappella (`tut_1`, arco a Sud) → Ponte del Fiume Nero (`foresta_1`) → Crocevia delle Lanterne (`foresta_2`) → Edicola del Sentiero (`foresta_3`) → cortile del salice (`tut_2`, scale a Nord) → arena (`tut_3`) → Santuario.** Ogni zona ha l'uscita all'indietro: da `tut_2` le scale a Nord riportano all'edicola, e così via fino alla cappella.
- **Immagini:** `assets/backgrounds/foresta_1|2|3.jpg` (2560×1440, stesso sistema di `tut_*`: `art: true`, mondo 1920×1080, `TUT_K = 1.5`, coordinate in pixel dell'anteprima 1280×720). Attenzione all'ordine: `foresta_1` = ponte di pietra sul fiume, `foresta_2` = crocevia con le lanterne e il ruscello, `foresta_3` = edicola con la porta, la candela e la colonna.
- **Collisioni** (`Z.col` di ognuna in `world.js`; **F2** le mostra): perimetro percorribile `outer`, tronchi/colonne/torce/cespugli/rocce in `ell`, e le sagome `occ` per la profondità (rami e chiome che coprono il personaggio quando passa sotto, colonne e torce dietro cui si passa).
  - Ponte: si cammina sulla carreggiata, i parapetti e il fiume sono invalicabili.
  - Crocevia: i sentieri a Nord e a Sud restano decorativi (finiscono nel bosco); l'ingresso da Ovest è dove il sentiero sbuca dalla chioma del grande albero, perché il tronco blocca il bordo dell'immagine.
  - Edicola: l'edicola è un ostacolo (la porta non si apre: è solo scenografia, come il portone a Nord della cappella).
- **Contenuto:** nemici dei primi livelli (Ombra Errante, Eco Ostile, Fuoco Fatuo), un forziere per zona (`chest_f1|f2|f3`), torce e lanterne con luci tremolanti (`lights`).
- **Atmosfera:** profili `foresta_1|2|3` in `AsciiFX.ATMOS` (nebbia del fiume, foglie secche, lucciole, luce calda delle lanterne, polvere nel fascio della candela). Come tutte le zone illustrate compare solo dopo il risveglio del cristallo.
- **Musica e titolo:** il Bosco Spoglio continua la musica del Sentiero (`tutorial`) e fa parte della stessa area (`AREAS` → `sentiero`), quindi il grande titolo non riappare passando da una stanza all'altra. Per dargli un nome diverso basta cambiare le tre righe in `AREAS`.
- **Mappa:** la fila del sentiero ha ora 6 nodi (`mapX` di `tut_1`, `foresta_*`, `tut_2`, `tut_3`); `WORLD_LINKS` aggiornato. L'id `foresta` (senza numero) resta la Foresta di Cenere del mondo principale.
- Le immagini hanno ancora la filigrana «DreaminaAI» e il badge «AI»: sostituendole con le versioni pulite (stesso nome e proporzioni) le collisioni restano valide.


## Bosco Spoglio — collisioni, fioritura, acqua e nebbia (v0.2.1)
- **Collisioni riviste** in `foresta_1/2/3`: i perimetri calpestabili ora seguono il terreno disegnato (il crocevia aveva la radura quasi dimezzata), con ingombri di rocce, tronchi e colonne rimessi al loro posto. Tutte le uscite, i forzieri e i nemici sono raggiungibili.
- **Fioritura degli alberi** anche nel Bosco: 8 chiome al ponte, 10 al crocevia, 12 all'edicola (helper `fCan` in `world.js`). Sbocciano dopo il risveglio del Cristallo, come il salice del tutorial, e fanno cadere foglie verdi (emettitore `leaf` da `canopy` in `AsciiFX.js`) e qualche lucciola dal suolo.
- **`js/core/EnvFX.js`** (nuovo), effetti sul canvas e non ASCII:
  - `Z.water` (helper `fWater`): zone d'acqua che ondeggiano (strisce dello sfondo spostate da un'onda) con anelli di luce che scorrono. Usata al Ponte del Fiume Nero: fiume a nord, sotto l'arco e a sud.
  - `Z.fog`: nebbia bassa che scorre piano; usata al Crocevia delle Lanterne. Opzioni: `rgb`, `alpha`, `speed`, `count`, `box`, `size`.
  - Sono sempre attivi (scenografia). Con `awakeOnly: true` nella config compaiono solo a Cristallo acceso.
- Non coperto: la versione 3D non mostra chiome, acqua né nebbia.

## Palazzo di Vetro
Il nuovo percorso parte dalla stradina a Ovest del **Santuario del Legame** e attraversa `foresta_pt1` → `foresta_pt2` → `ingresso_giardino` → `via_reale` → `giardini_centro`. Dai Giardini si dirama a Ovest nel `labirinto` e a Est nella `cupola_di_vetro`; il ramo orientale prosegue attraverso i due portali fino alla `arena_boss_regina_rose`.
- I 13 fondali sono in `assets/backgrounds/` e si caricano alla prima visita; sono usati sia dal gioco 2D sia dal 3D.
- Ogni stanza illustrata definisce `art: true` e un `col` dedicato in `js/data/palazzo.js`. Le coordinate partono dall'anteprima 1280×720 e `PALAZZO_K` le converte nel mondo 1920×1080. **F2** mostra il perimetro camminabile, gli ostacoli e le sagome di profondità.
- Cancello, passaggi e portali si attivano con **E** vicino alla soglia; le uscite permettono anche di tornare indietro. La mappa **N** mostra il grafo dedicato del Palazzo mentre ci si trova in una delle sue stanze.
- La Regina delle Rose usa il sistema boss esistente (`ReginaRose` in `Bosses.js`) e la scelta Purifica/Assorbi dopo lo scontro.

## IA dei nemici e combattimento del Custode
- **`js/entities/Foes.js`** (nuovo) aggiunge tre stili a `Minion`, senza toccare gli altri (dash, leap, ring, sniper, blink, fan):
  - `wolf` — **lupi** (sprite `lupo`): veloci, girano attorno al giocatore, si accucciano (`!`, la direzione si blocca all'ultimo istante: si schiva) e scattano col morso, poi si ritirano. Non attaccano mai insieme: si alternano (`scene.packUntil`).
  - `woodman` — **uomini del bosco**: lenti e corazzati (`armor: 0.4` = assorbono il 40% del danno, con scintille); colpo pesante a **cono** segnalato in rosso che cresce con la carica; sotto metà vita si infuriano (più veloci, carica più breve).
  - `archer` — **arcieri**: tengono la distanza e si spostano di lato, prendono la mira (linea gialla, bloccata poco prima del tiro) e scoccano frecce (classe `Arrow`); ogni terza volta una raffica da tre.
  - Nel nemico, in `world.js`: `{ name, style: 'wolf' | 'woodman' | 'archer', hp, r, speed, souls, armor?, sprite?: 'lupo', color }`.
- **Percezione condivisa:** tutti gli stili hanno un raggio visivo specifico, una breve variazione individuale nel tempo di allerta, controllo degli ostacoli della zona e perdita dell'aggancio dopo essersi allontanati. Se colpiti, i nemici diventano subito ostili; quando abbandonano l'inseguimento tornano verso il punto di partenza. Le distanze si possono configurare con `sightRange` e `loseSightRange`.
- **Bilanciamento giocatore:** il danno di tutte le azioni è moltiplicato per 0,82; gli attacchi con la spada hanno un intervallo minimo di 0,40 s (0,52 s per il colpo pesante). Stamina e schivata restano invariate.
- **Custode della Soglia** (`TutBoss`): cavaliere dall'armatura nera e acciaio scuro, 600 HP, senza danno da contatto né evocazioni. Alterna fendenti, colpi dall'alto, combo, affondi, attacchi circolari, cariche e salto con schiacciata; le mosse hanno preparazione, hitbox e recupero leggibili e la scelta dipende dalla distanza. Sotto il 40% della vita interrompe lo scontro per una transizione con aura e particelle, poi accelera, combina più spesso gli attacchi e usa più frequentemente le mosse speciali. Implementazione e valori in `Bosses.js`.

## Correzioni tecniche v0.5.5 (precaricamento, mobile, icone dei comandi)
- **Precaricamento con priorità** (`js/core/Manifest.js`, `Preload.js`): sprite, fondali e musiche fino al Santuario del Legame si scaricano subito e in parallelo; barra di avanzamento sotto il titolo.
- **Touch ridisegnato** (`css/style.css`): stick a sinistra, pulsanti a destra, tutto in `dvh` e aree sicure; menu adattati ai telefoni in orizzontale.
- **Iconcine dei dispositivi** (`js/core/DeviceHelp.js`): tastiera, mouse, controller, touch; toccandole si apre la guida ai comandi.
- Dettagli e verifiche: `VHARGOTH_Documentazione_Completa.md`, sezione 25.

## Zone da file ed editor (v0.5.8)
1. `python3 tools/bozza_zona.py sfondo.jpg id_zona`: bozza di luci e perimetro in `data/zones/`.
2. `node tools/build_zones.js`, poi apri `index.html`.
3. In gioco **F3** apre l'editor (per una zona nuova: aggiungi prima un'uscita che ci porta, poi F3 per provare ed entraci). **C** scarica il JSON: spostalo in `data/zones/` e ricompila. Senza questo passaggio le modifiche si perdono ricaricando.
4. `node tools/check_zones.js`: segnala punti dentro i muri, uscite irraggiungibili, sprite e fondali mancanti.

Luci pronte: torcia, lanterna, braciere, runa, finestra (`js/data/zoneLoader.js`). Un JSON con l'id di una zona esistente ne sostituisce i campi indicati.
