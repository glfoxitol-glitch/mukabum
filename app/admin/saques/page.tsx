"use client";

import { useEffect, useState } from "react";

type Saque = {
  id: number;
  account: string;
  amount: number;
  fee: number;
  net_amount: number;
  pix_key: string;
  pix_key_type: string;
  status: string;
  mp_payment_id: string | null;
  created_at: string;
  paid_at: string | null;
};

const STATUS_COLOR: Record<string, string> = {
  paid: "#4CAF50",
  pending: "#e8b84b",
  failed: "#ff4444",
};

const STATUS_LABEL: Record<string, string> = {
  paid: "Pago",
  pending: "Pendente",
  failed: "Falhou",
};

export default function AdminSaquesPage() {
  const [saques, setSaques] = useState<Saque[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchSaques();
  }, []);

  async function fetchSaques() {
    try {
      const token = localStorage.getItem("admin_token");
      const res = await fetch("/api/admin/saques", {
        headers: { Authorization: "Bearer " + (token || "") },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro");
      setSaques(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const total = saques.reduce((acc, s) => acc + Number(s.amount), 0);
  const totalFee = saques.reduce((acc, s) => acc + Number(s.fee), 0);

  if (loading) {
    return <div style={{ color: "#888", textAlign: "center", marginTop: "100px" }}>Carregando...</div>;
  }

  if (error) {
    return <div style={{ color: "#ff4444", textAlign: "center", marginTop: "100px" }}>Erro: {error}</div>;
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "25px" }}>
        <h1 style={{ color: "#fff", fontSize: "24px", margin: 0 }}>Saques</h1>
        <span style={{ color: "#888", fontSize: "13px" }}>
          {saques.length} saques · R$ {total.toFixed(2)} sacados · R$ {totalFee.toFixed(2)} em taxas
        </span>
      </div>

      <div style={{ background: "#12121f", border: "1px solid #1a1a2e", borderRadius: "10px", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "rgba(255,255,255,0.03)" }}>
              {["Data", "Conta", "Valor", "Taxa", "Líquido", "Chave PIX", "Status"].map((h) => (
                <th key={h} style={{ textAlign: "left", padding: "12px 16px", color: "#888", fontSize: "12px", fontWeight: 600 }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {saques.map((s) => (
              <tr key={s.id} style={{ borderTop: "1px solid #1a1a2e" }}>
                <td style={{ padding: "12px 16px", color: "#ccc", fontSize: "13px" }}>
                  {s.created_at?.substring(0, 16).replace("T", " ")}
                </td>
                <td style={{ padding: "12px 16px", color: "#fff", fontSize: "13px", fontWeight: 600 }}>{s.account}</td>
                <td style={{ padding: "12px 16px", color: "#ccc", fontSize: "13px" }}>R$ {Number(s.amount).toFixed(2)}</td>
                <td style={{ padding: "12px 16px", color: "#ccc", fontSize: "13px" }}>R$ {Number(s.fee).toFixed(2)}</td>
                <td style={{ padding: "12px 16px", color: "#4CAF50", fontSize: "13px", fontWeight: 600 }}>
                  R$ {Number(s.net_amount).toFixed(2)}
                </td>
                <td style={{ padding: "12px 16px", color: "#888", fontSize: "12px" }}>
                  {s.pix_key_type}: {s.pix_key}
                </td>
                <td style={{ padding: "12px 16px" }}>
                  <span style={{ color: STATUS_COLOR[s.status] || "#888", fontSize: "12px", fontWeight: 600 }}>
                    {STATUS_LABEL[s.status] || s.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {saques.length === 0 && (
          <p style={{ color: "#888", textAlign: "center", padding: "30px" }}>Nenhum saque solicitado ainda.</p>
        )}
      </div>
    </div>
  );
}
