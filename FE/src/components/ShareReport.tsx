import React, { useState } from 'react';
import { Link2 } from 'lucide-react';
import { shareReport } from '../utils/api';

// Creates a link that opens this exact report for 30 days
const ShareReport: React.FC<{ id: string }> = ({ id }) => {
  const [link, setLink] = useState('');
  const [message, setMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleShare = async () => {
    setIsSaving(true);
    setMessage('');
    try {
      const address = await shareReport(id);
      setLink(address);
      await navigator.clipboard.writeText(address).then(
        () => setMessage('Link copied. It works for 30 days.'),
        () => setMessage('Copy the link below. It works for 30 days.')
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The link could not be made.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={handleShare}
        disabled={isSaving}
        className="flex items-center rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
      >
        <Link2 className="mr-2 h-4 w-4" />
        {isSaving ? 'Making the link...' : 'Share this report'}
      </button>
      <p role="status" className="mt-2 text-sm text-gray-600">{message}</p>
      {link && (
        <input
          readOnly
          value={link}
          aria-label="Report link"
          onFocus={(e) => e.target.select()}
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-700"
        />
      )}
    </div>
  );
};

export default ShareReport;
