# Gestione Bilancio Personale - PRD

## Problem Statement
Clone dell'app di gestione bilancio personale che comunica con Google Sheets come database primario. L'app gestisce entrate, spese, risparmi, obiettivi, bollette e note con sincronizzazione automatica.

## User Personas
- **Utente principale**: Arasay - gestione finanze personali

## Core Requirements
- Login con username/password (Arasay/bilancio2025)
- Sincronizzazione con Google Sheets (URL incorporato)
- Cancellazione sul foglio SOLO quando l'utente elimina manualmente
- Gestione Entrate/Spese con filtri mese/anno e totale filtrato
- Gestione Risparmi e Obiettivi con barre di progresso
- Gestione Bollette con scadenze
- Gestione Note funzionanti
- Design giallo oro + grigio canna di fucile

## What's Been Implemented (31 Gen 2026)
- ✅ Login con username Arasay + password
- ✅ Dashboard con riepiloghi (entrate, spese, risparmi, saldo)
- ✅ Pagina Entrate con CRUD, filtri mese/anno, totale filtrato
- ✅ Pagina Spese con CRUD, filtri mese/anno, totale filtrato
- ✅ Pagina Risparmio con obiettivi e barre progresso
- ✅ Pagina Budget Annuale con dettaglio mensile
- ✅ Pagina Bollette con gestione scadenze e pagamenti
- ✅ Pagina Note completamente funzionante
- ✅ Pagina Categorie per gestire categorie custom
- ✅ Pagina Export con backup/sync manuale
- ✅ Sincronizzazione automatica Google Sheets ogni 5 minuti
- ✅ Cancellazione su Google Sheets solo manuale
- ✅ Design dark mode con giallo oro (#FFD700) + grigio canna di fucile (#0F1717/#2F4F4F)

## Architecture
- **Frontend**: React + Tailwind + Shadcn UI + Framer Motion
- **Backend**: FastAPI + MongoDB (backup locale)
- **Database primario**: Google Sheets via Apps Script

## Google Sheets URL (incorporato)
```
https://script.google.com/macros/s/AKfycbyfxT0wgdv-SlPpU-9jR9hvcf1sF9WMAEKBqDEr38tvqn3AIDFK_uifIi_Q7Pppbz1fsg/exec
```

## Backlog
- P1: Grafici statistici con Recharts
- P2: Notifiche push per scadenze bollette
- P2: Export in formato Excel/CSV
- P3: Multi-utente support

## Next Tasks
1. Aggiungere grafici per visualizzare andamento mensile
2. Implementare notifiche scadenze bollette
