# WorkFlow Manager

Ho realizzato questo frontend per il progetto finale di Frontend Programming di EPICODE. Ho ripreso il progetto di Backend Programming perché volevo vedere direttamente dal browser quello che avevo provato con Postman.

Lavoro in galvanica e ho scelto come esempio il percorso di un ordine in reparto. Parto dagli articoli richiesti dal cliente, inserisco il trattamento da eseguire e alla fine registro l'esito del controllo qualità.

## Avvio in locale

Per provare il frontend mi bastano Node.js e npm. Sul mio PC ho usato Node.js 24 e npm 11. Per scaricare le dipendenze serve una connessione a Internet.

In PowerShell scarico il progetto con Git e apro la sua cartella.

```powershell
git clone https://github.com/DDonoDD/workflow-manager-frontend.git
Set-Location workflow-manager-frontend
```

Se ho scaricato lo ZIP, lo estraggo e apro PowerShell nella cartella che contiene `package.json`.

```powershell
npm.cmd ci
npm.cmd run dev
```

Vite apre il browser. L'indirizzo di solito è [http://localhost:5173](http://localhost:5173). Se la porta è occupata uso l'indirizzo indicato nel terminale alla voce `Local`. Lascio aperto il terminale mentre uso l'applicazione.

## Prima prova dell'applicazione

### Modalità demo

Dalla pagina di accesso scelgo **Prova la demo**, seleziono **Manager** e clicco su **Entra nella demo**. Trovo già alcuni clienti, prodotti, ordini e lavorazioni. Posso quindi fare una prima prova senza configurare Spring Boot e PostgreSQL.

I dati della demo sono fittizi. Le modifiche rimangono nel browser in `localStorage`, anche se aggiorno la pagina. Per provare un altro ruolo clicco su **Esci** e riapro la demo.

| Ruolo | Cosa posso fare nel frontend |
| --- | --- |
| `OPERATOR` | Consulto l'agenda e la dashboard delle lavorazioni. Gestisco i trattamenti e i controlli qualità. |
| `MANAGER` | Gestisco anche clienti, categorie, prodotti, ordini e righe degli ordini. Posso consultare il calendario. |
| `ADMIN` | Ho le stesse funzioni del manager e posso consultare l'elenco degli utenti e i loro ruoli. |

### Collegamento al backend

Per lavorare con i dati di PostgreSQL avvio il [backend di WorkFlow Manager](https://github.com/DDonoDD/workflow-manager) in un altro terminale. Nel suo README ho spiegato come configurare il database, avviare Spring Boot e creare gli utenti di prova con Postman.

Con il backend attivo su `http://localhost:8080`, inserisco l'email e la password di un utente registrato e clicco su **Accedi**. Se sono già nella demo, prima clicco su **Esci**.

In [vite.config.js](./vite.config.js) ho configurato il proxy per inoltrare al backend le richieste che iniziano con `/api`. Dopo il login il frontend usa il token JWT per le richieste protette. Se il server risponde con `401` a una di queste richieste, torno alla pagina di accesso.

### Un esempio di ordine

Per questo esempio uso i dati iniziali della demo con il ruolo di manager.

1. In **Ordini** clicco su **Nuovo ordine**. Inserisco un numero libero, ad esempio `WO-PROVA-01`, scelgo **Firenze Accessori** e imposto il 30 dicembre 2026 con 5 giorni lavorativi.
2. Salvo e nel dettaglio dell'ordine controllo la consegna prevista per l'8 gennaio 2027. Nel conteggio vengono esclusi i fine settimana, Capodanno e l'Epifania.
3. Con **Aggiungi prodotto** scelgo **Fibbia ovale** e inserisco 3 pezzi. Il prezzo unitario è di 7,60 euro e il totale è di 22,80 euro. Se modifico la quantità a 4, il totale passa a 30,40 euro.
4. Con **Nuova lavorazione** scelgo **Galvanica** e descrivo la doratura delle fibbie. Selezionando **Doratura** trovo già proposto **Oro**. Inserisco lo spessore, ad esempio 0,30 µm, il costo e la data di inizio. Quando passo allo stato **Completata** inserisco anche la data di fine.
5. Aggiungo un'altra lavorazione scegliendo **Controllo qualità**. Inserisco il nome dell'ispettore e registro l'esito del controllo sullo spessore della doratura.

Nel dettaglio ho tenuto separati il totale dei prodotti e i costi delle lavorazioni.

### Altre funzionalità

Nell'agenda posso scegliere un giorno e vedere quali lavorazioni sono previste. Come manager vedo anche gli ordini aperti da consegnare quel giorno. Dalla dashboard posso aprire l'elenco degli ordini in ritardo e confrontare gli ordini ricevuti negli ultimi 7 o 14 giorni.

Nelle liste posso cercare per testo, usare i filtri disponibili e cambiare pagina. Se apro un ordine e poi torno indietro con il browser, ritrovo la pagina e i filtri che avevo scelto.

Per il calendario delle festività italiane uso l'API pubblica di [Nager.Date](https://nagerholidays.com/). Per consultarlo serve una connessione a Internet anche nella demo. Per calcolare le consegne nella demo uso invece le festività di esempio dal 2026 al 2028. Quando accedo con un account registrato, la data di consegna viene calcolata dal backend.

## Organizzazione del codice

Ho usato React con JavaScript e Vite. In [App.jsx](./src/App.jsx) ho definito le pagine con React Router. Ad esempio, in `/ordini/:id` il parametro `id` identifica l'ordine da mostrare.

Ho diviso le pagine in [pages](./src/pages) e i componenti che riutilizzo in [components](./src/components). Per la grafica ho usato Bootstrap, i miei [file CSS](./src/styles) e le icone di Lucide React.

In [forms](./src/forms) ho raccolto i campi e le validazioni. Con `useState` tengo i valori inseriti nei form. Se ad esempio scrivo un prezzo con tre decimali, compare un messaggio vicino al campo.

In [store.js](./src/redux/store.js) uso Redux Toolkit per configurare lo store. Ho scritto i Thunk per il login, il caricamento e il salvataggio dei dati. Dopo aver modificato la quantità di un prodotto rileggo i dati per mostrare anche il totale aggiornato dell'ordine.

In [api.js](./src/services/api.js) uso `fetch` per le richieste al backend e al calendario. In [Calendar.jsx](./src/pages/Calendar.jsx) uso `useEffect` per caricare le festività quando cambio anno.

## Test

Dalla cartella del frontend posso eseguire i [test automatici](./tests) con Node.js. Per questi test non serve avviare il backend.

```powershell
npm.cmd test
```

Per creare la versione di produzione nella cartella `dist` e provarla in locale eseguo questi comandi.

```powershell
npm.cmd run build
npm.cmd run preview
```

Apro l'indirizzo indicato da Vite. Se passo a una porta diversa, il browser tiene separati i dati della demo.
