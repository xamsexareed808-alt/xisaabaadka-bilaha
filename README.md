# Xisaabaadka Bilaha · Ma'ahad al-Sunna

Bogga warbixinta lacagta (biilasha fasallada iyo xisaab-xidhka bisha).
Xogta waa la qariyay (AES-256, password). Bogga waxaa lagu furaa password-ka oo keliya.

## Sida xogtu u timaado

1. Xogta waxaa lagu qoraa Google Sheet-ka (tab-yada Fasallada, Biilasha, Xisaabxidh Usbuuc, Xisaabxidh Bisha).
2. GitHub Action-ka (`.github/workflows/update.yml`) maalin kasta wuxuu akhriyaa sheet-ka,
   wuxuu hubiyaa xisaabta, wuxuu qufulaa bogga, kadibna wuxuu cusboonaysiiyaa `index.html`.
3. Si gacanta ah: Actions → "Cusboonaysii xogta" → Run workflow.

Siraha (Settings → Secrets and variables → Actions):

- `SHEET_PUB_URL`: link-ga "Publish to web" ee sheet-ka.
- `SITE_PASSWORD`: password-ka bogga.

Repo-gan kuma jiro xog cad: `src/` waa qaabka bogga oo keliya, `index.html` waa nuqulka la qufulay.

## Nidaamka labada qaybood (`nidaam/`)

Bog gaar ah oo qof kastaa ku galo email iyo password (Supabase). Kan kore (`index.html`) waxba kama beddelin.

- `nidaam/`: bogga. Xog kuma jirto; furaha ku jira waa kan dadweynaha.
- `supabase/migrations/`: jadwallada iyo xuquuqda (RLS): milkiiluhu labada qaybood, qasnajigu qaybtiisa oo keliya.
- `supabase/functions/dadka/`: samaynta iyo ka saarista akoonnada.
