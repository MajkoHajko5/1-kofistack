

export const MODES = [
  {
    id: 'sumarizacia', section: 'learn', group: 'material', icon: 'pi pi-file-edit', color: 'indigo', badge: 'Nové',
    title: 'Sumarizácia dokumentu',
    text: 'Vyber dokument a AI z neho vytvorí stručné, prehľadné zhrnutie v bodoch.',
  },
  {
    id: 'debata', section: 'learn', group: 'material', icon: 'pi pi-megaphone', color: 'indigo', badge: 'Populárne',
    title: 'Debata s AI oponentom',
    text: 'Obháj tvrdenie z látky. AI ťa bude zámerne vyvracať a na konci ohodnotí tvoje argumenty.',
  },
  {
    id: 'casova-os', section: 'learn', group: 'material', icon: 'pi pi-microphone', color: 'violet', badge: 'Nové',
    title: 'Časová os pochopenia',
    text: 'Vysvetli látku nahlas. Uvidíš, v ktorej sekunde si sa začal strácať.',
  },
  {
    id: 'hadaj-pojem', section: 'learn', group: 'material', icon: 'pi pi-eye', color: 'amber',
    title: 'Hádaj pojem',
    text: 'Nápovedy sa odkrývajú od najťažšej. Čím skôr uhádneš, tým viac bodov.',
  },
  {
    id: 'prirovnanie', section: 'learn', group: 'material', icon: 'pi pi-sparkles', color: 'sky',
    title: 'Vymysli prirovnanie',
    text: 'Vysvetli pojem prirovnaním zo života. AI povie, čo sedí a kde to pokrivká.',
  },
  {
    id: 'dopln-slajd', section: 'learn', group: 'material', icon: 'pi pi-desktop', color: 'indigo',
    title: 'Doplň slajd',
    text: 'Slajd z tvojej prednášky so zakrytými slovami. Doplň ich priamo do slajdu.',
  },
  {
    id: 'spoj-dvojice', section: 'learn', group: 'material', icon: 'pi pi-th-large', color: 'green',
    title: 'Spoj dvojice',
    text: 'Pojmy a definície ako pexeso. Spoj ich čo najrýchlejšie a prekonaj rekord.',
  },
  {
    id: 'pexeso', section: 'games', group: 'material', icon: 'pi pi-clone', color: 'violet', badge: 'Hra',
    title: 'Pexeso',
    text: 'Otáčaj karty a hľadaj dvojice pojem a definícia. Čím menej ťahov, tým viac hviezdičiek.',
  },
  {
    id: 'unikovka', section: 'games', group: 'material', icon: 'pi pi-lock', color: 'rose',
    title: 'Únikovka',
    text: 'Päť zamknutých dverí. Každá správna odpoveď prezradí číslicu kódu.',
  },

  {
    id: 'detektivka', section: 'games', group: 'code', icon: 'pi pi-search', color: 'amber', badge: 'Hra',
    title: 'Detektívka',
    text: 'V kóde sa stal „zločin“. Vypočuj podozrivé funkcie, zbieraj stopy a usvedč vinníka.',
  },
  {
    id: 'obhajoba', section: 'own-code', group: 'code', icon: 'pi pi-comments', color: 'violet', badge: 'Top',
    title: 'Obhajoba kódu',
    text: 'AI sa ťa pýta na tvoj vlastný kód ako vyučujúci na obhajobe.',
  },
  {
    id: 'zrkadlo', section: 'own-code', group: 'code', icon: 'pi pi-clone', color: 'sky',
    title: 'Zrkadlo myslenia',
    text: 'Napíš, čo si myslíš, že kód robí. AI ukáže rozdiel oproti skutočnosti.',
  },
  {
    id: 'predpovedz-vystup', section: 'tasks', group: 'code', icon: 'pi pi-play-circle', color: 'green',
    title: 'Predpovedz výstup',
    text: 'Čo program vypíše? Najprv tipni, potom uvidíš skutočný výstup.',
  },
  {
    id: 'mutanti', section: 'tasks', group: 'code', icon: 'pi pi-bolt', color: 'rose', badge: 'KPI',
    title: 'Zabi mutanta',
    text: 'Píš testy, ktoré odhalia skryté chyby v kóde. Získaj mutačné skóre.',
  },
  {
    id: 'zakaznik', section: 'tasks', group: 'code', icon: 'pi pi-user-edit', color: 'amber',
    title: 'Zákazník mení zadanie',
    text: 'Po každom kroku príde nová požiadavka. Je tvoj kód pripravený na zmeny?',
  },
  {
    id: 'preklad', section: 'tasks', group: 'code', icon: 'pi pi-arrow-right-arrow-left', color: 'indigo',
    title: 'Preklad medzi jazykmi',
    text: 'Prepíš algoritmus z Pythonu do Javy a naopak. Napíšeš ho tak, ako sa v danom jazyku píše?',
  },
];

export const MODE_GROUPS = [
  {
    id: 'material',
    title: 'Učenie z materiálov',
    subtitle: 'Prednášky, skriptá a slajdy, ktoré si nahral',
    icon: 'pi pi-book',
    source: 'material',
    sections: [
      { id: 'learn', title: 'Učenie z materiálov', icon: 'pi pi-book' },
      { id: 'games', title: 'Hry', icon: 'pi pi-star' },
    ],
  },
  {
    id: 'code',
    title: 'Pre programátorov',
    subtitle: 'Tvoj zdrojový kód a programátorské úlohy',
    icon: 'pi pi-code',
    source: 'code',
      sections: [
          { id: 'own-code', title: 'Tvoj zdrojový kód', icon: 'pi pi-file-edit' },
          { id: 'tasks', title: 'Programátorské úlohy', icon: 'pi pi-check-square' },
          { id: 'games', title: 'Hry', icon: 'pi pi-star' },

      ],
  },
];

export const getMode = (id) => MODES.find((m) => m.id === id);
