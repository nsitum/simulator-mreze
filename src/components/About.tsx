function About() {
  return (
    <div className="about-container">
      <h1>O projektu</h1>

      <p>
        Ova aplikacija predstavlja mrežni simulator razvijen kao završni rad.
        Omogućuje korisnicima interaktivno učenje osnovnih koncepata računalnih
        mreža kroz praktičan i vizualan pristup.
      </p>

      <h2>Cilj projekta</h2>
      <p>
        Glavni cilj je pojednostaviti razumijevanje IP adresiranja, subnetiranja
        i komunikacije između uređaja. Umjesto klasičnog učenja napamet,
        korisnik vidi kako mreža funkcionira kroz konkretne primjere i
        vizualizaciju.
      </p>

      <h2>Funkcionalnosti aplikacije</h2>
      <ul>
        <li>IP kalkulator (CIDR podrška)</li>
        <li>Binarni prikaz IP adrese</li>
        <li>Korak-po-korak izračun</li>
        <li>Vizualna mrežna topologija</li>
        <li>Dodavanje PC-a i routera</li>
        <li>Povezivanje uređaja</li>
        <li>Provjera mrežne povezanosti</li>
      </ul>

      <h2>Korištene tehnologije</h2>
      <ul>
        <li>React</li>
        <li>TypeScript</li>
        <li>JavaScript (bitwise operacije)</li>
        <li>HTML i CSS</li>
        <li>SVG za linije i veze</li>
      </ul>

      <h2>Zaključak</h2>
      <p>
        Aplikacija kombinira teoriju i praksu te omogućuje studentima i
        početnicima lakše razumijevanje kompleksnih mrežnih koncepata kroz
        interaktivno sučelje.
      </p>
    </div>
  );
}

export default About;
