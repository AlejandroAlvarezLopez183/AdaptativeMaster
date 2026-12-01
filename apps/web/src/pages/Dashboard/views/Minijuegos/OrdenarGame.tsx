import React, { useState } from "react";

interface OrdenarGameProps {
  datos: { fragmentos: string[]; orden_correcto: number[] };
  onComplete: (score: number) => void;
}

export function OrdenarGame({ datos, onComplete }: OrdenarGameProps) {
  const { fragmentos, orden_correcto } = datos;

  // Estado: lista de ítems en el orden actual (guardamos índices originales)
  const [items, setItems] = useState<number[]>(() =>
    [...Array(fragmentos.length).keys()].sort(() => Math.random() - 0.5)
  );
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [verificado, setVerificado] = useState(false);
  const [esCorrecto, setEsCorrecto] = useState(false);

  const handleDragStart = (i: number) => setDragIndex(i);
  const handleDragOver = (e: React.DragEvent, i: number) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === i) return;
    const newItems = [...items];
    const [removed] = newItems.splice(dragIndex, 1);
    newItems.splice(i, 0, removed);
    setItems(newItems);
    setDragIndex(i);
  };
  const handleDragEnd = () => setDragIndex(null);

  const handleVerificar = () => {
    const esOk = items.every((itemIdx, pos) => orden_correcto[pos] === itemIdx);
    setEsCorrecto(esOk);
    setVerificado(true);
    setTimeout(() => {
      onComplete(esOk ? 300 : 0);
    }, 1800);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, width: "100%", maxWidth: 680, margin: "0 auto" }}>
      <div style={{ textAlign: "center" }}>
        <p style={{ color: "#64748B", fontSize: 14, margin: 0 }}>
          Arrastra los fragmentos para ordenarlos en la secuencia correcta
        </p>
      </div>

      {/* Lista ordenable */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map((itemIdx, pos) => {
          const isCorrect = verificado && orden_correcto[pos] === itemIdx;
          const isWrong = verificado && orden_correcto[pos] !== itemIdx;
          return (
            <div
              key={itemIdx}
              draggable={!verificado}
              onDragStart={() => handleDragStart(pos)}
              onDragOver={(e) => handleDragOver(e, pos)}
              onDragEnd={handleDragEnd}
              style={{
                background: isCorrect ? "#ECFDF5" : isWrong ? "#FEF2F2" : dragIndex === pos ? "#EFF6FF" : "#F8FAFC",
                border: `1.5px solid ${isCorrect ? "#059669" : isWrong ? "#DC2626" : dragIndex === pos ? "#2563EB" : "#CBD5E1"}`,
                borderRadius: 10, padding: "14px 18px",
                display: "flex", alignItems: "center", gap: 14,
                cursor: verificado ? "default" : "grab",
                transition: "all 0.15s ease",
                userSelect: "none",
              }}
            >
              <span style={{
                color: isCorrect ? "#059669" : isWrong ? "#DC2626" : "#64748B",
                fontWeight: 700,
                minWidth: 24,
                fontSize: 13
              }}>
                {pos + 1}
              </span>
              <code style={{
                fontFamily: "'Fira Code', 'Courier New', monospace",
                fontSize: 13.5,
                color: isCorrect ? "#065F46" : isWrong ? "#991B1B" : "#0F172A",
                flex: 1, lineHeight: 1.5
              }}>
                {fragmentos[itemIdx]}
              </code>
              {!verificado && <span style={{ color: "#94A3B8", fontSize: 18 }}>⠿</span>}
              {isCorrect && <span style={{ color: "#059669", fontWeight: 700 }}>✓</span>}
              {isWrong && <span style={{ color: "#DC2626", fontWeight: 700 }}>✕</span>}
            </div>
          );
        })}
      </div>

      {verificado ? (
        <div style={{ textAlign: "center", color: esCorrecto ? "#059669" : "#DC2626", fontWeight: 700, fontSize: 16 }}>
          {esCorrecto ? "¡Orden perfecto!" : "Orden incorrecto. Inténtalo de nuevo."}
        </div>
      ) : (
        <button onClick={handleVerificar}
          style={{
            background: "#0F172A", color: "#FFFFFF", border: "none", borderRadius: 10,
            padding: "12px 36px", fontSize: 14, fontWeight: 600, cursor: "pointer",
            alignSelf: "center", transition: "all 0.15s ease"
          }}
          onMouseEnter={e => e.currentTarget.style.background = "#1E293B"}
          onMouseLeave={e => e.currentTarget.style.background = "#0F172A"}
        >
          Verificar orden →
        </button>
      )}
    </div>
  );
}
