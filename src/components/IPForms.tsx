import { useState } from 'react';
import type { CalculatorResults } from '../App';
import {
  getDefaultClassfulMask,
  getPossibleSubnetCount,
  getUsableHostRange,
  intToBinary,
  intToIp,
  ipToBinary,
  ipToInt,
  parseSubnetMask,
  validateIP,
} from '../utils/IpUtils';

type IPFormProps = {
  setResults: React.Dispatch<React.SetStateAction<CalculatorResults>>;
};

const emptyResults: CalculatorResults = {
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
  steps: [],
};

function IPForm({ setResults }: IPFormProps) {
  const [ipAddress, setIpAddress] = useState('');
  const [subnetMask, setSubnetMask] = useState('');
  const [error, setError] = useState('');
  const [binaryIp, setBinaryIp] = useState('');

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault();

    if (!validateIP(ipAddress)) {
      setError(
        'Neispravna IP adresa. Molimo unesite adresu u formatu 192.168.1.1.',
      );
      setBinaryIp('');
      setResults(emptyResults);
      return;
    }

    const parsedMask = parseSubnetMask(subnetMask);

    if (!parsedMask) {
      setError(
        'Neispravna subnet maska. Unesite CIDR oblik poput /24 ili decimalni oblik poput 255.255.255.0.',
      );
      setBinaryIp('');
      setResults(emptyResults);
      return;
    }

    setError('');

    const binary = ipToBinary(ipAddress);
    setBinaryIp(binary);

    const { cidr, mask: subnetMaskValue, normalizedMask } = parsedMask;
    const ipInt = ipToInt(ipAddress);
    const network = ipInt & subnetMaskValue;
    const broadcast = network | (~subnetMaskValue >>> 0);
    const wildcard = (~subnetMaskValue >>> 0) >>> 0;
    const { firstHost, lastHost } = getUsableHostRange(network, broadcast, cidr);
    const hosts =
      cidr >= 31 ? Math.pow(2, 32 - cidr) : Math.pow(2, 32 - cidr) - 2;
    const binaryMask = intToBinary(subnetMaskValue);
    const binaryNetwork = intToBinary(network);
    const binaryBroadcast = intToBinary(broadcast);
    const wildcardMask = intToIp(wildcard);
    const subnetCount = getPossibleSubnetCount(ipAddress, cidr);
    const ipClassInfo = getDefaultClassfulMask(ipAddress);

    const steps: string[] = [];

    steps.push(`Unesena IP adresa: ${ipAddress}`);
    steps.push(`Binarni prikaz IP adrese: ${binary}`);
    steps.push(`Unesena subnet maska: ${subnetMask}`);
    steps.push(`CIDR zapis maske: /${cidr}`);
    steps.push(`Subnet maska (decimalno): ${normalizedMask}`);
    steps.push(`Subnet maska (binarno): ${binaryMask}`);
    steps.push(`IP kao 32-bitni broj: ${ipInt}`);
    steps.push(`Mrežna adresa = IP AND maska -> ${intToIp(network)}`);
    steps.push(`Mrežna adresa (binarno): ${binaryNetwork}`);
    steps.push(`Broadcast adresa = network OR NOT maska -> ${intToIp(broadcast)}`);
    steps.push(`Broadcast adresa (binarno): ${binaryBroadcast}`);
    steps.push(`Wildcard maska = NOT maska -> ${wildcardMask}`);
    steps.push(`Raspon hostova: ${firstHost} - ${lastHost}`);
    steps.push(
      cidr >= 31
        ? `Broj dostupnih adresa za /${cidr} = 2^(32-${cidr}) = ${hosts}`
        : `Broj hostova = 2^(32-${cidr}) - 2 = ${hosts}`,
    );
    steps.push(`Broj mogućih podmreža: ${subnetCount}`);

    setResults({
      networkAddress: intToIp(network),
      broadcastAddress: intToIp(broadcast),
      firstHost,
      lastHost,
      hostCount: hosts,
      subnetMask: `${normalizedMask} (/${cidr})`,
      wildcardMask,
      subnetCount,
      ipClass: ipClassInfo.label,
      binaryIp: binary,
      binaryMask,
      binaryNetwork,
      steps: [
        ...steps,
        '--- BITWISE AND OPERACIJA ---',
        `IP:       ${binary}`,
        `MASKA:    ${binaryMask}`,
        `REZULTAT: ${binaryNetwork}`,
      ],
    });
  };

  return (
    <>
      <form onSubmit={handleSubmit}>
        <div>
          <label>IP adresa:</label>
          <br />
          <input
            type="text"
            placeholder="npr. 192.168.1.1"
            value={ipAddress}
            onChange={(e) => setIpAddress(e.target.value)}
          />
        </div>

        <div>
          <label>Subnet maska:</label>
          <br />
          <input
            type="text"
            placeholder="npr. 255.255.255.0 ili /24"
            value={subnetMask}
            onChange={(e) => setSubnetMask(e.target.value)}
          />
        </div>

        <button type="submit">Izračunaj</button>
      </form>

      {error && <p style={{ color: 'red', marginTop: '10px' }}>{error}</p>}

      {binaryIp && (
        <div style={{ marginTop: '15px' }}>
          <strong>Binarni zapis IP adrese:</strong>
          <p>{binaryIp}</p>
        </div>
      )}
    </>
  );
}

export default IPForm;
