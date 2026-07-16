'use client';

import { useState } from 'react';

export default function DemoActionButton({ label }: { label: string }) {
  const [showNotice, setShowNotice] = useState(false);

  return (
    <div>
      <button className="buy-btn" onClick={() => setShowNotice(true)}>
        {label}
      </button>
      {showNotice && (
        <div
          style={{
            marginTop: 8,
            fontSize: 11.5,
            color: 'var(--gold)',
            background: 'rgba(232,184,75,.08)',
            border: '1px solid rgba(232,184,75,.25)',
            borderRadius: 3,
            padding: '8px 10px',
            lineHeight: 1.4,
          }}
        >
          🔧 Modo demonstração — o pagamento real via PIX chega assim que o
          Mercado Pago estiver configurado.
        </div>
      )}
    </div>
  );
}
