import { useEffect, useRef, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import DomainScanForm from './components/DomainScanForm';
import ScanResults from './components/ScanResults';
import ScanHistory from './components/ScanHistory';
import ShareReport from './components/ShareReport';
import type { ScanResult } from './types';
import { openReport, scanSite } from './utils/api';
import { addToHistory, clearHistory, readHistory } from './utils/history';
import { generateRecommendations } from './utils/recommendationGenerator';

function App() {
  const [scanning, setScanning] = useState('');
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [isShared, setIsShared] = useState(false);
  const [history, setHistory] = useState<ScanResult[]>(() => readHistory(localStorage));
  const [error, setError] = useState<string | null>(null);

  // Shows one result at a time, and drops an answer that arrives after a newer request
  const latest = useRef(0);
  const show = async (name: string, load: () => Promise<ScanResult>, shared = false) => {
    const request = ++latest.current;
    setScanning(name);
    setError(null);
    setScanResult(null);
    setIsShared(shared);
    try {
      const result = await load();
      if (request !== latest.current) return;
      setScanResult(result);
      if (!shared) setHistory(addToHistory(localStorage, result));
    } catch (err) {
      if (request === latest.current) setError((err as Error).message);
    } finally {
      if (request === latest.current) setScanning('');
    }
  };

  // A shared link opens the saved report, not a new scan
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('report');
    if (id) show('the shared report', () => openReport(id), true);
  }, []);

  // Leaves the shared address behind, so the page matches what is on screen
  const forgetLink = () => window.history.replaceState(null, '', window.location.pathname);

  const handleScan = (domain: string) => {
    forgetLink();
    show(domain, () => scanSite(domain));
  };

  const handleOpen = (scan: ScanResult) => {
    forgetLink();
    latest.current++;
    setScanning('');
    setError(null);
    setIsShared(false);
    setScanResult(scan);
  };

  const isLoading = scanning !== '';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="py-8 bg-gradient-to-r from-blue-600 to-indigo-700 shadow-md">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center">
            <ShieldAlert className="h-10 w-10 text-white mr-3" />
            <h1 className="text-4xl font-bold text-white">WebShield</h1>
          </div>
          <p className="text-center text-blue-100 mt-2">
            See how risky a website looks, and why, before you trust it
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-5xl mx-auto">
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Domain Security Scanner</h2>
            <DomainScanForm onSubmit={handleScan} isLoading={isLoading} />
            
            {error && (
              <div className="mt-4 bg-red-50 border-l-4 border-red-400 p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                </div>
              </div>
            )}
            <ScanHistory scans={history} onOpen={handleOpen} onClear={() => setHistory(clearHistory(localStorage))} />
          </div>

          {isLoading && (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
              <span className="ml-4 text-lg text-gray-600">{isShared ? `Opening ${scanning}...` : `Scanning ${scanning}...`}</span>
            </div>
          )}

          {!isLoading && scanResult && (
            <div className="mb-8">
              <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-2 break-words">
                  Results for: <span className="text-blue-600">{scanResult.domain}</span>
                </h2>
                <p className="text-gray-600">
                  Scanned at: {new Date(scanResult.timestamps.scannedAt).toLocaleString()}
                  {isShared && '. This is a saved report, so scan the site again for its present state.'}
                </p>
                {scanResult.hostedOn && (
                  <p className="mt-2 text-sm text-amber-800">
                    Anyone can get an address on {scanResult.hostedOn}, so a well-known ending says nothing about who runs this site.
                  </p>
                )}
                {!isShared && <ShareReport key={scanResult.id} id={scanResult.id} />}
              </div>
              
              <ScanResults 
                result={scanResult} 
                recommendations={generateRecommendations(scanResult.contributions)}
              />
            </div>
          )}
        </div>
      </div>
      
      <footer className="mt-auto py-6 bg-gray-800 text-white">
        <div className="container mx-auto px-4">
          <p className="text-center text-gray-400 text-sm">
            WebShield &copy; {new Date().getFullYear()}. Made by Priyanshu Kumar Sinha, Sneha, Vishrutha and Adithi
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;