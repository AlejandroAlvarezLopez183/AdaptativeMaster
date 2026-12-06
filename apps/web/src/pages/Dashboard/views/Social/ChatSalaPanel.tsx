import React, { useEffect, useRef, useState } from "react";
import { MensajeSesionResponse, ParticipanteInfo } from "@adaptativemaster/shared";

interface ChatSalaPanelProps {
  user?: any;
  creadorId: string;
  participantes: ParticipanteInfo[];
  mensajes: MensajeSesionResponse[];
  usuariosEscribiendo: string[];
  onEnviarMensaje: (texto: string) => Promise<void>;
  onTypingChange: (escribiendo: boolean) => void;
}

export function ChatSalaPanel({
  user,
  creadorId,
  participantes,
  mensajes,
  usuariosEscribiendo,
  onEnviarMensaje,
  onTypingChange,
}: ChatSalaPanelProps) {
  const [nuevoMensaje, setNuevoMensaje] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mensajes, usuariosEscribiendo]);

  const handleInputChange = (val: string) => {
    setNuevoMensaje(val);

    if (val.trim().length > 0) {
      if (!isTypingRef.current) {
        isTypingRef.current = true;
        onTypingChange(true);
      }
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        isTypingRef.current = false;
        onTypingChange(false);
      }, 2000);
    } else if (isTypingRef.current) {
      isTypingRef.current = false;
      onTypingChange(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const texto = nuevoMensaje.trim();
    if (!texto) return;
    setNuevoMensaje("");
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onTypingChange(false);
    }
    await onEnviarMensaje(texto);
  };

  return (
    <div
      style={{
        background: "#FFFFFF",
        border: "1px solid #E2E8F0",
        borderRadius: 14,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
        minHeight: 420,
      }}
    >
      {/* Cabecera de Participantes */}
      <div
        style={{
          padding: "12px 16px",
          background: "#F8FAFC",
          borderBottom: "1px solid #E2E8F0",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#0F172A" }}>
            En la sala ({participantes.length})
          </span>
          <span style={{ fontSize: 11, color: "#64748B", fontWeight: 600 }}>Chat grupal</span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {participantes.map((p) => {
            const esAnfitrion = p.usuario_id === creadorId;
            return (
              <span
                key={p.id || p.usuario_id}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  background: "#FFFFFF",
                  border: "1px solid #E2E8F0",
                  borderRadius: 14,
                  padding: "3px 9px",
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: "#334155",
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: p.conectado ? "#10B981" : "#94A3B8",
                  }}
                />
                {p.nombre}
                {esAnfitrion && (
                  <span style={{ fontSize: 10, color: "#2563EB", fontWeight: 700 }}>· Anfitrión</span>
                )}
              </span>
            );
          })}
        </div>
      </div>

      {/* Historial de Mensajes */}
      <div
        style={{
          flex: 1,
          padding: "14px 16px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        {mensajes.length === 0 ? (
          <div style={{ textAlign: "center", color: "#94A3B8", fontSize: 13, margin: "auto" }}>
            No hay mensajes aún. ¡Saluda a tu equipo para empezar!
          </div>
        ) : (
          mensajes.map((m) => {
            const esMio = Boolean(user && (m.usuario_id === user.id || m.usuario_nombre === user.nombre));
            return (
              <div
                key={m.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: esMio ? "flex-end" : "flex-start",
                }}
              >
                <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: 2 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: esMio ? "#2563EB" : "#334155" }}>
                    {esMio ? "Tú" : m.usuario_nombre}
                  </span>
                  <span style={{ fontSize: 10, color: "#94A3B8" }}>
                    {new Date(m.enviado_en).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <div
                  style={{
                    maxWidth: "85%",
                    padding: "8px 13px",
                    borderRadius: esMio ? "12px 12px 2px 12px" : "12px 12px 12px 2px",
                    background: esMio ? "#2563EB" : "#F1F5F9",
                    color: esMio ? "#FFFFFF" : "#0F172A",
                    fontSize: 13.5,
                    lineHeight: 1.45,
                    wordBreak: "break-word",
                  }}
                >
                  {m.text}
                </div>
              </div>
            );
          })
        )}

        {usuariosEscribiendo.length > 0 && (
          <div style={{ fontSize: 12, color: "#64748B", fontStyle: "italic", padding: "2px 4px" }}>
            {usuariosEscribiendo.join(", ")}{" "}
            {usuariosEscribiendo.length === 1 ? "está escribiendo..." : "están escribiendo..."}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input de Mensaje */}
      <form
        onSubmit={handleSubmit}
        style={{
          padding: "10px 14px",
          borderTop: "1px solid #E2E8F0",
          display: "flex",
          gap: 8,
          background: "#FFFFFF",
        }}
      >
        <input
          type="text"
          placeholder="Escribe un mensaje al grupo..."
          value={nuevoMensaje}
          onChange={(e) => handleInputChange(e.target.value)}
          style={{
            flex: 1,
            padding: "9px 12px",
            borderRadius: 8,
            border: "1px solid #CBD5E1",
            fontSize: 13,
            outline: "none",
            color: "#0F172A",
          }}
        />
        <button
          type="submit"
          disabled={!nuevoMensaje.trim()}
          style={{
            background: nuevoMensaje.trim() ? "#2563EB" : "#E2E8F0",
            color: nuevoMensaje.trim() ? "#FFFFFF" : "#94A3B8",
            border: "none",
            borderRadius: 8,
            padding: "0 16px",
            fontWeight: 600,
            fontSize: 13,
            cursor: nuevoMensaje.trim() ? "pointer" : "not-allowed",
          }}
        >
          Enviar
        </button>
      </form>
    </div>
  );
}

