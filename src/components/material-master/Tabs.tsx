'use client';

import * as React from 'react';
import './Tabs.scss';

export type TabDef = {
  id: string;
  label: React.ReactNode;
  count?: number | string;
  disabled?: boolean;
};

export default function Tabs({
  tabs,
  activeId,
  onChange,
}: {
  tabs: TabDef[];
  activeId: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="bo-tabs" role="tablist">
      {tabs.map((t) => {
        const active = t.id === activeId;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={t.disabled}
            className={`bo-tab${active ? ' is-active' : ''}${t.disabled ? ' is-disabled' : ''}`}
            onClick={() => !t.disabled && onChange(t.id)}
          >
            <span>{t.label}</span>
            {t.count !== undefined && <span className="bo-tab__count">{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
