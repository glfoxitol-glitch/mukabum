'use client';

import { useEffect, useRef } from 'react';
import { useIsMobile } from '@/lib/detect-mobile';

// ---------------------------------------------------------------------------
// SVGs inline dos personagens MU Online
// Cada sprite é um path/group SVG desenhado manualmente no estilo pixel-art
// isométrico, mantendo referência visual fiel às classes do Season 6.
// ---------------------------------------------------------------------------

const DK_SVG = `
<svg viewBox="0 0 60 90" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="dk-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ff5a1f" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#ff5a1f" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="dk-armor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#8b1a1a"/>
      <stop offset="60%" stop-color="#5c0f0f"/>
      <stop offset="100%" stop-color="#2a0606"/>
    </linearGradient>
    <linearGradient id="dk-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fdf6e8"/>
      <stop offset="100%" stop-color="#c8941a"/>
    </linearGradient>
    <linearGradient id="dk-sword" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#e8e8f0"/>
      <stop offset="50%" stop-color="#a0a8c0"/>
      <stop offset="100%" stop-color="#606880"/>
    </linearGradient>
  </defs>
  <!-- aura de fundo -->
  <ellipse cx="30" cy="75" rx="18" ry="6" fill="url(#dk-glow)" opacity="0.6"/>
  <!-- capa -->
  <path d="M18,30 L10,80 L22,78 L26,50 L34,50 L38,78 L50,80 L42,30 Z" fill="#6b0d0d" opacity="0.85"/>
  <path d="M18,30 L12,80 L20,79 L26,50 L18,30Z" fill="#4a0808" opacity="0.6"/>
  <!-- pernas com botas -->
  <rect x="21" y="66" width="8" height="16" rx="2" fill="#3a3a4a"/>
  <rect x="31" y="66" width="8" height="16" rx="2" fill="#3a3a4a"/>
  <rect x="20" y="76" width="10" height="5" rx="1" fill="#2a2a38"/>
  <rect x="30" y="76" width="10" height="5" rx="1" fill="#2a2a38"/>
  <!-- torso com armadura -->
  <path d="M17,28 L17,67 L43,67 L43,28 Z" fill="url(#dk-armor)"/>
  <!-- detalhes dourados do peito -->
  <path d="M30,32 L22,40 L22,56 L30,60 L38,56 L38,40 Z" fill="none" stroke="url(#dk-gold)" stroke-width="1.2" opacity="0.9"/>
  <line x1="30" y1="32" x2="30" y2="60" stroke="url(#dk-gold)" stroke-width="0.8" opacity="0.7"/>
  <circle cx="30" cy="44" r="3.5" fill="#8b1a1a" stroke="url(#dk-gold)" stroke-width="1"/>
  <circle cx="30" cy="44" r="1.5" fill="#e8b84b"/>
  <!-- dragonas dos ombros -->
  <path d="M13,28 L17,28 L17,38 L13,40 L9,36 L11,28 Z" fill="#c8941a"/>
  <path d="M9,28 L13,24 L13,36 L9,36 Z" fill="#e8b84b" opacity="0.8"/>
  <path d="M47,28 L43,28 L43,38 L47,40 L51,36 L49,28 Z" fill="#c8941a"/>
  <path d="M51,28 L47,24 L47,36 L51,36 Z" fill="#e8b84b" opacity="0.8"/>
  <!-- braço esquerdo com escudo -->
  <rect x="6" y="34" width="11" height="22" rx="3" fill="url(#dk-armor)"/>
  <ellipse cx="9" cy="45" rx="6" ry="10" fill="#3a3a4a" stroke="url(#dk-gold)" stroke-width="1.2"/>
  <circle cx="9" cy="45" r="3" fill="#5c0f0f" stroke="url(#dk-gold)" stroke-width="0.8"/>
  <!-- braço direito com espada -->
  <rect x="43" y="34" width="11" height="22" rx="3" fill="url(#dk-armor)"/>
  <!-- espada longa -->
  <rect x="54" y="10" width="3" height="45" rx="1" fill="url(#dk-sword)"/>
  <rect x="53" y="11" width="5" height="2" rx="0.5" fill="url(#dk-gold)"/>
  <path d="M55.5,10 L53,13 L58,13 Z" fill="url(#dk-gold)"/>
  <rect x="54.5" y="55" width="2" height="5" rx="1" fill="#c8941a"/>
  <!-- brilho da espada -->
  <line x1="55.5" y1="12" x2="55.5" y2="52" stroke="rgba(255,255,255,0.4)" stroke-width="0.5"/>
  <!-- pescoço -->
  <rect x="26" y="20" width="8" height="10" rx="2" fill="#3a2020"/>
  <!-- capacete -->
  <path d="M16,22 L44,22 L46,16 L40,10 L20,10 L14,16 Z" fill="url(#dk-armor)"/>
  <!-- viseira dourada -->
  <path d="M18,18 L42,18 L42,22 L18,22 Z" fill="#1a0a0a"/>
  <path d="M18,18 L42,18 L40,16 L20,16 Z" fill="url(#dk-gold)" opacity="0.9"/>
  <!-- chifres do capacete -->
  <path d="M20,10 L16,2 L22,8 Z" fill="url(#dk-gold)"/>
  <path d="M40,10 L44,2 L38,8 Z" fill="url(#dk-gold)"/>
  <!-- olhos brilhando -->
  <rect x="20" y="18" width="7" height="3" rx="1" fill="#ff4444" opacity="0.9"/>
  <rect x="33" y="18" width="7" height="3" rx="1" fill="#ff4444" opacity="0.9"/>
</svg>
`;

