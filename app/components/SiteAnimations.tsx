"use client";
import { useEffect } from "react";


export default function SiteAnimations() {
  const isMobileView = false;

  useEffect(() => {
    // So roda no navegador
    if (typeof window === "undefined") return;

    var rules = [
      /* ============ ENTRADA DOS CARDS (roda uma vez, leve) ============ */
      "@keyframes cardIn{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:translateY(0)}}",
      "@keyframes navIn{from{opacity:0;transform:translateY(-20px)}to{opacity:1;transform:translateY(0)}}",
      ".feat-card,.rank-card,.event-card,.slide-strip-item,.sec-label,.hero-stats-inner,.hs-item,.hs-crest,.hero-actions,.social-row,.page-hero-inner,footer,.countdown-row{animation:cardIn .6s ease both!important}",
      "nav{animation:navIn .5s ease both!important}",
      ".feat-card:nth-child(1){animation-delay:.1s!important}",
      ".feat-card:nth-child(2){animation-delay:.25s!important}",
      ".feat-card:nth-child(3){animation-delay:.4s!important}",
      ".rank-card:nth-child(1){animation-delay:.1s!important}",
      ".rank-card:nth-child(2){animation-delay:.25s!important}",
      ".rank-card:nth-child(3){animation-delay:.4s!important}",
      ".event-card:nth-child(1){animation-delay:.1s!important}",
      ".event-card:nth-child(2){animation-delay:.25s!important}",
      ".event-card:nth-child(3){animation-delay:.4s!important}",
      ".hs-item:nth-child(1){animation-delay:.3s!important}",
      ".hs-item:nth-child(2){animation-delay:.4s!important}",
      ".hs-item:nth-child(3){animation-delay:.5s!important}",
      ".hs-item:nth-child(4){animation-delay:.6s!important}",
      ".hero-actions{animation-delay:.2s!important}",
      ".social-row{animation-delay:.7s!important}",
      /* ============ HOVERS (so disparam em toque/clique, nao continuos) ============ */
      ".btn-fire,.rune-btn,.submit-btn{transition:all .3s cubic-bezier(.34,1.56,.64,1)!important}",
      ".btn-fire:hover,.rune-btn.primary:hover,.submit-btn:hover{transform:translateY(-3px) scale(1.03)!important;box-shadow:0 8px 30px #ff5a1f80!important}",
      ".rune-btn.ghost:hover{transform:translateY(-3px)!important;border-color:#e8b84b!important}",
      ".frame{transition:all .35s cubic-bezier(.34,1.56,.64,1)!important}",
      ".frame:hover{transform:translateY(-6px)!important}",
      ".social-btn{transition:all .3s ease!important}",
      ".social-btn:hover{transform:scale(1.25) rotate(8deg)!important;filter:brightness(1.3)!important}",
      ".nav-links a{transition:color .2s ease!important}",
      ".nav-links a:hover{color:#e8b84b!important}",
      ".footer-links a:hover{color:#e8b84b!important;padding-left:5px!important}",
      ".field:focus{border-color:#e8b84b!important;box-shadow:0 0 0 3px #e8b84b33!important}",
      ".slide-arrow:hover{transform:scale(1.3)!important}",
    ];

    // Animacoes continuas (logo flutuando, glow do texto, aneis girando,
    // dot pulsando) — rodam pra sempre em loop e pesam em CPU/GPU de
    // celular. So injetadas em telas >= 768px.
    if (!isMobileView) {
      rules.push(
        /* ============ LOGO MuKaBum ============ */
        "@keyframes mkbFloat{0%,100%{transform:translateY(0) rotate(-.4deg)}50%{transform:translateY(-10px) rotate(.4deg)}}",
        "@keyframes mkbGlow{0%,100%{filter:drop-shadow(0 0 14px #ff6400b3) drop-shadow(0 0 32px #ff320059)}50%{filter:drop-shadow(0 0 22px #ff8c00f2) drop-shadow(0 0 50px #ff500099)}}",
        "@keyframes mkbEmber{0%{transform:translateY(0) scale(1);opacity:0}10%{opacity:.9}85%{opacity:.5}100%{transform:translateY(-80px) scale(.25);opacity:0}}",
        "@keyframes mkbSpin{to{transform:rotate(360deg)}}",
        ".mkb-img{animation:mkbFloat 3.6s ease-in-out infinite,mkbGlow 2.4s ease-in-out infinite!important}",
        ".mkb-ring{animation:mkbSpin 14s linear infinite!important}",
        ".mkb-ring-2{animation:mkbSpin 22s linear infinite reverse!important}",
        ".mkb-ember{animation:mkbEmber ease-out forwards!important}",
        /* ============ NUMEROS PULSANDO (glow) ============ */
        "@keyframes numGlow{0%,100%{text-shadow:0 0 8px #e8b84b33}50%{text-shadow:0 0 20px #e8b84b99,0 0 40px #ff5a1f33}}",
        ".rank-value,.hs-value,.countdown-num,.stat-value,.item-price,.camp-badge,.dash-val,.rk-value,.reward-qty,.kv-val,.price-wc,.price-wp,.col-free,.col-vip,.yes,.no{animation:numGlow 2.5s ease-in-out infinite!important}",
        /* ============ INDICADOR ONLINE ============ */
        "@keyframes dotPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.8)}}",
        ".dot-live{animation:dotPulse 2s ease-in-out infinite!important}"
      );
    }

    // Injeta CSS via style tag - unico jeito que funciona
    var style = document.createElement("style");
    style.id = "mkb-anim";
    style.textContent = rules.join("");
    document.head.appendChild(style);

    return () => {
      style.remove();
    };
  }, [isMobileView]);
  return <div id="mkb-anim-placeholder" style={{display:"none"}} />;
}
