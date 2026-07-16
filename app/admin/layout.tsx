"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";

const sidebarLinks = [
  { name: "Dashboard", href: "/admin/dashboard", icon: "\u2302" },
  { name: "Noticias", href: "/admin/noticias", icon: "\u270D" },
  { name: "Eventos", href: "/admin/eventos", icon: "\u2605" },
  { name: "Banners", href: "/admin/banners", icon: "\u263C" },
  { name: "Guias", href: "/admin/guias", icon: "\u2630" },
  { name: "Videos", href: "/admin/videos", icon: "\u25B6" },
  { name: "Streamers", href: "/admin/streamers", icon: "\u266A" },
  { name: "Roleta", href: "/admin/roleta", icon: "\u25CE" },
  { name: "Controle", href: "/admin/controle", icon: "\u2699" },
  { name: "Personalizar", href: "/admin/personalizar", icon: "\u2699" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (pathname === "/admin/login") {
      setChecking(false);
      setAuthorized(true);
      return;
    }
    const token = localStorage.getItem("admin_token");
    if (!token) {
      router.push("/admin/login");
    } else {
      setAuthorized(true);
    }
    setChecking(false);
  }, [pathname, router]);

  function handleLogout() {
    localStorage.removeItem("admin_token");
    router.push("/admin/login");
  }

  if (checking) {
    return (
      <div style={{
        minHeight: "100vh",
        background: "#0a0a0f",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#ff6600",
        fontFamily: "system-ui, sans-serif"
      }}>
        Carregando...
      </div>
    );
  }

  if (!authorized && pathname !== "/admin/login") {
    return null;
  }

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  return (
    <div style={{
      display: "flex",
      minHeight: "100vh",
      background: "#0a0a0f",
      fontFamily: "system-ui, sans-serif"
    }}>
      <div style={{
        width: "240px",
        background: "#12121f",
        borderRight: "1px solid #1a1a2e",
        display: "flex",
        flexDirection: "column",
        flexShrink: 0
      }}>
        <div style={{
          padding: "20px",
          borderBottom: "1px solid #1a1a2e"
        }}>
          <h2 style={{ color: "#ff6600", margin: 0, fontSize: "20px" }}>Mukabum</h2>
          <p style={{ color: "#666", margin: "5px 0 0 0", fontSize: "12px" }}>Admin Panel</p>
        </div>
        <nav style={{ flex: 1, padding: "10px" }}>
          {sidebarLinks.map((link) => {
            const isActive = pathname.startsWith(link.href);
            return (
              <a
                key={link.href}
                href={link.href}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "12px 15px",
                  borderRadius: "8px",
                  color: isActive ? "#ff6600" : "#999",
                  background: isActive ? "rgba(255,102,0,0.08)" : "transparent",
                  textDecoration: "none",
                  fontSize: "14px",
                  marginBottom: "2px",
                  transition: "all 0.2s"
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.background = "rgba(255,255,255,0.04)";
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.background = "transparent";
                }}
              >
                <span style={{ fontSize: "16px" }}>{link.icon}</span>
                {link.name}
              </a>
            );
          })}
        </nav>
        <div style={{ padding: "15px", borderTop: "1px solid #1a1a2e" }}>
          <button
            onClick={handleLogout}
            style={{
              width: "100%",
              padding: "10px",
              borderRadius: "8px",
              border: "1px solid #333",
              background: "transparent",
              color: "#ff4444",
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: "bold"
            }}
          >
            Sair
          </button>
        </div>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <header style={{
          padding: "15px 25px",
          background: "#12121f",
          borderBottom: "1px solid #1a1a2e",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between"
        }}>
          <span style={{ color: "#ccc", fontSize: "14px" }}>
            Bem-vindo, Administrador
          </span>
          <button
            onClick={handleLogout}
            style={{
              padding: "8px 16px",
              borderRadius: "6px",
              border: "1px solid #333",
              background: "transparent",
              color: "#ff4444",
              cursor: "pointer",
              fontSize: "12px"
            }}
          >
            Logout
          </button>
        </header>
        <main style={{
          flex: 1,
          padding: "25px",
          overflow: "auto",
          background: "#0a0a0f"
        }}>
          {children}
        </main>
      </div>
    </div>
  );
}
