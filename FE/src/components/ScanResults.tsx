import React from 'react';
import { riskOf } from '../utils/risk';
import type { ScanResult, Recommendation } from '../types';
import MaliciousScore from './results/MaliciousScore';
import ContributionsTable from './results/ContributionsTable';
import WhoisInfo from './results/WhoisInfo';
import DnsInfo from './results/DnsInfo';
import TlsInfo from './results/TlsInfo';
import HeadersInfo from './results/HeadersInfo';
import NetworkInfo from './results/NetworkInfo';
import ThreatFeedsInfo from './results/ThreatFeedsInfo';
import HeuristicsInfo from './results/HeuristicsInfo';
import VirusTotalInfo from './results/VirusTotalInfo';
import TrancoRankInfo from './results/TrancoRankInfo';
import TimestampInfo from './results/TimestampInfo';
import Recommendations from './results/Recommendations';

interface ScanResultsProps {
  result: ScanResult;
  recommendations: Recommendation[];
}

// A check that failed has no figures. Showing its empty ones would look like a good result.
const Card: React.FC<{ title: string; error?: string; children: React.ReactNode }> = ({ title, error, children }) => {
  if (!error) return <>{children}</>;
  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
      <h2 className="text-xl font-semibold text-gray-800 mb-4">{title}</h2>
      <p className="font-medium text-gray-700">Could not check</p>
      <p className="mt-1 break-words text-sm text-gray-500">{error}</p>
    </div>
  );
};

const ScanResults: React.FC<ScanResultsProps> = ({ result, recommendations }) => {
  const notChecked = result.notChecked ?? [];

  return (
    <div className="w-full mb-8">
      {notChecked.length > 0 && (
        <div className="mb-6 bg-amber-50 border-l-4 border-amber-400 p-4 text-sm text-amber-800">
          <p className="font-semibold">
            {notChecked.length > 5
              ? 'Too many checks could not run, so do not rely on this score.'
              : 'Some checks could not run, so the score may be too low.'}
          </p>
          <p className="mt-1">Not checked: {notChecked.join(', ')}</p>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="lg:col-span-2">
          <MaliciousScore score={result.maliciousScore} risk={riskOf(result)} />
        </div>
        
        <div className="lg:col-span-2">
          <ContributionsTable contributions={result.contributions} />
        </div>
        
        <Card title="WHOIS Information" error={result.whois.error}>
          <WhoisInfo whois={result.whois} />
        </Card>
        <Card title="DNS Records" error={result.dns.error}>
          <DnsInfo dns={result.dns} />
        </Card>
        
        <Card title="Certificate" error={result.tls.error}>
          <TlsInfo tls={result.tls} />
        </Card>
        <Card title="Security Headers" error={result.headers.error}>
          <HeadersInfo headers={result.headers} />
        </Card>
        
        <Card title="Server Address" error={result.network.error}>
          <NetworkInfo network={result.network} />
        </Card>
        <ThreatFeedsInfo threatFeeds={result.threatFeeds} />
        
        <Card title="Page Content" error={result.heuristics.error}>
          <HeuristicsInfo heuristics={result.heuristics} />
        </Card>
        <Card title="VirusTotal" error={result.virusTotal.error}>
          <VirusTotalInfo virusTotal={result.virusTotal} />
        </Card>
        
        <Card title="Domain Reputation" error={result.trancoRank.error}>
          <TrancoRankInfo trancoRank={result.trancoRank} />
        </Card>
        <TimestampInfo timestamps={result.timestamps} />
        
        <div className="lg:col-span-2">
          <Recommendations recommendations={recommendations} />
        </div>
      </div>
    </div>
  );
};

export default ScanResults;