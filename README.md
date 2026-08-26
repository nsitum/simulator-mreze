# Mreže simulator (NetSim)

Interaktivna web aplikacija za učenje osnova računalnih mreža. Uključuje IP/CIDR kalkulator, binarni prikaz izračuna korak po korak i vizualni editor mrežne topologije.

## Preduvjeti

- [Node.js](https://nodejs.org/) — preporučuje se aktualna LTS verzija
- npm (dolazi s Node.jsom)
- Git (samo za kloniranje repozitorija)

Provjerite instalaciju:

```bash
node --version
npm --version
git --version
```

## Početno postavljanje i pokretanje

1. Klonirajte repozitorij i otvorite njegov direktorij:

   ```bash
   git clone https://github.com/ddomaz01/mreze-simulator.git
   cd mreze-simulator
   ```

2. Instalirajte ovisnosti. Ovo napravite nakon prvog kloniranja te kad se promijene `package.json` ili `package-lock.json`:

   ```bash
   npm install
   ```

3. Pokrenite razvojni poslužitelj:

   ```bash
   npm run dev
   ```

4. Otvorite adresu koju Vite ispiše u terminalu — uobičajeno je to [http://localhost:5173](http://localhost:5173).

Za zaustavljanje poslužitelja pritisnite `Ctrl + C` u terminalu.

## Dostupne naredbe

| Naredba | Opis |
| --- | --- |
| `npm run dev` | Pokreće razvojni poslužitelj s automatskim osvježavanjem stranice. |
| `npm run build` | Provjerava TypeScript i stvara produkcijsku verziju u direktoriju `dist/`. |
| `npm run preview` | Lokalno prikazuje već izgrađenu produkcijsku verziju; prije toga pokrenite `npm run build`. |
| `npm run lint` | Pokreće ESLint provjeru izvornog koda. |

## Provjera prije objave

```bash
npm run lint
npm run build
```

Ako obje naredbe završe bez greške, produkcijski build je spreman. Datoteke za objavu nalaze se u `dist/`.

## Struktura projekta

```text
src/
├── components/     # UI komponente, IP kalkulator i topologija
├── utils/          # Pomoćne funkcije za IP/CIDR izračune
├── App.tsx         # Rute i glavni sadržaj aplikacije
├── main.tsx        # Ulazna točka React aplikacije
└── index.css       # Globalni stilovi
```

## Tehnologije

- React i TypeScript
- Vite
- React Router
- HTML, CSS i SVG

## Funkcionalnosti

- IP kalkulator s podrškom za CIDR i subnet masku
- Mrežna i broadcast adresa, raspon hostova te wildcard maska
- Binarni prikaz i objašnjenje izračuna korak po korak
- Vizualna mrežna topologija: dodavanje računala i routera, povezivanje uređaja te provjera povezanosti
