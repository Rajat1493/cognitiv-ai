'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import type React from 'react';
import { useTranslations } from 'next-intl';
import styles from '@/styles/components/form/FormColorPicker.module.scss';

function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
  const i = Math.floor(h / 60) % 6;
  const f = h / 60 - Math.floor(h / 60);
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  const table = [
    [v, t, p],
    [q, v, p],
    [p, v, t],
    [p, q, v],
    [t, p, v],
    [v, p, q],
  ];
  const [rv, gv, bv] = table[i];
  return { r: Math.round(rv * 255), g: Math.round(gv * 255), b: Math.round(bv * 255) };
}

function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === rn) h = ((gn - bn) / delta + 6) % 6;
    else if (max === gn) h = (bn - rn) / delta + 2;
    else h = (rn - gn) / delta + 4;
    h *= 60;
  }
  const s = max === 0 ? 0 : delta / max;
  return { h, s, v: max };
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function parseValue(val?: string): { r: number; g: number; b: number; opacity: number } {
  if (!val) return { r: 0, g: 0, b: 0, opacity: 100 };
  const rgba = val.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\s*\)/);
  if (rgba) {
    const a = rgba[4] !== undefined ? parseFloat(rgba[4]) : 1;
    return {
      r: Number(rgba[1]),
      g: Number(rgba[2]),
      b: Number(rgba[3]),
      opacity: Math.round(a * 100),
    };
  }
  if (/^#[0-9a-fA-F]{6}$/i.test(val)) {
    return {
      r: parseInt(val.slice(1, 3), 16),
      g: parseInt(val.slice(3, 5), 16),
      b: parseInt(val.slice(5, 7), 16),
      opacity: 100,
    };
  }
  return { r: 0, g: 0, b: 0, opacity: 100 };
}

function toOutput(r: number, g: number, b: number, opacity: number): string {
  const hex = rgbToHex(r, g, b).toUpperCase();
  if (opacity >= 100) return hex;
  return `rgba(${r}, ${g}, ${b}, ${(opacity / 100).toFixed(2)})`;
}

