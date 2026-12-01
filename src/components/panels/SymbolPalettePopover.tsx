import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Upload, X } from 'lucide-react';
import {
  BUILT_IN_ICONS,
  resolveBuiltInIcon,
  type IconCategory,
} from '../../assets/fantasyIcons';
import type { MapAsset } from '../../model/schema';

interface SymbolPalettePopoverProps {
  selectedKey: string;
  customAssets: MapAsset[];
  onSelect: (key: string) => void;
  onUploadCustom: (file: File) => Promise<void>;
  onClose: () => void;
  title?: string;
  className?: string;
  style?: React.CSSProperties;
}

const CATEGORIES: IconCategory[] = [
  'Markers',
  'Settlements',
  'Terrain & Hazards',
];

export function SymbolPalettePopover({
  selectedKey,
  customAssets,
  onSelect,
  onUploadCustom,
  onClose,
  title = 'Symbols & Icons',
  className = '',
  style,
}: SymbolPalettePopoverProps) {
  const [query, setQuery] = useState('');
  const uploadInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const normalizedQuery = query.trim().toLowerCase();
  const activeKeyNormalized = resolveBuiltInIcon(selectedKey).key;

  const groupedIcons = useMemo(() => {
    return CATEGORIES.map((category) => {
      const items = BUILT_IN_ICONS.filter((ic) => {
        if (ic.category !== category) return false;
        if (!normalizedQuery) return true;
        return (
          ic.label.toLowerCase().includes(normalizedQuery) ||
          ic.key.toLowerCase().includes(normalizedQuery) ||
          ic.category.toLowerCase().includes(normalizedQuery)
        );
      });
      return { category, items };
    }).filter((group) => group.items.length > 0);
  }, [normalizedQuery]);

  const filteredCustom = useMemo(() => {
    if (!normalizedQuery) return customAssets;
    return customAssets.filter((a) =>
      a.name.toLowerCase().includes(normalizedQuery),
    );
  }, [customAssets, normalizedQuery]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await onUploadCustom(file);
  };

  return (
    <div
      className={`symbol-palette-popover ${className}`}
      style={style}
      role="dialog"
      aria-label={title}
    >
      <div className="symbol-palette-header">
        <span style={{ fontWeight: 700, fontSize: '0.94rem' }}>{title}</span>
        <button
          type="button"
          className="btn btn-ghost btn-compact"
          aria-label="Close symbol palette"
          onClick={onClose}
        >
          <X size={16} />
        </button>
      </div>

      <div className="symbol-palette-search">
        <Search size={15} color="var(--ink-muted)" aria-hidden="true" />
        <input
          type="text"
          aria-label="Filter symbols"
          placeholder="Filter symbols…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="symbol-palette-scroll">
        {groupedIcons.map(({ category, items }) => (
          <div key={category} style={{ marginBottom: '0.75rem' }}>
            <div className="symbol-palette-section-title">{category}</div>
            <div className="symbol-palette-grid">
              {items.map((ic) => {
                const IconComp = ic.component;
                const isSelected =
                  !selectedKey.startsWith('asset:') &&
                  (selectedKey === ic.key || activeKeyNormalized === ic.key);
                return (
                  <button
                    key={ic.key}
                    type="button"
                    className="icon-choice-btn"
                    aria-pressed={isSelected}
                    onClick={() => onSelect(ic.key)}
                  >
                    <IconComp size={21} strokeWidth={1.9} />
                    <span style={{ fontSize: '0.8rem', lineHeight: 1.15 }}>
                      {ic.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {filteredCustom.length > 0 && (
          <div style={{ marginBottom: '0.5rem' }}>
            <div className="symbol-palette-section-title">Custom Uploads</div>
            <div className="symbol-palette-grid">
              {filteredCustom.map((asset) => {
                const key = `asset:${asset.id}`;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    className="icon-choice-btn"
                    aria-pressed={selectedKey === key}
                    onClick={() => onSelect(key)}
                  >
                    <img
                      src={asset.dataUrl}
                      alt={asset.name}
                      style={{ width: 22, height: 22, objectFit: 'contain' }}
                    />
                    <span style={{ fontSize: '0.8rem', lineHeight: 1.15 }}>
                      {asset.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {groupedIcons.length === 0 && filteredCustom.length === 0 && (
          <p style={{ color: 'var(--ink-muted)', margin: '0.5rem 0', textAlign: 'center' }}>
            No matching symbols.
          </p>
        )}
      </div>

      <div className="symbol-palette-footer">
        <input
          ref={uploadInputRef}
          type="file"
          accept="image/svg+xml,image/png,image/jpeg"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
        <button
          type="button"
          className="btn btn-compact"
          style={{ width: '100%' }}
          onClick={() => uploadInputRef.current?.click()}
        >
          <Upload size={15} />
          Upload Custom SVG / PNG…
        </button>
      </div>
    </div>
  );
}