const DW_SVG = `
<svg viewBox="0 0 60 90" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="dw-aura" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#22d3ee" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="dw-robe" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1a1a4a"/>
      <stop offset="60%" stop-color="#0d0d2e"/>
      <stop offset="100%" stop-color="#06061a"/>
    </linearGradient>
    <radialGradient id="dw-gem" cx="40%" cy="35%" r="60%">
      <stop offset="0%" stop-color="#a0f4ff"/>
      <stop offset="40%" stop-color="#22d3ee"/>
      <stop offset="100%" stop-color="#0e4f6a"/>
    </radialGradient>
  </defs>
  <!-- aura mágica -->
  <ellipse cx="30" cy="75" rx="20" ry="7" fill="url(#dw-aura)" opacity="0.7"/>
  <!-- robe longo -->
  <path d="M16,30 L8,85 L28,82 L30,55 L32,82 L52,85 L44,30 Z" fill="url(#dw-robe)"/>
  <!-- runas no robe (linhas brilhantes) -->
  <line x1="20" y1="42" x2="28" y2="42" stroke="#22d3ee" stroke-width="0.7" opacity="0.6"/>
  <line x1="20" y1="50" x2="26" y2="50" stroke="#22d3ee" stroke-width="0.7" opacity="0.5"/>
  <line x1="20" y1="58" x2="24" y2="58" stroke="#22d3ee" stroke-width="0.7" opacity="0.4"/>
  <line x1="32" y1="42" x2="40" y2="42" stroke="#22d3ee" stroke-width="0.7" opacity="0.6"/>
  <line x1="34" y1="50" x2="40" y2="50" stroke="#22d3ee" stroke-width="0.7" opacity="0.5"/>
  <line x1="36" y1="58" x2="40" y2="58" stroke="#22d3ee" stroke-width="0.7" opacity="0.4"/>
  <!-- orbe flutuando na mão esquerda -->
  <circle cx="10" cy="46" r="7" fill="rgba(34,211,238,0.15)" stroke="#22d3ee" stroke-width="0.8"/>
  <circle cx="10" cy="46" r="4" fill="rgba(34,211,238,0.3)"/>
  <circle cx="10" cy="46" r="2" fill="#22d3ee" opacity="0.8"/>
  <circle cx="8.5" cy="44.5" r="1" fill="white" opacity="0.7"/>
  <!-- cajado -->
  <rect x="47" y="12" width="2.5" height="68" rx="1.2" fill="#4a3218"/>
  <rect x="47.5" y="13" width="1.5" height="65" rx="0.7" fill="#7a5a2e" opacity="0.6"/>
  <!-- gema do cajado -->
  <circle cx="48.2" cy="11" r="7" fill="rgba(34,211,238,0.2)" stroke="#22d3ee" stroke-width="0.8"/>
  <circle cx="48.2" cy="11" r="4.5" fill="url(#dw-gem)"/>
  <circle cx="46.5" cy="9.5" r="1.5" fill="white" opacity="0.6"/>
  <!-- pulso do brilho da gema -->
  <circle cx="48.2" cy="11" r="6" fill="none" stroke="#22d3ee" stroke-width="0.5" opacity="0.5">
    <animate attributeName="r" values="6;9;6" dur="2s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0.5;0;0.5" dur="2s" repeatCount="indefinite"/>
  </circle>
  <!-- braços -->
  <path d="M16,30 L8,52 L14,54 L18,35 Z" fill="url(#dw-robe)"/>
  <path d="M44,30 L50,48 L46,52 L42,35 Z" fill="url(#dw-robe)"/>
  <!-- pescoço -->
  <rect x="26" y="22" width="8" height="9" rx="2" fill="#2a2040"/>
  <!-- rosto -->
  <ellipse cx="30" cy="18" rx="9" ry="10" fill="#c8a882"/>
  <ellipse cx="26" cy="17" rx="2" ry="2.5" fill="#1a1a2e"/>
  <ellipse cx="34" cy="17" rx="2" ry="2.5" fill="#1a1a2e"/>
  <ellipse cx="26" cy="16.5" rx="0.8" ry="1" fill="#22d3ee" opacity="0.8"/>
  <ellipse cx="34" cy="16.5" rx="0.8" ry="1" fill="#22d3ee" opacity="0.8"/>
  <!-- capuz -->
  <path d="M18,20 Q18,4 30,3 Q42,4 42,20 L40,22 Q38,8 30,7 Q22,8 20,22 Z" fill="#0d0d2e"/>
  <path d="M18,20 L16,25 L20,24 L20,22Z" fill="#0d0d2e"/>
  <path d="M42,20 L44,25 L40,24 L40,22Z" fill="#0d0d2e"/>
  <!-- borda dourada do capuz -->
  <path d="M19,21 Q19,6 30,5 Q41,6 41,21" fill="none" stroke="#e8b84b" stroke-width="0.8" opacity="0.7"/>
</svg>
`;

