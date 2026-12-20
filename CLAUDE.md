# Project Wordcraft — TOEIC vocabulary web app

Wordcraft is a static, offline-capable PWA for TOEIC vocabulary study (26,669 entries, English + Traditional Chinese).
Source was copied on 2026-12-20 from the original ChatGPT-hosted build at
https://wordcraft-toeic-companion.edc026588.chatgpt.site/ (that copy cannot be edited from here; this folder is now the working copy).

## Communication
- Reply to Edward in Traditional Chinese (Taiwan conventions); keep code, identifiers and commit messages in English.

## Run locally
`fetch('./dictionary.json')` does not work from file://, so serve the folder:
    python3 -m http.server 8000   # then open http://localhost:8000
After changing cached files, bump `CACHE` in sw.js (currently `wordcraft-offline-v21`) or the service worker will keep serving old copies.

## Files
- index.html — shell; loads styles.css and app.js (defer)
- app.js — whole app in one IIFE, no build step, no dependencies. State object -> render() rebuilds #app via template strings; event delegation via data-action attributes.
  Sections: study, saved, history, library, progress, settings.
- styles.css — DM Sans / DM Serif Display, green palette (--green #194e40, --gold #c58d57); breakpoints at 799px (mobile bottom nav), tablet rules at 700–1366px.
- dictionary.json — array of words, one word per line (≈15.8 MB, do not read it whole; use python/jq, or grep for a term).
- tools/ — dictionary rebuild from TOEIC_Dictionary.docx (one 3-column table: Term | Definition & Meaning | Example):
    unzip the docx, then `python3 -I tools/docx_rows.py word/document.xml rows.jsonl`
    and `python3 -I tools/docx_to_dictionary.py rows.jsonl dictionary.json new.json` (reuses ids of unchanged terms so progress survives).
- fonts/ — self-hosted DM Sans (variable 400–700) and DM Serif Display woff2, latin + latin-ext subsets; no external requests.
- sw.js — cache-first-on-failure service worker; manifest.webmanifest, icon.png, logo.png.

## Data model
Word: { id (20-char hex), term, pronunciation (KK-style IPA in [..]), senses: [ { id, pronunciation, label, partOfSpeech, definitionEN, meaningZH, synonyms[], exampleEN, exampleZH } ] }
partOfSpeech codes map to labels in the POS table at the top of app.js (n.c., n.u., v.t., v.i., adj., adv., phr., idm., …).

Progress lives in IndexedDB db "wordcraft", store "data", keys "progress" and "settings" (per browser origin, no sync).
progress = { schemaVersion:1, words:{ [id]: {status:'new'|'learning'|'known', bookmarked, reviewCount, intervalDays, lastReviewed, nextReview} }, dailyReviews:{ 'YYYY-MM-DD': n }, history:[{id, wordID, date, action}] (max 5000) }
Renamed terms: ID_ALIASES in app.js maps old word IDs to new ones; migrateRenamedWords() in boot() merges their progress/history (source list: tools/renamed_terms_2026-12-20.json). Add to it whenever a dictionary rebuild renames terms.
Review rule: "I know this" doubles intervalDays (1..90); "Keep learning" resets to 0 and re-queues in 10 minutes.

## Conventions
- Keep it dependency-free and build-free unless Edward asks otherwise.
- Escape all dictionary text through esc() before inserting into HTML.
- Never change the progress schema without a migration in boot() (schemaVersion check).
