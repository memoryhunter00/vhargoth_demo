// Lore, cronache del regno e testi (13 regioni + codex).
const CAMPAIGN = ['rabbia', 'paura', 'invidia', 'avidita'];
const LORE = {
  intro: [
    {
      title: 'Prima del silenzio',
      image: 'bg_tut_1',
      text: "Prima che le strade perdessero il nome, qualcosa aveva già cominciato a guastarsi nell'anima degli uomini. Nessuna campana lo annunciò. Le pietre, soltanto, parvero ricordarlo."
    },
    {
      title: 'Il grido del sovrano',
      image: 'bg_tut_3',
      text: "Un sovrano, consumato dalla propria oscurità, gridò nel momento in cui non restava più nulla da comandare. La sua voce non chiese soccorso: trovò risposta nella terra."
    },
    {
      title: 'Ciò che si frantuma',
      image: 'bg_foresta_1',
      text: "L'onda corse oltre mura e confini. Dove passò, la luce imparò a mancare. Le presenze più vaste non sopravvissero intere: i loro frammenti presero forme che nessun bestiario aveva saputo immaginare."
    },
    {
      title: 'Il mondo rimasto',
      image: 'bg_santuario',
      text: "Ora le cattedrali custodiscono il silenzio e le statue guardano sentieri senza viandanti. Chi si desta in questo regno porta con sé una domanda, non la risposta. Ciò che si spezza non scompare. Impara soltanto una forma nuova."
    }
  ],
  tut_boss: {
    name: 'Custode della Soglia',
    intro: [{ text: '"Prima di entrare nel Santuario, dimostra di saper schivare [Shift], colpire [Spazio/Click] e respingere i dardi con la lama!"' }]
  },
  rabbia: {
    name: 'Rabbia',
    intro: [{ text: 'Nel Cratere Rosso una voce ringhia tra le ceneri: "Nessuno mi ha mai ascoltato!" È Rabbia, Signore delle Braci.' }],
    pure: { name: 'Brace Placata', lore: 'La Rabbia si spegne in un respiro. Resta una brace tiepida: dietro ogni collera c\'è un dolore ascoltato troppo tardi.' },
    dark: { name: 'Cuore di Furia', lore: 'Il cuore di Rabbia pulsa nella tua anima. Colpisci più forte, ma il sangue scotta e le ombre crescono.' }
  },
  paura: {
    name: 'Paura',
    intro: [{ text: 'Nell\'Abisso della Palude ogni ombra ha un occhio. Paura sussurra che restare immobili è l\'unica salvezza.' }],
    pure: { name: 'Lanterna del Coraggio', lore: 'Dissolta la Paura, rimane una lanterna: non vince il buio, ma illumina il passo successivo.' },
    dark: { name: 'Occhio Insonne', lore: 'Assorbi l\'occhio della Paura: ora vedi ogni minaccia prima che arrivi... e la vedi ovunque.' }
  },
  invidia: {
    name: 'Invidia',
    intro: [{ text: 'Sul Monte Specchio una maschera sorride coi tuoi stessi denti. L\'Invidia vuole ciò che hai, e ciò che sei.' }],
    pure: { name: 'Maschera Spezzata', lore: 'La maschera cade e mostra un volto stanco. L\'Invidia voleva solo essere vista; ora riposa.' },
    dark: { name: 'Specchio Avido', lore: 'Lo specchio dell\'Invidia entra in te. Ogni vittoria sembra poca, ogni fame cerca altra fame.' }
  },
  avidita: {
    name: 'Avidità',
    intro: [{ text: 'Nella Volta d\'Oro il metallo pesa più della carne. Avidità accumula corone e reliquie che non potrà mai possedere davvero.' }],
    pure: { name: 'Bilancia Vuota', lore: 'L\'oro si sbriciola in polvere leggera. Lasciando andare il peso, le mani tornano libere di donare.' },
    dark: { name: 'Pugno d\'Oro', lore: 'Assorbi la sete di Avidità: ogni colpo strappa più essenza al mondo, ma nulla ti basterà mai.' }
  },
  regina_rose: {
    name: 'Regina delle Rose',
    intro: [{ text: 'Nel cuore del Palazzo di Vetro, la Regina delle Rose difende il suo ultimo giardino.' }],
    pure: { name: 'Rosa senza Spine', lore: 'La Regina depone la corona. Il giardino resta, libero dalla paura di appassire.' },
    dark: { name: 'Corona di Spine', lore: 'La corona della Regina si fonde alla tua anima: ogni vittoria fiorisce di nuovo potere.' }
  },
  druida_corazzato: {
    name: 'Druida Corazzata',
    intro: [{ text: 'Tra le radici della foresta, la Druida Corazzata difende il bosco dalla corruzione.' }],
    pure: { name: 'Germoglio della Custode', lore: 'La Druida affida il bosco al suo prossimo custode. Le radici tornano a respirare.' },
    dark: { name: 'Cuore di Corteccia', lore: 'Assorbi la forza della Druida: la corteccia protegge il tuo corpo, ma la foresta geme.' }
  },
  final_dark: {
    name: 'Vaelgrim, il Senza Volto',
    intro: [{ text: 'La tua anima è un abisso. Dal trono della Cattedrale si alza il Re Oscuro: la tua stessa corruzione fatta carne.' }],
    ending: [{ text: 'Il Re Oscuro si inchina e si dissolve dentro di te. Terra trema sotto un nuovo padrone.' }, { text: 'Hai vinto... ma sei diventato la Corruzione. Fine della demo — finale OSCURO.' }]
  },
  final_light: {
    name: 'Serathiel, la Regina Annegata',
    intro: [{ text: 'La tua anima è un faro. Dall\'abside spezzata scende l\'Angelo della Luce per mettere alla prova la tua purezza.' }],
    ending: [{ text: 'L\'Angelo sorride e spalanca le ali. La nebbia si dirada e il Regno torna a respirare.' }, { text: 'Hai vinto restando te stesso. Fine della demo — finale LUMINOSO.' }]
  },
  final_balance: {
    name: 'Mordrath, il Padre delle Radici',
    intro: [{ text: 'Né luce né buio: la tua anima è un\'ombra con un cuore acceso. L\'Ombra dell\'Equilibrio ti sfida.' }],
    ending: [{ text: 'L\'Ombra si fonde con te. Luce e buio convivono, senza padroni.' }, { text: 'Hai accettato entrambe le tue metà. Fine della demo — finale dell\'EQUILIBRIO.' }]
  },
  codex: {
    stone_santuario: { title: 'Stele del Legame', text: 'Qui giacevano i Re di Terra prima della Frattura. I cammini portano al Borgo d\'Ovest, alle Paludi d\'Est, al Bastione a Nord e alle Cripte sotterranee.' },
    stone_villaggio: { title: 'Registro di Oakhaven', text: 'Il Borgo di Oakhaven forniva grano e ferro alla Corona. Quando la cenere cadde dal cielo, gli abitanti sigillarono le catacombe sotto la piazza.' },
    stone_foresta: { title: 'Cronaca della Foresta Cinerea', text: 'Un tempo questa era la Selva d\'Oro. Quando il Cratere si aprì, querce e pini bevvero faville per sette notti, restando pietrificati nella brace.' },
    stone_cratere: { title: 'Iscrizione del Cratere', text: 'Il passaggio scavato sotto l\'arena scende verso la Gola di Cristallo: i minatori del Sud fuggirono da qui portando frammenti di specchio.' },
    stone_catacombe: { title: 'Epitaffio dei Re Caduti', text: 'Sotto il Santuario riposano gli antichi guardiani. La scala a Nord-Est risale esattamente dietro il Cancello della Cripta del Santuario.' },
    stone_palude: { title: 'Diario del Sommerso', text: 'Le acque della Palude Muta non riflettono il cielo. Chi alza lo sguardo tra i salici vede solo occhi violetti aprire e chiudere la nebbia.' },
    stone_torre: { title: 'Lapide della Torre', text: 'Le fondamenta della Torre scendono fino alle radici della Gola di Cristallo. Anche nella paura più fonda esiste una via verso la superficie.' },
    stone_giardino: { title: 'Marmo del Chiostro Lunare', text: 'La Regina coltivava qui gigli bianchi sotto il gazebo d\'argento. Ora i rovi custodiscono la strada che collega la Palude al Monte Specchio.' },
    stone_gola: { title: 'Archivio della Gola', text: 'Dietro la Grande Porta a Nord si trova la vecchia cripta che risale dritto al Santuario del Legame. La serratura risponde solo a chi giunge dal basso.' },
    stone_monte: { title: 'Frammento dello Specchio', text: 'Quando i quattro Signori cadranno, i sigilli del Bastione e della Cattedrale si spezzeranno, aprendo la via al Trono dell\'Eclissi.' },
    stone_tesoro: { title: 'Sigillo della Volta', text: 'Qui furono sepolti i tesori della Corona. Avidità li veglia ancora, incapace di comprendere che l\'oro non scalda un\'anima spenta.' },
    stone_bastione: { title: 'Ordine della Guardia', text: 'Nessuno oltrepassi il ponte levatoio senza aver affrontato le quattro Ombre del Regno. Oltre le mura si erge la Cattedrale dell\'Eclissi.' },
    stone_cattedrale: { title: 'Testamento della Corona', text: 'Nessuna anima nasce pura o perduta per sempre: ogni scelta è una scintilla o un\'ombra che decide chi siederà sul Trono dell\'Eclissi.' }
  }
};