const ELF_SVG = `
<svg viewBox="0 0 60 90" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="elf-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#4ade80" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#4ade80" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="elf-armor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2d5a2d"/>
      <stop offset="60%" stop-color="#1a3d1a"/>
      <stop offset="100%" stop-color="#0d2010"/>
    </linearGradient>
    <linearGradient id="elf-wing" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#a0f4c0" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#22d3ee" stop-opacity="0.15"/>
    </linearGradient>
  </defs>
  <!-- aura -->
  <ellipse cx="30" cy="78" rx="18" ry="6" fill="url(#elf-glow)" opacity="0.6"/>
  <!-- asas de fada (batendo) -->
  <ellipse cx="12" cy="36" rx="14" ry="20" fill="url(#elf-wing)" stroke="#4ade80" stroke-width="0.6" opacity="0.7" transform="rotate(-25,12,36)">
    <animateTransform attributeName="transform" type="rotate" values="-25,12,36;-10,12,36;-25,12,36" dur="1.2s" repeatCount="indefinite"/>
  </ellipse>
  <ellipse cx="48" cy="36" rx="14" ry="20" fill="url(#elf-wing)" stroke="#4ade80" stroke-width="0.6" opacity="0.7" transform="rotate(25,48,36)">
    <animateTransform attributeName="transform" type="rotate" values="25,48,36;10,48,36;25,48,36" dur="1.2s" repeatCount="indefinite"/>
  </ellipse>
  <!-- pernas e saia élfica -->
  <path d="M22,62 L18,82 L26,82 L28,68 L32,68 L34,82 L42,82 L38,62 Z" fill="url(#elf-armor)"/>
  <path d="M20,62 L40,62 L44,54 L16,54 Z" fill="#3d7a3d" opacity="0.8"/>
  <!-- corpo -->
  <path d="M18,28 L18,62 L42,62 L42,28 Z" fill="url(#elf-armor)"/>
  <!-- detalhe dourado do peito -->
  <path d="M30,32 L23,38 L23,52 L30,56 L37,52 L37,38 Z" fill="none" stroke="#e8b84b" stroke-width="0.9" opacity="0.8"/>
  <circle cx="30" cy="44" r="3" fill="#1a3d1a" stroke="#e8b84b" stroke-width="0.8"/>
  <circle cx="30" cy="44" r="1.2" fill="#4ade80" opacity="0.8"/>
  <!-- ombros -->
  <ellipse cx="16" cy="30" rx="5" ry="6" fill="#3d7a3d"/>
  <ellipse cx="44" cy="30" rx="5" ry="6" fill="#3d7a3d"/>
  <!-- braço esquerdo -->
  <rect x="8" y="30" width="10" height="24" rx="3" fill="url(#elf-armor)"/>
  <!-- braço direito com arco -->
  <rect x="42" y="30" width="10" height="24" rx="3" fill="url(#elf-armor)"/>
  <!-- arco dourado -->
  <path d="M52,12 Q60,40 52,68" fill="none" stroke="#e8b84b" stroke-width="2.5" stroke-linecap="round"/>
  <line x1="52" y1="12" x2="52" y2="68" stroke="#c8941a" stroke-width="0.8" opacity="0.6"/>
  <line x1="52" y1="40" x2="56" y2="28" stroke="#e8b84b" stroke-width="1" opacity="0.5"/>
  <!-- corda do arco -->
  <path d="M52,12 L56,40 L52,68" fill="none" stroke="rgba(232,184,75,0.4)" stroke-width="0.7"/>
  <!-- pescoço -->
  <rect x="26" y="20" width="8" height="9" rx="2" fill="#5a8a5a"/>
  <!-- rosto élfico -->
  <ellipse cx="30" cy="16" rx="9" ry="10" fill="#d4a882"/>
  <ellipse cx="26" cy="15" rx="2" ry="2.5" fill="#0d2010"/>
  <ellipse cx="34" cy="15" rx="2" ry="2.5" fill="#0d2010"/>
  <ellipse cx="26" cy="14.5" rx="0.8" ry="1" fill="#4ade80" opacity="0.9"/>
  <ellipse cx="34" cy="14.5" rx="0.8" ry="1" fill="#4ade80" opacity="0.9"/>
  <path d="M27,20 Q30,22 33,20" fill="none" stroke="#b08060" stroke-width="0.8"/>
  <!-- capacete élfico -->
  <path d="M19,18 L41,18 L43,12 L36,8 L24,8 L17,12 Z" fill="#2d5a2d"/>
  <!-- ponta do capacete -->
  <path d="M30,8 L28,2 L30,0 L32,2 Z" fill="#e8b84b"/>
  <!-- detalhes dourados do capacete -->
  <path d="M20,14 L40,14" stroke="#e8b84b" stroke-width="0.8" opacity="0.7"/>
  <path d="M22,12 L38,12 L40,14 L20,14 Z" fill="#e8b84b" opacity="0.3"/>
  <!-- orelhas pontudas -->
  <path d="M19,14 L12,16 L14,18 L19,17 Z" fill="#d4a882"/>
  <path d="M41,14 L48,16 L46,18 L41,17 Z" fill="#d4a882"/>
</svg>
`;

