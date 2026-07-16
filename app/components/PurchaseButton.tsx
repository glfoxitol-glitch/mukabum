'use client';

import { useEffect, useRef, useState } from 'react';

type Pedido = {
  pedidoId: number;
  pixCode: string;
  pixQrCode: string;
  expiration: string;
};

type Status = 'pending' | 'paid' | 'expired' | 'failed';

export default function PurchaseButton({ packageId, label }: { packageId: number; label: string }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [status, setStatus] = useState<Status>('pending');
  const [copied, setCopied] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  async function handleClick() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/pagamento/criar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packageId }),
      });
      const data = await res.json();
      if (res.status === 401) {
        setError('Faça login para comprar.');
        setOpen(true);
        return;
      }
      if (!res.ok) {
        setError(data.error || 'Não foi possível iniciar o pagamento.');
        setOpen(true);
        return;
      }
      setPedido(data);
      setStatus('pending');
      setOpen(true);
      startPolling(data.pedidoId);
    } catch {
      setError('Erro de conexão. Tente novamente.');
      setOpen(true);
    } finally {
      setLoading(false);
    }
  }

  function startPolling(pedidoId: number) {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/pagamento/verificar?pedidoId=${pedidoId}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.status !== 'pending') {
          setStatus(data.status);
          if (pollRef.current) clearInterval(pollRef.current);
        }
      } catch {
        // rede instável — tenta de novo no próximo tick
      }
    }, 3000);
  }

  function closeModal() {
    setOpen(false);
    setPedido(null);
    setError(null);
    setCopied(false);
    if (pollRef.current) clearInterval(pollRef.current);
  }

  async function copyCode() {
    if (!pedido) return;
    await navigator.clipboard.writeText(pedido.pixCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div>
      <button className="buy-btn" onClick={handleClick} disabled={loading}>
        {loading ? 'Gerando PIX...' : label}
      </button>

      {open && (
        <div className="pix-modal-overlay" onClick={closeModal}>
          <div className="pix-modal" onClick={(e) => e.stopPropagation()}>
            <button className="pix-modal-close" onClick={closeModal} aria-label="Fechar">
              &times;
            </button>
            <div className="pix-modal-title">Pagamento via PIX</div>

            {error && !pedido && <div className="pix-error-box">{error}</div>}

            {pedido && (
              <>
                {status === 'pending' && (
                  <>
                    <div className="pix-modal-sub">Escaneie o QR Code ou copie o código abaixo</div>
                    <div className="pix-qr-wrap">
                      <img
                        className="pix-qr-img"
                        src={`data:image/png;base64,${pedido.pixQrCode}`}
                        alt="QR Code PIX"
                      />
                    </div>
                    <div className="pix-code-box">
                      <input className="pix-code-input" readOnly value={pedido.pixCode} />
                      <button className="pix-copy-btn" onClick={copyCode}>
                        {copied ? 'Copiado!' : 'Copiar'}
                      </button>
                    </div>
                    <div className="pix-status-row">
                      <span className="pill pill-pending">Aguardando pagamento...</span>
                    </div>
                    <div className="pix-modal-hint">
                      Após o pagamento, a confirmação é automática. Não feche esta janela.
                    </div>
                  </>
                )}
                {status === 'paid' && (
                  <>
                    <div className="pix-status-row">
                      <span className="pill pill-on">Pagamento confirmado!</span>
                    </div>
                    <div className="pix-modal-hint">Seu pacote será entregue na conta em instantes.</div>
                  </>
                )}
                {status === 'expired' && (
                  <>
                    <div className="pix-status-row">
                      <span className="pill pill-off">PIX expirado</span>
                    </div>
                    <div className="pix-modal-hint">Feche esta janela e gere um novo pagamento.</div>
                  </>
                )}
                {status === 'failed' && (
                  <>
                    <div className="pix-status-row">
                      <span className="pill pill-off">Pagamento não aprovado</span>
                    </div>
                    <div className="pix-modal-hint">Feche esta janela e tente novamente.</div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
