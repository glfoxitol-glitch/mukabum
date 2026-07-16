'use client';
import { useEffect, useRef, useState } from 'react';

export default function MuKaBumLogo({ size = 360, className = '', src = '/images/mukabum-logo.png', alt = 'MuKaBum', priority = false }: any) {
  return (
    <>
      <style>{`
        @keyframes mkb-float{0%,100%{transform:translateY(0) rotate(-.4deg)}50%{transform:translateY(-10px) rotate(.4deg)}}
        @keyframes mkb-glow{0%,100%{filter:drop-shadow(0 0 14px rgba(255,100,0,.7)) drop-shadow(0 0 32px rgba(255,50,0,.35))}50%{filter:drop-shadow(0 0 22px rgba(255,140,0,.95)) drop-shadow(0 0 50px rgba(255,80,0,.6))}}
        @keyframes mkb-ring{to{transform:rotate(360deg)}}
      `}</style>
      <div className={"mkb-wrap " + className} style={{ width: size, height: size * 0.88 }}>
        <img src={src} alt={alt} className="mkb-img" style={{ width: '100%', height: 'auto', animation: 'mkb-float 3.6s ease-in-out infinite, mkb-glow 2.4s ease-in-out infinite', willChange: 'transform,filter' }} />
      </div>
    </>
  );
}
