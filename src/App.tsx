import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Layout from './components/Layout';
import IPForm from './components/IPForms';
import Results from './components/Results';
import Topology from './components/Topology';
import About from './components/About';

export type CalculatorResults = {
  networkAddress: string;
  broadcastAddress: string;
  firstHost: string;
  lastHost: string;
  hostCount: number;
  subnetMask: string;
  wildcardMask: string;
  subnetCount: string;
  ipClass: string;
  binaryIp: string;
  binaryMask: string;
  binaryNetwork: string;
  steps: string[];
};

function Home() {
  const location = useLocation();
  const [results, setResults] = useState<CalculatorResults>({
    networkAddress: '',
    broadcastAddress: '',
    firstHost: '',
    lastHost: '',
    hostCount: 0,
    subnetMask: '',
    wildcardMask: '',
    subnetCount: '',
    ipClass: '',
    binaryIp: '',
    binaryMask: '',
    binaryNetwork: '',
    steps: [] as string[],
  });

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const sectionId = location.hash.replace('#', '');
    const element = document.getElementById(sectionId);

    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  return (
    <>
      <section id="ip-section" className="section">
        <div className="card">
          <h2>IP Kalkulator</h2>
          <div className="quick-help">
            <h3>Kratke upute</h3>
            <p>
              Unesite IP adresu i subnet masku u obliku `255.255.255.0` ili
              `/24`, zatim kliknite na izračun.
            </p>
            <p>
              Aplikacija prikazuje mrežnu adresu, broadcast, raspon hostova,
              broj podmreža i binarni prikaz izračuna korak po korak.
            </p>
          </div>
          <IPForm setResults={setResults} />
        </div>

        <Results
          networkAddress={results.networkAddress}
          broadcastAddress={results.broadcastAddress}
          firstHost={results.firstHost}
          lastHost={results.lastHost}
          hostCount={results.hostCount}
          subnetMask={results.subnetMask}
          wildcardMask={results.wildcardMask}
          subnetCount={results.subnetCount}
          ipClass={results.ipClass}
          binaryIp={results.binaryIp}
          binaryMask={results.binaryMask}
          binaryNetwork={results.binaryNetwork}
          steps={results.steps}
        />
      </section>

      <section id="topology-section" className="section">
        <Topology />
      </section>
    </>
  );
}

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
