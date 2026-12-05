import { useEffect, useState } from 'react';
import { tKey, type TranslationDict } from '../../i18n';

function formatIstTime(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

function generateDemoSessionRef(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = Math.floor(0x1000 + Math.random() * 0xefff)
    .toString(16)
    .toUpperCase();
  return `SES-${y}${m}${d}-${suffix}`;
}

export interface SessionContextStripProps {
  dict: TranslationDict;
}

/**
 * Single-line workspace footer displaying IST time (updated once per minute)
 * and a client-generated sample session reference.
 */
export function SessionContextStrip({ dict }: SessionContextStripProps) {
  const [istTime, setIstTime] = useState(() => formatIstTime(new Date()));
  const [sessionRef] = useState(() => generateDemoSessionRef());

  useEffect(() => {
    const id = window.setInterval(() => {
      setIstTime(formatIstTime(new Date()));
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="av-session-strip font-mono tabular-nums">
      <span>
        {tKey(dict, 'session.istLabel')} {istTime}
      </span>
      <span aria-hidden="true">·</span>
      <span>
        {tKey(dict, 'session.demoRefLabel')}: {sessionRef}
      </span>
    </div>
  );
}