const KUNDUN_SVG = `
<svg viewBox="0 0 70 100" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="kd-aura" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#dc2626" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#7c1010" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="kd-armor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1a1a1a"/>
      <stop offset="50%" stop-color="#0d0d0d"/>
      <stop offset="100%" stop-color="#050505"/>
    </linearGradient>
    <radialGradient id="kd-eye" cx="40%" cy="35%" r="60%">
      <stop offset="0%" stop-color="#ff8888"/>
      <stop offset="100%" stop-color="#cc0000"/>
    </radialGradient>
  </defs>
  <!-- aura vermelha pulsante -->
  <ellipse cx="35" cy="88" rx="28" ry="9" fill="url(#kd-aura)" opacity="0.8">
    <animate attributeName="rx" values="28;32;28" dur="2s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0.8;0.4;0.8" dur="2s" repeatCount="indefinite"/>
  </ellipse>
  <!-- asas negras grandes -->
  <path d="M15,35 Q-8,20 -4,55 Q4,45 14,48 Z" fill="#0a0a0a" stroke="#2a0a0a" stroke-width="0.8">
    <animateTransform attributeName="transform" type="rotate" values="-8,15,35;2,15,35;-8,15,35" dur="2.5s" repeatCount="indefinite"/>
  </path>
  <path d="M55,35 Q78,20 74,55 Q66,45 56,48 Z" fill="#0a0a0a" stroke="#2a0a0a" stroke-width="0.8">
    <animateTransform attributeName="transform" type="rotate" values="8,55,35;-2,55,35;8,55,35" dur="2.5s" repeatCount="indefinite"/>
  </path>
  <!-- costelas das asas -->
  <path d="M15,35 Q-2,30 -4,48" fill="none" stroke="#1a0a0a" stroke-width="0.8" opacity="0.7"/>
  <path d="M55,35 Q72,30 74,48" fill="none" stroke="#1a0a0a" stroke-width="0.8" opacity="0.7"/>
  <!-- pernas massivas -->
  <rect x="20" y="72" width="13" height="22" rx="3" fill="#0d0d0d"/>
  <rect x="37" y="72" width="13" height="22" rx="3" fill="#0d0d0d"/>
  <rect x="17" y="88" width="17" height="6" rx="2" fill="#1a0000"/>
  <rect x="36" y="88" width="17" height="6" rx="2" fill="#1a0000"/>
  <!-- garras dos pés -->
  <path d="M17,94 L14,97 L18,95Z" fill="#dc2626"/>
  <path d="M22,94 L22,98 L25,95Z" fill="#dc2626"/>
  <path d="M36,94 L33,97 L37,95Z" fill="#dc2626"/>
  <path d="M48,94 L45,97 L49,95Z" fill="#dc2626"/>
  <!-- corpo enorme -->
  <path d="M10,30 L10,74 L60,74 L60,30 Z" fill="url(#kd-armor)"/>
  <!-- olho pulsante no peito -->
  <ellipse cx="35" cy="52" rx="9" ry="7" fill="#1a0000" stroke="#dc2626" stroke-width="1">
    <animate attributeName="stroke-opacity" values="1;0.3;1" dur="1.5s" repeatCount="indefinite"/>
  </ellipse>
  <ellipse cx="35" cy="52" rx="5.5" ry="4.5" fill="url(#kd-eye)">
    <animate attributeName="rx" values="5.5;7;5.5" dur="1.5s" repeatCount="indefinite"/>
    <animate attributeName="ry" values="4.5;6;4.5" dur="1.5s" repeatCount="indefinite"/>
  </ellipse>
  <ellipse cx="35" cy="52" rx="2.5" ry="2" fill="#ff0000"/>
  <ellipse cx="33.5" cy="51" rx="1" ry="0.8" fill="white" opacity="0.5"/>
  <!-- raios saindo do olho -->
  <line x1="26" y1="52" x2="20" y2="52" stroke="#dc2626" stroke-width="0.7" opacity="0.6"/>
  <line x1="44" y1="52" x2="50" y2="52" stroke="#dc2626" stroke-width="0.7" opacity="0.6"/>
  <line x1="35" y1="44" x2="35" y2="38" stroke="#dc2626" stroke-width="0.7" opacity="0.6"/>
  <!-- detalhes da armadura -->
  <path d="M10,30 L35,28 L60,30" stroke="#3a0a0a" stroke-width="1.2" fill="none"/>
  <path d="M10,50 L60,50" stroke="#2a0a0a" stroke-width="0.7" fill="none"/>
  <path d="M10,60 L60,60" stroke="#2a0a0a" stroke-width="0.7" fill="none"/>
  <!-- espinhos da armadura -->
  <path d="M10,35 L5,30 L10,30Z" fill="#2a0a0a"/>
  <path d="M10,45 L5,40 L10,40Z" fill="#2a0a0a"/>
  <path d="M60,35 L65,30 L60,30Z" fill="#2a0a0a"/>
  <path d="M60,45 L65,40 L60,40Z" fill="#2a0a0a"/>
  <!-- ombros com espinhos -->
  <path d="M8,28 L10,22 L14,26 L10,30Z" fill="#1a0000"/>
  <path d="M62,28 L60,22 L56,26 L60,30Z" fill="#1a0000"/>
  <!-- braços com garras -->
  <path d="M10,30 L4,58 L12,62 L16,36 Z" fill="url(#kd-armor)"/>
  <path d="M60,30 L66,58 L58,62 L54,36 Z" fill="url(#kd-armor)"/>
  <path d="M4,58 L0,63 L6,61Z" fill="#dc2626"/>
  <path d="M4,58 L2,65 L8,62Z" fill="#dc2626"/>
  <path d="M66,58 L70,63 L64,61Z" fill="#dc2626"/>
  <path d="M66,58 L68,65 L62,62Z" fill="#dc2626"/>
  <!-- pescoço -->
  <rect x="28" y="18" width="14" height="14" rx="3" fill="#0d0d0d"/>
  <!-- cabeça/crânio -->
  <path d="M12,22 L58,22 L60,14 L55,6 L45,2 L35,1 L25,2 L15,6 L10,14 Z" fill="#0d0d0d"/>
  <!-- olhos do crânio pulsantes -->
  <ellipse cx="24" cy="15" rx="5.5" ry="5" fill="#1a0000" stroke="#dc2626" stroke-width="0.8"/>
  <ellipse cx="24" cy="15" rx="3.5" ry="3.2" fill="#dc2626" opacity="0.8">
    <animate attributeName="opacity" values="0.8;0.2;0.8" dur="1.8s" repeatCount="indefinite"/>
  </ellipse>
  <ellipse cx="22.5" cy="13.5" rx="1.2" ry="1" fill="white" opacity="0.4"/>
  <ellipse cx="46" cy="15" rx="5.5" ry="5" fill="#1a0000" stroke="#dc2626" stroke-width="0.8"/>
  <ellipse cx="46" cy="15" rx="3.5" ry="3.2" fill="#dc2626" opacity="0.8">
    <animate attributeName="opacity" values="0.8;0.2;0.8" dur="1.8s" repeatCount="indefinite" begin="0.9s"/>
  </ellipse>
  <ellipse cx="44.5" cy="13.5" rx="1.2" ry="1" fill="white" opacity="0.4"/>
  <!-- chifres -->
  <path d="M15,8 L8,0 L18,6 Z" fill="#2a0000"/>
  <path d="M22,4 L18,0 L24,3 Z" fill="#2a0000" opacity="0.8"/>
  <path d="M55,8 L62,0 L52,6 Z" fill="#2a0000"/>
  <path d="M48,4 L52,0 L46,3 Z" fill="#2a0000" opacity="0.8"/>
  <!-- mandíbula dos dentes -->
  <path d="M20,22 L24,26 L28,22Z" fill="#1a0a0a"/>
  <path d="M30,22 L35,27 L40,22Z" fill="#1a0a0a"/>
  <path d="M42,22 L46,26 L50,22Z" fill="#1a0a0a"/>
  <path d="M24,26 L24,30 L26,26Z" fill="white" opacity="0.7"/>
  <path d="M35,27 L35,32 L37,27Z" fill="white" opacity="0.7"/>
  <path d="M46,26 L46,30 L48,26Z" fill="white" opacity="0.7"/>
</svg>
`;

