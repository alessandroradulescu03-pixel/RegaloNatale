# CAMILLA — A Gift to Remember 🎁

Esperienza web interattiva, pensata solo per iPhone e smartphone, con il regalo di Natale per Camilla: il concerto di Salmo a Milano, il 29 maggio 2027.

## La sequenza

1. **La busta misteriosa**: la stanza buia si accende piano piano. Ci sono luce dorata, polvere, neve e la busta nera con il sigillo in ceralacca.
2. **L'apertura**: si apre con un tap. Il sigillo si illumina e si spezza, il lembo si apre, esce una luce calda e poi la carta crema.
3. **Il messaggio**: tre frasi, una alla volta, poi "Sei pronta?".
4. **La rivelazione**: la carta diventa il biglietto, con un fascio di luce, l'esplosione dorata e il movimento in 3D.
5. **La dedica**: la frase finale, la nota sul QR e la firma che si scrive da sola.

Interazioni sul biglietto:

- trascinando il dito il biglietto si inclina;
- con un tap si apre a schermo intero;
- su iPhone reagisce anche al movimento del telefono, se Safari lo permette.

## Struttura

```
index.html            scene e struttura
css/main.css          stile, busta 3D, biglietto, testi
js/config.js          TUTTI i testi e gli asset (modifica qui)
js/main.js            regia: le 5 scene in sequenza
js/motion.js          curve e durate delle animazioni
js/atmosphere.js      neve e polvere dorata (canvas, leggero)
js/sound.js           audio opzionale (spento di default)
assets/               immagini e video (generati su Higgsfield)
audio/                i tuoi file audio (facoltativi)
scripts/scarica-asset.sh   scarica gli asset di Higgsfield in assets/
```

Non serve niente da installare e non c'è nessuna build: sono file statici, quindi GitHub Pages li pubblica così come sono.

## Asset di Higgsfield

| File | Uso |
|---|---|
| `assets/ticket.png` | il biglietto originale, a piena qualità |
| `assets/ticket-web.jpg` | lo stesso biglietto alleggerito (600 KB) per caricarsi veloce sul telefono |
| `assets/bg-room.jpg` | la stanza buia (sfondo e poster del video) |
| `assets/ambient-room.mp4` | la stanza che prende vita: camera lenta, polvere, neve |
| `assets/envelope-paper.jpg` | la carta nera della busta |
| `assets/wax-seal.jpg` | il sigillo in ceralacca |
| `assets/paper-cream.jpg` | la carta crema del biglietto |
| `assets/reveal-light.mp4` | l'esplosione di luce dorata della rivelazione |

**Prima del primo push** scaricali nella cartella del progetto:

```bash
bash scripts/scarica-asset.sh
```

Se un file manca, il sito usa in automatico l'originale su Higgsfield, quindi funziona comunque.

## Pubblicare su GitHub Pages

```bash
cd RegaloNatale
bash scripts/scarica-asset.sh
git init
git add .
git commit -m "..."
git branch -M main
git remote add origin https://github.com/alessandroradulescu03-pixel/RegaloNatale.git
git push -u origin main
```

1. Su GitHub crea la repository pubblica **RegaloNatale** (vuota, senza README).
2. Fai il push con i comandi qui sopra.
3. Vai su **Settings → Pages → Build and deployment**: Source **Deploy from a branch**, branch **main**, cartella **/ (root)**, poi **Save**.
4. Dopo 1-2 minuti il sito è su `https://alessandroradulescu03-pixel.github.io/RegaloNatale/`.

## Il QR sulla lettera

Nella cartella `print/` ci sono:

- `cartoncino-qr-A6.pdf`: il cartoncino A6 (10,5 × 14,8 cm) da stampare e mettere nella lettera sotto l'albero;
- `qr-regalo.png` / `qr-regalo.svg`: solo il QR, se vuoi metterlo in una grafica tua.

Il QR apre questo indirizzo:

`https://alessandroradulescu03-pixel.github.io/RegaloNatale/`

Funziona solo se la repo si chiama **esattamente** `RegaloNatale` sull'account **alessandroradulescu03-pixel** e GitHub Pages è attivo.
**Prima di stampare** pubblica il sito e prova a inquadrare il QR con la fotocamera dell'iPhone.

## Prima di regalarlo

- Inquadra il QR con la fotocamera dell'iPhone e fai tutta la sequenza fino alla firma.
- Prova "Riguarda il tuo regalo".
- Se attivi l'audio, controlla il volume.

## Audio (facoltativo)

L'audio parte spento; Camilla lo attiva con il tasto in alto a destra.
Senza file viene usato un suono leggero generato dal browser. Per usare suoni tuoi metti in `audio/`:
`ambient.mp3`, `seal.mp3`, `open.mp3`, `reveal.mp3`, `sign.mp3`. Usa solo musica che puoi usare (niente brani protetti).
