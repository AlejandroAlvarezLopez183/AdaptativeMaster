import React, { useState } from "react";

interface OrdenarGameProps {
  datos: { fragmentos: string[]; orden_correcto: number[] };
  onComplete: (score: number) => void;
}

export function OrdenarGame({ datos, onComplete }: OrdenarGameProps) {
  const fragmentos = Array.isArray(datos?.fragmentos) ? datos.fragmentos : [];
  const orden_correcto =
    Array.isArray(datos?.orden_correcto) && datos.orden_correcto.length === fragmentos.length
      ? datos.orden_correcto
      : fragmentos.map((_, i) => i);

  // Estado: lista de ítems en el orden actual (Fisher-Yates evitando iniciar ya resuelto)
  const [items, setItems] = useState<number[]>(() => {
    const arr = [...Array(fragmentos.length).keys()];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (arr.length > 1 && arr.every((val, pos) => orden_correcto[pos] === val)) {
      [arr[0], arr[1]] = [arr[1], arr[0]];
    }
    return arr;
  });
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [verificado, setVerificado] = useState(false);
  const [esCorrecto, setEsCorrecto] = useState(false);

  if (fragmentos.length === 0) return null;

  const moveItem = (from: number, to: number) => {
    if (verificado || to < 0 || to >= items.length) return;
    const next = [...items];
    const [removed] = next.splice(from, 1);
    next.splice(to, 0, removed);
    setItems(next);
  };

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
          Arrastra los fragmentos o usa las flechas ↑ / ↓ para ordenarlos en la secuencia correcta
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
              {!verificado && (
                <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
                  <button
                    type="button"
                    aria-label="Subir elemento"
                    disabled={pos === 0}
                    onClick={() => moveItem(pos, pos - 1)}
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #CBD5E1",
                      color: pos === 0 ? "#CBD5E1" : "#334155",
                      borderRadius: 6,
                      width: 28,
                      height: 28,
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: pos === 0 ? "not-allowed" : "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label="Bajar elemento"
                    disabled={pos === items.length - 1}
                    onClick={() => moveItem(pos, pos + 1)}
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #CBD5E1",
                      color: pos === items.length - 1 ? "#CBD5E1" : "#334155",
                      borderRadius: 6,
                      width: 28,
                      height: 28,
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: pos === items.length - 1 ? "not-allowed" : "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    ↓
                  </button>
                  <span style={{ color: "#94A3B8", fontSize: 18, marginLeft: 4 }}>⠿</span>
                </div>
              )}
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