function hexToRgba(hex: string, opacity: number): string {
  if (opacity >= 100) return hex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${(opacity / 100).toFixed(2)})`;
}

interface Props {
  id: string;
  label: string;
  value?: string;
  disabled?: boolean;
  description?: string;
  onChange?: (value: string) => void;
}

export default function FormColorPicker({
  id,
  label,
  value,
  disabled,
  description,
  onChange,
}: Props) {
  const t = useTranslations('colorPicker');
  const parsed = parseValue(value);
  const initHsv = rgbToHsv(parsed.r, parsed.g, parsed.b);

  const [hue, setHue] = useState(initHsv.h);
  const [sat, setSat] = useState(initHsv.s);
  const [val, setVal] = useState(initHsv.v);
  const [opacity, setOpacity] = useState(parsed.opacity);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);

  const { r, g, b } = hsvToRgb(hue, sat, val);
  const hex = rgbToHex(r, g, b);

  useEffect(() => {
    if (!open) return;
    function onOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const pickFromArea = useCallback(
    (clientX: number, clientY: number) => {
      if (!areaRef.current) return;
      const rect = areaRef.current.getBoundingClientRect();
      const newSat = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const newVal = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
      setSat(newSat);
      setVal(newVal);
      const { r: nr, g: ng, b: nb } = hsvToRgb(hue, newSat, newVal);
      onChange?.(toOutput(nr, ng, nb, opacity));
    },
    [hue, opacity, onChange],
  );

  const handleAreaPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (disabled) return;
      (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
      pickFromArea(e.clientX, e.clientY);
    },
    [disabled, pickFromArea],
  );

  const handleAreaPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (disabled || e.buttons === 0) return;
      pickFromArea(e.clientX, e.clientY);
    },
    [disabled, pickFromArea],
  );

  const handleHueChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newHue = Number(e.target.value);
      setHue(newHue);
      const { r: nr, g: ng, b: nb } = hsvToRgb(newHue, sat, val);
      onChange?.(toOutput(nr, ng, nb, opacity));
    },
    [sat, val, opacity, onChange],
  );

  const handleChannelChange = useCallback(
    (channel: 'r' | 'g' | 'b', rawValue: string) => {
      const n = parseInt(rawValue, 10);
      const clamped = Math.max(0, Math.min(255, isNaN(n) ? 0 : n));
      const newR = channel === 'r' ? clamped : r;
      const newG = channel === 'g' ? clamped : g;
      const newB = channel === 'b' ? clamped : b;
      const newHsv = rgbToHsv(newR, newG, newB);
      setHue(newHsv.h);
      setSat(newHsv.s);
      setVal(newHsv.v);
      onChange?.(toOutput(newR, newG, newB, opacity));
    },
    [r, g, b, opacity, onChange],
  );

  const handleOpacityChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const n = parseInt(e.target.value, 10);
      const clamped = Math.max(0, Math.min(100, isNaN(n) ? 0 : n));
      setOpacity(clamped);
      onChange?.(toOutput(r, g, b, clamped));
    },
    [r, g, b, onChange],
  );

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <div className={styles.display}>
        <button
          id={id}
          type="button"
          disabled={disabled}
          className={styles.swatchBtn}
          aria-haspopup="true"
          aria-expanded={open}
          aria-label="Open color picker"
          onClick={() => setOpen((o) => !o)}
        >
          <span
            className={styles.swatchPreview}
            style={{ backgroundColor: hexToRgba(hex, opacity) }}
          />
        </button>
        <span className={styles.hexText}>{hex.toUpperCase()}</span>
        <span className={styles.separator}>|</span>
        <span className={styles.opacityText}>{opacity}%</span>
      </div>

      {open && (
        <div className={styles.popover} role="dialog" aria-label={`${label} color picker`}>
          <div
            ref={areaRef}
            className={styles.colorArea}
            style={{ backgroundColor: `hsl(${hue}, 100%, 50%)` }}
            onPointerDown={handleAreaPointerDown}
            onPointerMove={handleAreaPointerMove}
          >
            <div className={styles.colorAreaGradient} />
            <div
              className={styles.colorAreaThumb}
              style={{ left: `${sat * 100}%`, top: `${(1 - val) * 100}%` }}
            />
          </div>

          <input
            type="range"
            className={styles.hueSlider}
            min={0}
            max={360}
            value={hue}
            disabled={disabled}
            aria-label="Hue"
            onChange={handleHueChange}
          />

          <div className={styles.channelRow}>
            <div className={styles.channelWrap}>
              <span className={styles.channelLabel}>R</span>
              <input
                type="number"
                className={styles.channelInput}
                value={r}
                min={0}
                max={255}
                disabled={disabled}
                aria-label="Red"
                onChange={(e) => handleChannelChange('r', e.target.value)}
              />
            </div>
            <div className={styles.channelWrap}>
              <span className={styles.channelLabel}>G</span>
              <input
                type="number"
                className={styles.channelInput}
                value={g}
                min={0}
                max={255}
                disabled={disabled}
                aria-label="Green"
                onChange={(e) => handleChannelChange('g', e.target.value)}
              />
            </div>
            <div className={styles.channelWrap}>
              <span className={styles.channelLabel}>B</span>
              <input
                type="number"
                className={styles.channelInput}
                value={b}
                min={0}
                max={255}
                disabled={disabled}
                aria-label="Blue"
                onChange={(e) => handleChannelChange('b', e.target.value)}
              />
            </div>
            <div className={styles.channelWrap}>
              <span className={styles.channelLabel}>{t('opacity')}</span>
              <input
                type="number"
                className={styles.channelInput}
                value={opacity}
                min={0}
                max={100}
                disabled={disabled}
                aria-label={t('opacity')}
                onChange={handleOpacityChange}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
