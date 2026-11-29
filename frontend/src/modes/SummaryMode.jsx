import { useMemo, useState } from 'react';
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import { summarizeDocument } from '../lib/api.js';
import { Panel } from './ui.jsx';

function renderInline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return <span key={index}>{part}</span>;
  });
}

function SummaryMarkdown({ content }) {
  const lines = content.replace(/\r/g, '').split('\n');

  return (
    <div className="summary-markdown">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={index} className="summary-markdown__space" />;

        const heading = trimmed.match(/^#{1,3}\s+(.+)$/);
        if (heading) {
          const level = trimmed.match(/^#+/)[0].length;
          const Tag = level === 1 ? 'h3' : 'h4';
          return <Tag key={index} className={`summary-markdown__heading summary-markdown__heading--${level}`}>{renderInline(heading[1])}</Tag>;
        }

        const bullet = trimmed.match(/^[-*]\s+(.+)$/);
        if (bullet) {
          return <div key={index} className="summary-markdown__item"><span className="summary-markdown__bullet">•</span><span>{renderInline(bullet[1])}</span></div>;
        }

        const numbered = trimmed.match(/^\d+[.)]\s+(.+)$/);
        if (numbered) {
          return <div key={index} className="summary-markdown__item"><span className="summary-markdown__number">{trimmed.match(/^\d+/)[0]}.</span><span>{renderInline(numbered[1])}</span></div>;
        }

        return <p key={index} className="summary-markdown__paragraph">{renderInline(trimmed)}</p>;
      })}
    </div>
  );
}

export default function SummaryMode({ files, toast }) {
  const [selectedId, setSelectedId] = useState(files[0]?.id ?? null);
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const selectedFile = useMemo(() => files.find((file) => file.id === selectedId), [files, selectedId]);
  const options = files.map((file) => ({ label: file.name, value: file.id }));

  const summarize = async () => {
    if (!selectedFile?.blob) {
      toast.current?.show({ severity: 'warn', summary: 'Vyber dokument', detail: 'Najprv vyber dokument na sumarizáciu.' });
      return;
    }
    setLoading(true);
    setSummary('');
    try {
      const response = await summarizeDocument(selectedFile.blob);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Sumarizáciu sa nepodarilo vytvoriť.');
      setSummary(data.summary || 'AI nevrátilo žiadne zhrnutie.');
    } catch (error) {
      toast.current?.show({ severity: 'error', summary: 'Sumarizácia zlyhala', detail: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="m-stack">
      <Panel title="Zhrň svoj materiál" icon="pi pi-sparkles">
        <p className="muted">Vyber jeden nahraný dokument. Text sa spracuje na backende a AI pripraví zrozumiteľné zhrnutie v slovenčine.</p>
        {files.length === 0 ? (
          <div className="demo-note"><i className="pi pi-info-circle" /> Najprv nahraj materiál v dashboarde.</div>
        ) : (
          <>
            <Dropdown value={selectedId} options={options} onChange={(event) => setSelectedId(event.value)} placeholder="Vyber dokument" className="w-full" />
            <div className="m-actions">
              <Button label={loading ? 'Spracovávam…' : 'Vytvoriť sumarizáciu'} icon={loading ? 'pi pi-spin pi-spinner' : 'pi pi-sparkles'} className="btn-primary" loading={loading} onClick={summarize} />
              {selectedFile && <span className="muted"><i className="pi pi-file" /> {selectedFile.name}</span>}
            </div>
          </>
        )}
      </Panel>

      {summary && (
        <Panel title="Výsledná sumarizácia" icon="pi pi-check-circle">
          <SummaryMarkdown content={summary} />
        </Panel>
      )}
    </div>
  );
}