const MG_SVG = `
<svg viewBox="0 0 60 90" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="mg-aura" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#a855f7" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="mg-armor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3b1a5a"/>
      <stop offset="60%" stop-color="#220d3a"/>
      <stop offset="100%" stop-color="#10051e"/>
    </linearGradient>
    <linearGradient id="mg-blade" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#e0c0ff"/>
      <stop offset="50%" stop-color="#a855f7"/>
      <stop offset="100%" stop-color="#5b1a8a"/>
    </linearGradient>
  </defs>
  <!-- aura arcana -->
  <ellipse cx="30" cy="78" rx="20" ry="7" fill="url(#mg-aura)" opacity="0.7"/>
  <!-- pernas -->
  <rect x="21" y="64" width="8" height="20" rx="2" fill="#220d3a"/>
  <rect x="31" y="64" width="8" height="20" rx="2" fill="#220d3a"/>
  <rect x="20" y="78" width="10" height="6" rx="1" fill="#10051e"/>
  <rect x="30" y="78" width="10" height="6" rx="1" fill="#10051e"/>
  <!-- corpo -->
  <path d="M16,28 L16,66 L44,66 L44,28 Z" fill="url(#mg-armor)"/>
  <!-- símbolo mágico no peito -->
  <circle cx="30" cy="44" r="8" fill="none" stroke="#a855f7" stroke-width="0.8" opacity="0.7"/>
  <circle cx="30" cy="44" r="5" fill="rgba(168,85,247,0.15)" stroke="#a855f7" stroke-width="0.6" opacity="0.5"/>
  <path d="M30,36 L32,42 L38,42 L33,46 L35,52 L30,48 L25,52 L27,46 L22,42 L28,42 Z" fill="#a855f7" opacity="0.8"/>
  <!-- ombros pauldrons -->
  <path d="M12,26 L16,26 L16,38 L12,40 L8,36 L10,26 Z" fill="#3b1a5a"/>
  <path d="M8,24 L12,20 L12,38 L8,36Z" fill="#a855f7" opacity="0.6"/>
  <path d="M48,26 L44,26 L44,38 L48,40 L52,36 L50,26 Z" fill="#3b1a5a"/>
  <path d="M52,24 L48,20 L48,38 L52,36Z" fill="#a855f7" opacity="0.6"/>
  <!-- braço esquerdo com escudo de energia -->
  <rect x="6" y="32" width="10" height="20" rx="3" fill="url(#mg-armor)"/>
  <ellipse cx="9" cy="42" rx="6" ry="9" fill="rgba(168,85,247,0.2)" stroke="#a855f7" stroke-width="0.8"/>
  <ellipse cx="9" cy="42" rx="3" ry="5" fill="rgba(168,85,247,0.4)"/>
  <!-- espada de energia com blade -->
  <rect x="43" y="32" width="10" height="20" rx="3" fill="url(#mg-armor)"/>
  <rect x="52" y="5" width="4" height="55" rx="1" fill="url(#mg-blade)"/>
  <rect x="50" y="5" width="8" height="2" rx="1" fill="#e0c0ff" opacity="0.8"/>
  <path d="M54,5 L51,8 L57,8 Z" fill="#e0c0ff"/>
  <line x1="54" y1="7" x2="54" y2="58" stroke="rgba(224,192,255,0.5)" stroke-width="0.7"/>
  <!-- brilho arcano da lâmina -->
  <rect x="53" y="10" width="2" height="45" rx="1" fill="rgba(168,85,247,0.3)"/>
  <!-- pescoço -->
  <rect x="26" y="18" width="8" height="11" rx="2" fill="#2a1040"/>
  <!-- rosto -->
  <ellipse cx="30" cy="14" rx="9" ry="10" fill="#b8a090"/>
  <ellipse cx="26" cy="13" rx="2" ry="2.5" fill="#10051e"/>
  <ellipse cx="34" cy="13" rx="2" ry="2.5" fill="#10051e"/>
  <ellipse cx="26" cy="12.5" rx="0.8" ry="1" fill="#a855f7" opacity="0.9"/>
  <ellipse cx="34" cy="12.5" rx="0.8" ry="1" fill="#a855f7" opacity="0.9"/>
  <!-- capacete híbrido mago/guerreiro -->
  <path d="M18,16 L42,16 L44,10 L38,5 L22,5 L16,10 Z" fill="#3b1a5a"/>
  <path d="M18,12 L42,12 L40,10 L20,10 Z" fill="#a855f7" opacity="0.5"/>
  <path d="M30,5 L28,0 L30,-2 L32,0 Z" fill="#a855f7"/>
  <!-- olhos brilhando -->
  <rect x="21" y="13" width="8" height="3" rx="1" fill="#a855f7" opacity="0.8"/>
  <rect x="31" y="13" width="8" height="3" rx="1" fill="#a855f7" opacity="0.8"/>
</svg>
`;

