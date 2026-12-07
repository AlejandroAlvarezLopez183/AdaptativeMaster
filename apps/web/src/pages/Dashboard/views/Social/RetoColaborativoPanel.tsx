import React from "react";
import { RetoPregunta } from "@adaptativemaster/shared";

export interface DueloPuntaje {
  user_id: string;
  nombre: string;
  puntos: number;
  aciertos: number;
  ultima_ronda_ok?: boolean;
}

interface RetoColaborativoPanelProps {
  temaSala: string;
  retos: RetoPregunta[];
  indiceReto: number;
  opcionSeleccionada: number | null;
  retoRespondido: boolean;
  retoFinalizado: boolean;
  aciertosEquipo: number;
  generandoReto: boolean;
  modoReto: "equipo" | "duelo";
  puntajesDuelo: DueloPuntaje[];
  respondieronCount: number;
  totalParticipantes: number;
  currentUserId?: string;
  puedeAvanzarDuelo?: boolean;
  onCambiarModo: (modo: "equipo" | "duelo") => void;
  onGenerarReto: () => void;
  onResponder: (idx: number) => void;
  onSiguiente: () => void;
}

function TablaPosicionesDuelo({
  puntajes,
  currentUserId,
  titulo,
}: {
  puntajes: DueloPuntaje[];
  currentUserId?: string;
  titulo: string;
}) {
  const ordenados = [...puntajes].sort(
    (a, b) => b.puntos - a.puntos || b.aciertos - a.aciertos
  );

  return (
    <div
      style={{
        background: "#F8FAFC",
        border: "1px solid #E2E8F0",
        borderRadius: 10,
        padding: "12px 14px",
        width: "100%",
        textAlign: "left",
      }}
    >
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: "#334155",
          textTransform: "uppercase",
          letterSpacing: "0.04em",
          marginBottom: 8,
        }}
      >
        {titulo}
      </div>
      {ordenados.length === 0 ? (
        <p style={{ margin: 0, fontSize: 12.5, color: "#64748B" }}>
          Aún no hay respuestas registradas en este duelo.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {ordenados.map((item, idx) => {
            const esYo = currentUserId && item.user_id === currentUserId;
            return (
              <div
                key={item.user_id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "7px 10px",
                  borderRadius: 8,
                  background: esYo ? "#EFF6FF" : "#FFFFFF",
                  border: `1px solid ${esYo ? "#BFDBFE" : "#E2E8F0"}`,
                  fontSize: 13,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span
                    style={{
                      minWidth: 24,
                      fontWeight: 800,
                      color: idx === 0 ? "#1D4ED8" : "#64748B",
                      fontSize: 12,
                    }}
                  >
                    #{idx + 1}
                  </span>
                  <span style={{ fontWeight: esYo ? 700 : 600, color: "#0F172A" }}>
                    {item.nombre}
                    {esYo ? " (Tú)" : ""}
                  </span>
                  {typeof item.ultima_ronda_ok === "boolean" && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: "1px 6px",
                        borderRadius: 6,
                        background: item.ultima_ronda_ok ? "#ECFDF5" : "#FEF2F2",
                        color: item.ultima_ronda_ok ? "#059669" : "#DC2626",
                      }}
                    >
                      {item.ultima_ronda_ok ? "Acertó" : "Falló"}
                    </span>
                  )}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 12, color: "#64748B" }}>
                    {item.aciertos} {item.aciertos === 1 ? "acierto" : "aciertos"}
                  </span>
                  <span
                    style={{
                      fontWeight: 800,
                      color: "#0F172A",
                      fontSize: 13,
                      minWidth: 58,
                      textAlign: "right",
                    }}
                  >
                    {item.puntos} pts
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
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
  modoReto,
  puntajesDuelo,
  respondieronCount,
  totalParticipantes,
  currentUserId,
  puedeAvanzarDuelo = true,
  onCambiarModo,
  onGenerarReto,
  onResponder,
  onSiguiente,
}: RetoColaborativoPanelProps) {
  const renderSelectorModo = () => (
    <div
      style={{
        display: "inline-flex",
        background: "#F1F5F9",
        border: "1px solid #E2E8F0",
        borderRadius: 8,
        padding: 3,
        gap: 2,
      }}
    >
      <button
        type="button"
        onClick={() => modoReto !== "equipo" && onCambiarModo("equipo")}
        style={{
          background: modoReto === "equipo" ? "#FFFFFF" : "transparent",
          color: modoReto === "equipo" ? "#0F172A" : "#64748B",
          border: "none",
          borderRadius: 6,
          padding: "5px 11px",
          fontSize: 12,
          fontWeight: 700,
          cursor: "pointer",
          boxShadow: modoReto === "equipo" ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
        }}
      >
        Modo Equipo
      </button>
      <button
        type="button"
        onClick={() => modoReto !== "duelo" && onCambiarModo("duelo")}
        style={{
          background: modoReto === "duelo" ? "#FFFFFF" : "transparent",
          color: modoReto === "duelo" ? "#2563EB" : "#64748B",
          border: "none",
          borderRadius: 6,
          padding: "5px 11px",
          fontSize: 12,
          fontWeight: 700,
          cursor: "pointer",
          boxShadow: modoReto === "duelo" ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
        }}
      >
        Modo Duelo
      </button>
    </div>
  );

  if (retos.length === 0) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "32px 20px",
          height: "100%",
          gap: 14,
        }}
      >
        {renderSelectorModo()}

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
            fontSize: 15,
            fontWeight: 800,
          }}
        >
          IA
        </div>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0F172A" }}>
          Reto IA sobre "{temaSala}"
        </h3>
        <p style={{ margin: 0, fontSize: 13.5, color: "#64748B", maxWidth: 430, lineHeight: 1.55 }}>
          {modoReto === "duelo"
            ? "En Modo Duelo cada participante responde por su cuenta y suma puntos por acierto y rapidez (+120 pts al primer acierto de la ronda, +100 pts al resto)."
            : "Genera un set de 5 preguntas técnicas adaptadas al tema real de esta sala. Todos los participantes conectados recibirán el mismo reto sincronizado."}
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
          {generandoReto ? "Generando preguntas con IA..." : "Generar reto con IA"}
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
          padding: "24px 16px",
          height: "100%",
          gap: 14,
        }}
      >
        {renderSelectorModo()}

        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: "50%",
            background: modoReto === "duelo" || porcentaje >= 60 ? "#ECFDF5" : "#FEF3C7",
            color: modoReto === "duelo" || porcentaje >= 60 ? "#059669" : "#B45309",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
            fontWeight: 800,
          }}
        >
          {modoReto === "duelo" || porcentaje >= 60 ? "✓" : "!"}
        </div>

        <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: "#0F172A" }}>
          {modoReto === "duelo" ? "Duelo completado" : "Reto grupal completado"}
        </h3>

        {modoReto === "duelo" ? (
          <div style={{ width: "100%", maxWidth: 460 }}>
            <TablaPosicionesDuelo
              puntajes={puntajesDuelo}
              currentUserId={currentUserId}
              titulo="Tabla de posiciones final"
            />
          </div>
        ) : (
          <p style={{ margin: 0, fontSize: 14.5, color: "#475569" }}>
            El equipo logró{" "}
            <strong style={{ color: "#0F172A" }}>
              {aciertosEquipo} de {retos.length}
            </strong>{" "}
            aciertos ({porcentaje}%) sobre <strong>{temaSala}</strong>.
          </p>
        )}

        <button
          onClick={onGenerarReto}
          disabled={generandoReto}
          style={{
            marginTop: 6,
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
  if (!retoActual) return null;
  const progressPct = ((indiceReto + 1) / retos.length) * 100;

  return (
    <div>
      {/* Barra superior: modo, pregunta, estado y botón nuevo reto */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {renderSelectorModo()}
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
          {modoReto === "duelo" ? (
            <span
              style={{
                fontSize: 11.5,
                fontWeight: 700,
                color: "#1D4ED8",
                background: "#EFF6FF",
                border: "1px solid #BFDBFE",
                padding: "2px 8px",
                borderRadius: 10,
              }}
            >
              Respondieron: {respondieronCount}/{Math.max(1, totalParticipantes)}
            </span>
          ) : (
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
          )}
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

      {/* Explicación + Tabla de posiciones (en Modo Duelo) + Botón avanzar */}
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
                  ? "✓ Respuesta correcta"
                  : "Explicación del concepto"}
              </div>
              <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.5 }}>
                {retoActual.explicacion}
              </div>
            </div>
          )}

          {modoReto === "duelo" && (
            <TablaPosicionesDuelo
              puntajes={puntajesDuelo}
              currentUserId={currentUserId}
              titulo="Tabla de posiciones en vivo"
            />
          )}

          {modoReto === "duelo" && !puedeAvanzarDuelo ? (
            <div style={{ fontSize: 12.5, color: "#64748B", fontWeight: 600 }}>
              Esperando a que el anfitrión avance a la siguiente pregunta...
            </div>
          ) : (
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
              {indiceReto < retos.length - 1
                ? "Siguiente pregunta →"
                : modoReto === "duelo"
                ? "Ver podio final →"
                : "Ver resumen del equipo →"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
