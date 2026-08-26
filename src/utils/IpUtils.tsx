export type ParsedSubnetMask = {
  cidr: number;
  mask: number;
  normalizedMask: string;
};

export function validateIP(ip: string): boolean {
  const parts = ip.split('.');

  if (parts.length !== 4) {
    return false;
  }

  for (const part of parts) {
    if (part.trim() === '') {
      return false;
    }

    const num = Number(part);

    if (!Number.isInteger(num) || num < 0 || num > 255) {
      return false;
    }
  }

  return true;
}

export function parseIP(ip: string): number[] {
  return ip.split('.').map(Number);
}

export function octetToBinary(octet: number): string {
  return octet.toString(2).padStart(8, '0');
}

export function ipToBinary(ip: string): string {
  const octets = parseIP(ip);

  return octets.map(octetToBinary).join('.');
}

export function maskIntToIp(mask: number): string {
  return intToIp(mask);
}

export function intToIp(num: number): string {
  return [
    (num >>> 24) & 255,
    (num >>> 16) & 255,
    (num >>> 8) & 255,
    num & 255,
  ].join('.');
}

export function ipToInt(ip: string): number {
  const [a, b, c, d] = parseIP(ip);

  return (((a << 24) >>> 0) |
    ((b << 16) >>> 0) |
    ((c << 8) >>> 0) |
    d) >>> 0;
}

export function intToBinary(num: number): string {
  return [
    (num >>> 24).toString(2).padStart(8, '0'),
    ((num >>> 16) & 255).toString(2).padStart(8, '0'),
    ((num >>> 8) & 255).toString(2).padStart(8, '0'),
    (num & 255).toString(2).padStart(8, '0'),
  ].join('.');
}

export function cidrToMaskInt(cidr: number): number {
  return cidr === 0 ? 0 : (~0 << (32 - cidr)) >>> 0;
}

export function parseSubnetMask(maskInput: string): ParsedSubnetMask | null {
  const trimmedMask = maskInput.trim();

  if (!trimmedMask) {
    return null;
  }

  if (trimmedMask.startsWith('/')) {
    const cidr = Number(trimmedMask.slice(1));

    if (!Number.isInteger(cidr) || cidr < 0 || cidr > 32) {
      return null;
    }

    const mask = cidrToMaskInt(cidr);

    return {
      cidr,
      mask,
      normalizedMask: maskIntToIp(mask),
    };
  }

  if (!validateIP(trimmedMask)) {
    return null;
  }

  const mask = ipToInt(trimmedMask);
  const invertedMask = (~mask) >>> 0;

  // Valjana subnet maska ima samo niz jedinica pa niz nula.
  if ((invertedMask & (invertedMask + 1)) !== 0) {
    return null;
  }

  const cidr = mask === 0 ? 0 : 32 - Math.log2(invertedMask + 1);

  if (!Number.isInteger(cidr) || cidr < 0 || cidr > 32) {
    return null;
  }

  return {
    cidr,
    mask,
    normalizedMask: trimmedMask,
  };
}

export function getDefaultClassfulMask(ip: string): {
  label: string;
  cidr: number | null;
} {
  const firstOctet = parseIP(ip)[0];

  if (firstOctet >= 1 && firstOctet <= 126) {
    return { label: 'A', cidr: 8 };
  }

  if (firstOctet === 127) {
    return { label: 'Loopback', cidr: null };
  }

  if (firstOctet >= 128 && firstOctet <= 191) {
    return { label: 'B', cidr: 16 };
  }

  if (firstOctet >= 192 && firstOctet <= 223) {
    return { label: 'C', cidr: 24 };
  }

  if (firstOctet >= 224 && firstOctet <= 239) {
    return { label: 'D', cidr: null };
  }

  return { label: 'E', cidr: null };
}

export function getUsableHostRange(network: number, broadcast: number, cidr: number) {
  if (cidr === 32) {
    const address = intToIp(network);

    return {
      firstHost: address,
      lastHost: address,
    };
  }

  if (cidr === 31) {
    return {
      firstHost: intToIp(network),
      lastHost: intToIp(broadcast),
    };
  }

  return {
    firstHost: intToIp(network + 1),
    lastHost: intToIp(broadcast - 1),
  };
}

export function getPossibleSubnetCount(ip: string, cidr: number): string {
  const { cidr: defaultCidr, label } = getDefaultClassfulMask(ip);

  if (defaultCidr === null) {
    return `Nije primjenjivo za klasu ${label}`;
  }

  if (cidr < defaultCidr) {
    return '0 (maska je šira od zadane klasne mreže)';
  }

  return String(2 ** (cidr - defaultCidr));
}
