'use client';

import { useEffect } from 'react';

export default function AntiCopyProtection() {
  useEffect(() => {
    if (window.location.pathname.startsWith('/admin')) return;

    const blockContext = (e: MouseEvent) => e.preventDefault();
    document.addEventListener('contextmenu', blockContext);

    const blockKeys = (e: KeyboardEvent) => {
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'i' || e.key === 'I')) ||
        (e.ctrlKey && e.shiftKey && (e.key === 'j' || e.key === 'J')) ||
        (e.ctrlKey && (e.key === 'u' || e.key === 'U')) ||
        (e.ctrlKey && (e.key === 's' || e.key === 'S'))
      ) {
        e.preventDefault();
        return false;
      }
    };
    document.addEventListener('keydown', blockKeys);

    document.addEventListener('selectstart', (e) => {
      if (!(e.target as HTMLElement).matches('input, textarea, [contenteditable]')) {
        e.preventDefault();
      }
    });

    document.addEventListener('copy', (e) => {
      if (!(e.target as HTMLElement).matches('input, textarea, [contenteditable]')) {
        e.preventDefault();
      }
    });

    return () => {
      document.removeEventListener('contextmenu', blockContext);
      document.removeEventListener('keydown', blockKeys);
    };
  }, []);

  return (
    <>
      <style>{`body::after{content:'';position:fixed;bottom:4px;right:8px;font-size:9px;color:rgba(255,107,53,0.15);z-index:999999;pointer-events:none;font-family:monospace}`}</style>
      <div aria-hidden="true" style={{display:'none'}} data-copyright="MuKaBum.com - Bruce Vieira Goncalves - CNPJ 57.632.715/0001-84" />
    </>
  );
}
