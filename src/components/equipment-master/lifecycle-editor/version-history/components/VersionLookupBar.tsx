// =============================================================================
// VersionLookupBar — Story #1F AC2
// Look up a specific historical version by version_number.
// =============================================================================
import React, { useState } from 'react';
import type { LifecycleTemplateVersion } from '../types';
import './VersionLookupBar.scss';

export interface VersionLookupBarProps {
  versions: LifecycleTemplateVersion[];
  selectedId: string | null;
  onJump: (v: LifecycleTemplateVersion) => void;
}

export default function VersionLookupBar({
  versions,
  selectedId,
  onJump,
}: VersionLookupBarProps): React.ReactElement {
  const [value, setValue] = useState<string>('');
  const [error, setError] = useState<string>('');

  const submit = (e: React.FormEvent): void => {
    e.preventDefault();
    const v = value.trim();
    if (!v) { setError('Enter a version number.'); return; }
    const n = parseInt(v.replace(/^v/i, ''), 10);
    if (!Number.isFinite(n)) { setError('Version number must be an integer.'); return; }
    const match = versions.find((x) => x.version_number === n);
    if (!match) {
      setError('No version matches that number.');
      return;
    }
    setError('');
    onJump(match);
  };

  return (
    <form className="vh-lookup" onSubmit={submit}>
      <input
        className="lf-input"
        placeholder="e.g. 3  or  v3"
        value={value}
        onChange={(e) => { setValue(e.target.value); setError(''); }}
        aria-label="Version number"
      />
      <button type="submit" className="lf-btn lf-btn--primary lf-btn--sm">
        Jump to version
      </button>
      <div className={`vh-lookup__hint ${error ? 'vh-lookup__hint--error' : ''}`}>
        {error}
      </div>
    </form>
  );
}
