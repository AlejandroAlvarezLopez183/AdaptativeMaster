import React, { useState } from "react";

interface Ejercicio {
  frase: string;
  respuesta: string;
  opciones: string[];
}

interface RellenarGameProps {
  datos: { ejercicios: Ejercicio[] };
  onComplete: (score: number) => void;
}

export function RellenarGame({ datos, onComplete }: RellenarGameProps) {
  const ejercicios = datos.ejercicios || [];
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const [confirmado, setConfirmado] = useState(false);

  const ejercicio = ejercicios[index];

  if (!ejercicio || !ejercicio.frase || !Array.isArray(ejercicio.opciones)) {
    return null;
  }

  const handleSeleccionar = (opcion: string) => {
    if (confirmado) return;
    setSeleccion(opcion);
  };

  const handleConfirmar = () => {
    if (!seleccion || confirmado) return;
    setConfirmado(true);
    if (seleccion === ejercicio.respuesta) {
      setScore(s => s + 100);
    }
    setTimeout(() => {
      if (index + 1 >= ejercicios.length) {
        onComplete(seleccion === ejercicio.respuesta ? score + 100 : score);
      } else {
        setIndex(i => i + 1);
        setSeleccion(null);
        setConfirmado(false);
      }
    }, 1500);
  };

  // Resaltar el ___ en la frase
  const partes = ejercicio.frase.split("___");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28, alignItems: "center", width: "100%", maxWidth: 680, margin: "0 auto" }}>
      {/* Progress */}
      <div style={{ display: "flex", justifyContent: "space-between", width: "100%", color: "#64748B", fontSize: 13.5, fontWeight: 600 }}>
        <span>Pregunta {index + 1} de {ejercicios.length}</span>
        <span style={{ color: "#2563EB" }}>{score} pts</span>
      </div>

      {/* Frase con hueco */}
      <div style={{
        background: "#F8FAFC", border: "1px solid #E2E8F0",
        borderRadius: 14, padding: "28px 24px", width: "100%", textAlign: "center"
      }}>
        <p style={{ color: "#0F172A", fontSize: 19, lineHeight: 1.75, fontWeight: 500, margin: 0 }}>
          {partes[0]}
          <span style={{
            display: "inline-block", minWidth: 110,
            borderBottom: `2.5px solid ${confirmado ? (seleccion === ejercicio.respuesta ? "#059669" : "#DC2626") : "#2563EB"}`,
            color: confirmado ? (seleccion === ejercicio.respuesta ? "#059669" : "#DC2626") : "#1D4ED8",
            padding: "0 10px", fontWeight: 700, transition: "all 0.2s"
          }}>
            {seleccion || "___"}
          </span>
          {partes.slice(1).join("___")}
        </p>
        {confirmado && (
          <p style={{ color: seleccion === ejercicio.respuesta ? "#059669" : "#DC2626", marginTop: 14, marginBottom: 0, fontSize: 13.5, fontWeight: 600 }}>
            {seleccion === ejercicio.respuesta ? "¡Correcto!" : `La respuesta correcta era: "${ejercicio.respuesta}"`}
          </p>
        )}
      </div>

      {/* Opciones */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, width: "100%" }}>
        {ejercicio.opciones.map((op, opIdx) => {
          let bg = "#FFFFFF";
          let border = "#CBD5E1";
          let color = "#0F172A";
          if (confirmado) {
            if (op === ejercicio.respuesta) { bg = "#ECFDF5"; border = "#059669"; color = "#047857"; }
            else if (op === seleccion) { bg = "#FEF2F2"; border = "#DC2626"; color = "#B91C1C"; }
            else { bg = "#F8FAFC"; border = "#E2E8F0"; color = "#94A3B8"; }
          } else if (op === seleccion) {
            bg = "#EFF6FF"; border = "#2563EB"; color = "#1D4ED8";
          }
          return (
            <button key={`${op}-${opIdx}`} onClick={() => handleSeleccionar(op)} disabled={confirmado}
              style={{
                background: bg, border: `1.5px solid ${border}`, borderRadius: 10, padding: "14px 16px",
                color, fontSize: 15, fontWeight: 600, cursor: confirmado ? "default" : "pointer",
                transition: "all 0.15s ease"
              }}>
              {op}
            </button>
          );
        })}
      </div>

      {/* Confirmar */}
      <button
        onClick={handleConfirmar}
        disabled={!seleccion || confirmado}
        style={{
          background: seleccion && !confirmado ? "#0F172A" : "#F1F5F9",
          color: seleccion && !confirmado ? "#FFFFFF" : "#94A3B8",
          border: "none", borderRadius: 10, padding: "12px 36px",
          fontSize: 14, fontWeight: 600, cursor: seleccion && !confirmado ? "pointer" : "not-allowed",
          transition: "all 0.15s ease"
        }}>
        Confirmar →
      </button>
    </div>
  );
}
