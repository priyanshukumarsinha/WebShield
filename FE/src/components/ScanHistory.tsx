import React from 'react';
import type { ScanResult } from '../types';
import { formatScoreColor } from '../utils/formatter';

interface ScanHistoryProps {
  scans: ScanResult[];
  onOpen: (scan: ScanResult) => void;
  onClear: () => void;
}

const ScanHistory: React.FC<ScanHistoryProps> = ({ scans, onOpen, onClear }) => {
  if (scans.length === 0) return null;

  return (
    <section aria-label="Recent scans" className="mt-6 border-t border-gray-200 pt-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">Recent scans in this browser</h3>
        <button type="button" onClick={onClear} className="text-sm text-gray-500 hover:text-gray-800">
          Clear
        </button>
      </div>
      <ul className="mt-2 flex flex-wrap gap-2">
        {scans.map((scan) => (
          <li key={scan.id} className="max-w-full">
            <button
              type="button"
              onClick={() => onOpen(scan)}
              title={`Scanned ${new Date(scan.timestamps.scannedAt).toLocaleString()}`}
              className="flex max-w-full items-center gap-2 rounded-full border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50"
            >
              <span className="truncate">{scan.domain}</span>
              <span className={`font-semibold ${formatScoreColor(scan.maliciousScore)}`}>{scan.maliciousScore}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default ScanHistory;
