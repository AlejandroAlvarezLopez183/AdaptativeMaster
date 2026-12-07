import React, { useState } from "react";

interface PizarraColaborativaPanelProps {
  temaSala: string;
  contenido: string;
  ultimoEditor: string;
  onChange: (nuevoContenido: string) => void;
}

export function PizarraColaborativaPanel({
  temaSala,
  contenido,
  ultimoEditor,
  onChange,
}: PizarraColaborativaPanelProps) {
  const [copiado, setCopiado] = useState(false);

  const handleCopiar = async () => {
    try {
      await navigator.clipboard.writeText(contenido);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Clipboard no disponible en origen no seguro
    }
  };

  const handleDescargarMd = () => {
    const slug = temaSala
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "apuntes-sesion";
    const header = `# Apuntes de estudio: ${temaSala}\n\n`;
    const blob = new Blob([header + contenido], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 10 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <div>
          <span style={{ fontSize: 13.5, fontWeight: 700, color: "#0F172A" }}>
            Notas compartidas del equipo
          </span>
          {ultimoEditor && (
            <span style={{ fontSize: 11.5, color: "#2563EB", fontWeight: 600, marginLeft: 10 }}>
              Editado por {ultimoEditor}
            </span>
          )}
        </div>

        <div style={{ display: "flex", gap: 6 }}>
          <button
            onClick={handleCopiar}
            style={{
              background: copiado ? "#ECFDF5" : "#F8FAFC",
              border: `1px solid ${copiado ? "#10B981" : "#CBD5E1"}`,
              color: copiado ? "#059669" : "#334155",
              borderRadius: 7,
              padding: "5px 10px",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {copiado ? "✓ Copiado" : "Copiar"}
          </button>
          <button
            onClick={handleDescargarMd}
            style={{
              background: "#EFF6FF",
              border: "1px solid #BFDBFE",
              color: "#1D4ED8",
              borderRadius: 7,
              padding: "5px 10px",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Descargar .md ↓
          </button>
        </div>
      </div>

      <textarea
        value={contenido}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Escribe aquí fórmulas, resúmenes o conclusiones clave con tu equipo..."
        style={{
          flex: 1,
          minHeight: 260,
          padding: 14,
          borderRadius: 10,
          border: "1px solid #CBD5E1",
          fontFamily: "'Fira Code', monospace",
          fontSize: 13,
          lineHeight: 1.65,
          color: "#1E293B",
          background: "#F8FAFC",
          resize: "none",
          outline: "none",
        }}
      />

      <div style={{ fontSize: 11.5, color: "#64748B" }}>
        Sincronizado en tiempo real con todos los participantes conectados. Puedes exportar los apuntes en formato Markdown antes de cerrar la sala.
      </div>
    </div>
  );
}

