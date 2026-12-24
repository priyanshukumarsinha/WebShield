export interface ScanResult {
  id: string;
  domain: string;
  hostedOn: string | null;
  maliciousScore: number;
  contributions: Contribution[];
  notChecked: string[];
  whois: Whois;
  dns: Dns;
  tls: Tls;
  headers: Headers;
  network: Network;
  threatFeeds: ThreatFeeds;
  heuristics: Heuristics;
  virusTotal: VirusTotal;
  trancoRank: TrancoRank;
  timestamps: Timestamps;
}

// Set when a check could not run, with the reason
interface Check {
  error?: string;
}

export interface Contribution {
  feature: string;
  description: string;
  weight: number;
}

export interface Whois extends Check {
  registrar: string | null;
  creationDate: string | null;
  updatedDate: string | null;
  expirationDate: string | null;
  nameServers: string[];
  status: string[];
  ageDays: number | null;
}

export interface Dns extends Check {
  usingCloudflareNS: boolean;
  mxRecords: MxRecord[];
  spfRecord: string;
  dmarcRecord: string | null;
}

export interface MxRecord {
  exchange: string;
  priority: number;
}

export interface Tls extends Check {
  issuer: string;
  validFrom: string;
  validTo: string;
  daysToExpiry: number;
  trusted: boolean | null;
  tlsVersion: string;
  ciphers: string[];
}

export interface Headers extends Check {
  server: string | null;
  cfRay: string | null;
  hsts: boolean;
  csp: boolean;
  xFrameOptions: boolean;
  statusCode: number;
}

export interface Network extends Check {
  ipAddress: string;
  asn: string;
  asName: string;
  country: string;
  rblBlacklisted: boolean | null;
}

export interface ThreatFeeds {
  phishTank: boolean;
  openPhish: boolean | null;
  urlHaus: boolean | null;
}

export interface Heuristics extends Check {
  servedOverHttps: boolean | null;
  jsObfuscationScore: number;
  redirectChainLength: number;
  externalFormDestinations: number;
}

export interface VirusTotal extends Check {
  enginesFlagged: number;
  engines: string[];
}

export interface TrancoRank extends Check {
  rank: number;
  trustworthy: boolean;
}

export interface Timestamps {
  scannedAt: string;
}

export interface Recommendation {
  issue: string;
  action: string;
}