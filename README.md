# UNIFY — sjednocený vývojový projekt

Tento repozitář spojuje existující Android LIVE starter, Node.js backend a webový prototyp BUCH Nekonečno do jednoho zdrojového projektu. Je to vývojový základ, nikoli hotová produkční sociální síť.

## Struktura
- `android/` — nativní Kotlin/Jetpack Compose aplikace; přihlášení/registrace přes API, seznam LIVE, založení LIVE, token endpoint a připojení LiveKit.
- `backend/` — Express API, SQLite, bcrypt/JWT, účty, LIVE místnosti, LiveKit tokeny a komentáře k LIVE.
- `web/` — samostatný webový prototyp BUCH Nekonečno (React/Vite).
- `docs/reference/` — dřívější mobilní API a datové schéma vírové/komunitní části pro další integraci.

## Android APK přes GitHub Actions
1. Nahraj obsah tohoto adresáře do kořene repozitáře GitHub (včetně `.github`).
2. Otevři Actions → Build UNIFY Android APK → Run workflow.
3. Po úspěchu stáhni artifact `UNIFY-APK`; uvnitř je `app-debug.apk`.

## Backend
Vyžaduje Node.js 20+. V `backend` vytvoř `.env` podle `.env.example`, nastav `JWT_SECRET` (min. 32 znaků) a spusť:

```bash
npm install
npm run dev
```

Pro skutečné LIVE nastav také `LIVEKIT_URL`, `LIVEKIT_API_KEY` a `LIVEKIT_API_SECRET`. Tajné klíče patří pouze na server, nikdy do APK. Telefon musí mít dosažitelnou HTTPS adresu backendu; výchozí `10.0.2.2` funguje pouze pro Android emulátor.

## Stav funkcí — poctivé označení
- Implementováno v backendu: registrace, přihlášení, JWT, vytvoření/výpis/ukončení LIVE, vydání LiveKit tokenu, komentáře k LIVE.
- Implementováno v Android starteru: přihlašovací a registrační formulář, založení LIVE, načtení seznamu LIVE, připojení hostitele/diváka k LiveKit SDK.
- Web: existující vizuální/prototypová část BUCH Nekonečno; není automaticky napojená na stejnou databázi.
- Nehotové/neověřené: vykreslení vzdáleného video tracku v Android UI, realtime WebSocket chat, nahrávání a ukládání videí, feed příspěvků, follow/like, soukromé zprávy, platby/mince/dárky, produkční moderace, e-mailové ověření, reset hesla, nasazení backendu a bezpečnostní/zátěžové testy.

APK sestavené workflow je debug build pro testování, ne podepsané produkční vydání Google Play. Před veřejným spuštěním je nutné dokončit a otestovat uvedené funkce.
