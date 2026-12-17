import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import Button from './Button';

interface CopyDownloadProps {
  text: string;
  filename: string;
}

export default function CopyDownload({ text, filename }: CopyDownloadProps) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const download = () => {
    const blob = new Blob([text], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex items-center gap-2">
      <Button variant="secondary" size="sm" onClick={copy}>
        {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
        {copied ? 'Copied' : 'Copy'}
      </Button>
      <Button variant="secondary" size="sm" onClick={download}>
        <Download className="h-4 w-4" />
        Download
      </Button>
    </div>
  );
}
