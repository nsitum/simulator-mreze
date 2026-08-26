type ResultsProps = {
  networkAddress?: string;
  broadcastAddress?: string;
  firstHost?: string;
  lastHost?: string;
  hostCount?: number;
  subnetMask?: string;
  wildcardMask?: string;
  subnetCount?: string;
  ipClass?: string;
  binaryIp?: string;
  binaryMask?: string;
  binaryNetwork?: string;
  steps?: string[];
};

function Results({
  networkAddress,
  broadcastAddress,
  firstHost,
  lastHost,
  hostCount,
  subnetMask,
  wildcardMask,
  subnetCount,
  ipClass,
  binaryIp,
  binaryMask,
  binaryNetwork,
  steps,
}: ResultsProps) {
  return (
    <div className="results-card">
      <h2>Rezultati</h2>

      <div className="results-grid">
        <div className="result-item">
          <span className="result-label">Network Address</span>
          <span className="result-value">{networkAddress ?? '-'}</span>
        </div>

        <div className="result-item">
          <span className="result-label">Broadcast Address</span>
          <span className="result-value">{broadcastAddress ?? '-'}</span>
        </div>

        <div className="result-item">
          <span className="result-label">Prvi host</span>
          <span className="result-value">{firstHost ?? '-'}</span>
        </div>

        <div className="result-item">
          <span className="result-label">Zadnji host</span>
          <span className="result-value">{lastHost ?? '-'}</span>
        </div>

        <div className="result-item">
          <span className="result-label">Broj hostova</span>
          <span className="result-value">{hostCount ?? '-'}</span>
        </div>

        <div className="result-item">
          <span className="result-label">Subnet maska</span>
          <span className="result-value">{subnetMask ?? '-'}</span>
        </div>

        <div className="result-item">
          <span className="result-label">Wildcard maska</span>
          <span className="result-value">{wildcardMask ?? '-'}</span>
        </div>

        <div className="result-item">
          <span className="result-label">Broj podmreža</span>
          <span className="result-value">{subnetCount ?? '-'}</span>
        </div>

        <div className="result-item">
          <span className="result-label">Klasa IP adrese</span>
          <span className="result-value">{ipClass ?? '-'}</span>
        </div>
      </div>

      {binaryIp && (
        <div className="binary-section">
          <h3>Binarni prikaz</h3>
          <div className="binary-block">
            <span className="binary-label">IP adresa</span>
            <p className="binary-text">{binaryIp}</p>
          </div>
          <div className="binary-block">
            <span className="binary-label">Subnet maska</span>
            <p className="binary-text">{binaryMask ?? '-'}</p>
          </div>
          <div className="binary-block">
            <span className="binary-label">Mrežna adresa</span>
            <p className="binary-text">{binaryNetwork ?? '-'}</p>
          </div>
        </div>
      )}

      {steps && steps.length > 0 && (
        <div className="steps-section">
          <h3>Postupak izračuna</h3>
          <ol>
            {steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

export default Results;
