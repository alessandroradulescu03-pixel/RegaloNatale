// Asset visivi generati su Higgsfield per questo progetto.
// "local" è il file nella cartella assets/ (lo scarica scripts/scarica-asset.sh),
// "remote" è l'originale su Higgsfield, usato solo se il file locale manca.
const HF = 'https://d8j0ntlcm91z4.cloudfront.net/user_3KbapUIVtGHd95wQV4evCgvqlxJ/';

export const ASSETS = {
  ticket:     { local: 'assets/ticket.png',        remote: HF + 'hf_20261215_155615_2e9f730e-f72d-4c2b-96fa-cfe351c0fe51.png' },
  background: { local: 'assets/bg-room.jpg',       remote: HF + 'hf_20261215_163018_8a86dc0b-7c3b-4526-9d12-c87ccbf465d4.png' },
  envelope:   { local: 'assets/envelope-paper.jpg', remote: HF + 'hf_20261215_163020_e80e3b23-0e29-4220-a71f-6ecc8ca7e16a.png' },
  seal:       { local: 'assets/wax-seal.jpg',      remote: HF + 'hf_20261215_163021_2a6fad21-b7be-4800-9bac-47ec8277c1f0.png' },
  paper:      { local: 'assets/paper-cream.jpg',   remote: HF + 'hf_20261215_163019_bff654a7-714b-4850-9add-e7c0093be2de.png' },
  ambient:    { local: 'assets/ambient-room.mp4',  remote: HF + 'hf_20261215_163109_97f17463-b3f2-4aba-a15e-4a3d6bb68bf7.mp4' },
  burst:      { local: 'assets/reveal-light.mp4',  remote: HF + 'hf_20261215_163045_45c556a6-1f2f-48f1-aaca-c7debb497ef5.mp4' },
};

// Tutti i testi e i file dell'esperienza in un posto solo.
// Per cambiare una frase, un file audio o l'immagine basta modificare qui.

export const CONFIG = {
  ticket: {
    // il file è in ASSETS.ticket (assets/ticket.png)
    alt: 'Biglietto per il concerto di Salmo a Milano, 29 maggio 2027, intestato a Camilla Cè',
  },

  envelope: {
    title: 'For Camilla Cè',
    subtitle: 'A little Christmas surprise',
  },

  intro: {
    caption: 'Ho preparato qualcosa per te…',
    cta: 'Apri il tuo regalo',
  },

  story: [
    { text: 'Questo Natale volevo regalarti qualcosa di diverso.', hold: 2200 },
    { text: 'Non qualcosa da mettere sotto l’albero…', hold: 2000 },
    { text: 'Ma qualcosa da vivere insieme.', hold: 2900, accent: true },
  ],
  ready: {
    question: 'Sei pronta?',
    cta: 'Sì, sono pronta',
  },

  dedication: {
    line: 'Il nostro prossimo ricordo inizia qui.',
    note: 'Il QR code arriva a ridosso del concerto. Tu intanto inizia a ripassare i testi.',
    signature: 'con amore, Ale',
  },

  replay: 'Riguarda il tuo regalo',

  // Audio opzionale: metti i tuoi file nella cartella audio/ con questi nomi.
  // Se un file manca, viene usato un suono sintetizzato leggero (nessun brano protetto).
  audio: {
    ambient: 'audio/ambient.mp3',
    seal: 'audio/seal.mp3',
    open: 'audio/open.mp3',
    reveal: 'audio/reveal.mp3',
    sign: 'audio/sign.mp3',
  },
};