// ---------------------------------------------------------------------------
// Dados de cada personagem que vai flutuar na tela
// ---------------------------------------------------------------------------

type CharDef = {
  svg: string;
  glowColor: string;
  name: string;
};

const CHARS: CharDef[] = [
  { svg: DK_SVG, glowColor: 'rgba(220,38,38,', name: 'dk' },
  { svg: DW_SVG, glowColor: 'rgba(34,211,238,', name: 'dw' },
  { svg: ELF_SVG, glowColor: 'rgba(74,222,128,', name: 'elf' },
  { svg: KUNDUN_SVG, glowColor: 'rgba(220,38,38,', name: 'kundun' },
  { svg: MG_SVG, glowColor: 'rgba(168,85,247,', name: 'mg' },
];

type FloatChar = {
  id: number;
  charIdx: number;
  x: number;        // posição horizontal 0-100 (% da largura)
  y: number;        // posição vertical 0-100 (% da altura)
  size: number;     // altura em px
  speedX: number;   // px/frame horizontal
  floatPhase: number; // fase inicial da animação de float
  floatAmp: number; // amplitude do float em px
  floatSpeed: number;
  opacity: number;
  rotateY: number;  // ângulo atual de rotateY
  rotateSpeed: number;
};

const CHAR_COUNT = 8;

