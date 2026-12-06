import React from "react";
import { RetoPregunta } from "@adaptativemaster/shared";

interface RetoColaborativoPanelProps {
  temaSala: string;
  retos: RetoPregunta[];
  indiceReto: number;
  opcionSeleccionada: number | null;
  retoRespondido: boolean;
  retoFinalizado: boolean;
  aciertosEquipo: number;
  generandoReto: boolean;
  onGenerarReto: () => void;
  onResponder: (idx: number) => void;
  onSiguiente: () => void;
}

export function RetoColaborativoPanel({
  temaSala,
  retos,
  indiceReto,
  opcionSeleccionada,
  retoRespondido,
  retoFinalizado,
  aciertosEquipo,
  generandoReto,
  onGenerarReto,
  onResponder,
  onSiguiente,
}: RetoColaborativoPanelProps) {
  if (retos.length === 0) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "40px 20px",
          height: "100%",
          gap: 14,
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 14,
            background: "#EFF6FF",
            border: "1px solid #DBEAFE",
            color: "#2563EB",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
          }}
        >
          ✨
        </div>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0F172A" }}>
          Reto IA sobre "{temaSala}"
        </h3>
        <p style={{ margin: 0, fontSize: 13.5, color: "#64748B", maxWidth: 420, lineHeight: 1.55 }}>
          Genera un set de 5 preguntas técnicas adaptadas al tema real de esta sala. Todos los participantes conectados recibirán el mismo reto sincronizado.
        </p>
        <button
          onClick={onGenerarReto}
          disabled={generandoReto}
          style={{
            marginTop: 6,
            background: generandoReto ? "#94A3B8" : "#2563EB",
            color: "#FFFFFF",
            border: "none",
            borderRadius: 10,
            padding: "11px 22px",
            fontSize: 14,
            fontWeight: 600,
            cursor: generandoReto ? "wait" : "pointer",
            boxShadow: "0 2px 6px rgba(37,99,235,0.22)",
          }}
        >
          {generandoReto ? "Generando preguntas con IA..." : "✨ Generar reto con IA"}
        </button>
      </div>
    );
  }

  if (retoFinalizado) {
    const porcentaje = Math.round((aciertosEquipo / retos.length) * 100);
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "36px 20px",
          height: "100%",
          gap: 14,
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: "50%",
            background: porcentaje >= 60 ? "#ECFDF5" : "#FEF3C7",
            color: porcentaje >= 60 ? "#059669" : "#B45309",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 24,
            fontWeight: 800,
          }}
        >
          {porcentaje >= 60 ? "✓" : "!"}
        </div>
        <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0F172A" }}>
          ¡Reto grupal completado!
        </h3>
        <p style={{ margin: 0, fontSize: 14.5, color: "#475569" }}>
          El equipo logró{" "}
          <strong style={{ color: "#0F172A" }}>
            {aciertosEquipo} de {retos.length}
          </strong>{" "}
          aciertos ({porcentaje}%) sobre <strong>{temaSala}</strong>.
        </p>
        <button
          onClick={onGenerarReto}
          disabled={generandoReto}
          style={{
            marginTop: 8,
            background: "#2563EB",
            color: "#FFFFFF",
            border: "none",
            borderRadius: 10,
            padding: "10px 22px",
            fontSize: 13.5,
            fontWeight: 600,
            cursor: generandoReto ? "wait" : "pointer",
          }}
        >
          {generandoReto ? "Generando nuevo reto..." : "↻ Generar nuevo reto IA"}
        </button>
      </div>
    );
  }

  const retoActual = retos[indiceReto];
  const progressPct = ((indiceReto + 1) / retos.length) * 100;

  return (
    <div>
      {/* Barra superior y progreso */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 10,
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: "#2563EB",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            Pregunta {indiceReto + 1} de {retos.length}
          </span>
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              color: "#059669",
              background: "#ECFDF5",
              border: "1px solid #A7F3D0",
              padding: "2px 8px",
              borderRadius: 10,
            }}
          >
            Aciertos: {aciertosEquipo}
          </span>
        </div>
        <button
          onClick={onGenerarReto}
          disabled={generandoReto}
          style={{
            background: "#F8FAFC",
            border: "1px solid #CBD5E1",
            color: "#334155",
            borderRadius: 7,
            padding: "5px 10px",
            fontSize: 12,
            fontWeight: 600,
            cursor: generandoReto ? "wait" : "pointer",
          }}
        >
          {generandoReto ? "Generando..." : "↻ Nuevo reto IA"}
        </button>
      </div>

      <div
        style={{
          width: "100%",
          height: 6,
          background: "#F1F5F9",
          borderRadius: 4,
          overflow: "hidden",
          marginBottom: 18,
        }}
      >
        <div
          style={{
            width: `${progressPct}%`,
            height: "100%",
            background: "#2563EB",
            transition: "width 0.3s ease",
          }}
        />
      </div>

      <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", lineHeight: 1.45, margin: "0 0 18px" }}>
        {retoActual.pregunta}
      </h3>

      {/* Opciones */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 18 }}>
        {retoActual.opciones.map((opcion, idx) => {
          const seleccionada = opcionSeleccionada === idx;
          const esCorrecta = idx === retoActual.correcta;
          let bg = "#FFFFFF";
          let border = "#E2E8F0";
          let textColor = "#1E293B";

          if (retoRespondido) {
            if (esCorrecta) {
              bg = "#ECFDF5";
              border = "#10B981";
              textColor = "#065F46";
            } else if (seleccionada && !esCorrecta) {
              bg = "#FEF2F2";
              border = "#EF4444";
              textColor = "#991B1B";
            }
          } else if (seleccionada) {
            bg = "#EFF6FF";
            border = "#2563EB";
            textColor = "#1D4ED8";
          }

          return (
            <button
              key={idx}
              onClick={() => !retoRespondido && onResponder(idx)}
              disabled={retoRespondido}
              style={{
                textAlign: "left",
                padding: "13px 15px",
                background: bg,
                border: `1.5px solid ${border}`,
                borderRadius: 10,
                fontSize: 13.5,
                fontWeight: 500,
                color: textColor,
                cursor: retoRespondido ? "default" : "pointer",
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <span
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: "50%",
                  background:
                    retoRespondido && esCorrecta
                      ? "#10B981"
                      : retoRespondido && seleccionada
                      ? "#EF4444"
                      : "#F1F5F9",
                  color: retoRespondido && (esCorrecta || seleccionada) ? "#FFFFFF" : "#64748B",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {String.fromCharCode(65 + idx)}
              </span>
              <span style={{ flex: 1 }}>{opcion}</span>
            </button>
          );
        })}
      </div>

      {/* Explicación + Botón avanzar */}
      {retoRespondido && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {retoActual.explicacion && (
            <div
              style={{
                padding: "14px 16px",
                background: opcionSeleccionada === retoActual.correcta ? "#F0FDF4" : "#FFFBEB",
                border: `1px solid ${opcionSeleccionada === retoActual.correcta ? "#BBF7D0" : "#FDE68A"}`,
                borderRadius: 10,
              }}
            >
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: opcionSeleccionada === retoActual.correcta ? "#166534" : "#92400E",
                  marginBottom: 4,
                }}
              >
                {opcionSeleccionada === retoActual.correcta
                  ? "✓ ¡Respuesta correcta!"
                  : "Explicación del concepto"}
              </div>
              <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.5 }}>
                {retoActual.explicacion}
              </div>
            </div>
          )}

          <button
            onClick={onSiguiente}
            style={{
              alignSelf: "flex-start",
              background: "#2563EB",
              color: "#FFFFFF",
              border: "none",
              borderRadius: 8,
              padding: "10px 20px",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {indiceReto < retos.length - 1 ? "Siguiente pregunta →" : "Ver resumen del equipo →"}
          </button>
        </div>
      )}
    </div>
  );
}