function mkChar(id: number): FloatChar {
  return {
    id,
    charIdx: Math.floor(Math.random() * CHARS.length),
    x: Math.random() * 110 - 5,
    y: 10 + Math.random() * 75,
    size: 80 + Math.random() * 120,
    speedX: (Math.random() * 0.06 + 0.015) * (Math.random() < 0.5 ? 1 : -1),
    floatPhase: Math.random() * Math.PI * 2,
    floatAmp: 8 + Math.random() * 16,
    floatSpeed: 0.008 + Math.random() * 0.006,
    opacity: 0.10 + Math.random() * 0.16,
    rotateY: Math.random() * 360,
    rotateSpeed: (Math.random() * 0.25 + 0.05) * (Math.random() < 0.5 ? 1 : -1),
  };
}

export default function MUCharacters() {
  const containerRef = useRef<HTMLDivElement>(null);
  // personagens flutuantes sao pesados (8 SVGs com drop-shadow + loop
  // requestAnimationFrame continuo) — desligados no mobile pra economizar
  // CPU/GPU e bateria
  const isMobileView = useIsMobile();

  useEffect(() => {
    if (isMobileView) return;
    const container = containerRef.current;
    if (!container) return;

    // Cria os nós DOM para cada personagem
    const chars: FloatChar[] = Array.from({ length: CHAR_COUNT }, (_, i) => mkChar(i));
    const els: HTMLDivElement[] = chars.map((c) => {
      const wrap = document.createElement('div');
      wrap.style.cssText = `
        position: absolute;
        top: 0; left: 0;
        pointer-events: none;
        will-change: transform, opacity;
      `;
      const inner = document.createElement('div');
      const def = CHARS[c.charIdx];
      inner.style.cssText = `
        width: ${c.size}px;
        height: ${c.size}px;
        filter: drop-shadow(0 0 12px ${def.glowColor}0.5));
      `;
      inner.innerHTML = def.svg;
      // Corrige SVG para ter width/height 100%
      const svg = inner.querySelector('svg');
      if (svg) {
        svg.setAttribute('width', '100%');
        svg.setAttribute('height', '100%');
      }
      wrap.appendChild(inner);
      container.appendChild(wrap);
      return wrap;
    });

    let tick = 0;
    let rafId = 0;

    function frame() {
      tick++;
      const W = container!.offsetWidth || window.innerWidth;
      const H = container!.offsetHeight || window.innerHeight;

      chars.forEach((c, i) => {
        // Movimento horizontal com wrap
        c.x += c.speedX * (100 / W) * 100;
        if (c.x > 110) c.x = -15;
        if (c.x < -15) c.x = 110;

        // Float vertical suave
        c.floatPhase += c.floatSpeed;
        const floatY = Math.sin(c.floatPhase) * c.floatAmp;

        // Rotação lenta no eixo Y
        c.rotateY += c.rotateSpeed;

        const px = (c.x / 100) * W;
        const py = (c.y / 100) * H + floatY;

        els[i].style.transform = `translate(${px}px, ${py}px)`;
        els[i].style.opacity = String(c.opacity);
        const inner = els[i].firstElementChild as HTMLElement;
        if (inner) {
          inner.style.transform = `rotateY(${c.rotateY}deg)`;
        }
      });

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      els.forEach((el) => el.remove());
    };
  }, [isMobileView]);

  if (isMobileView) return null;

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
      aria-hidden="true"
    />
  );
}
