import React, { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { MensajeSesionResponse, ParticipanteInfo } from "@adaptativemaster/shared";

interface ChatSalaPanelProps {
  user?: any;
  creadorId: string;
  participantes: ParticipanteInfo[];
  mensajes: MensajeSesionResponse[];
  usuariosEscribiendo: string[];
  tutorEscribiendo?: boolean;
  onEnviarMensaje: (texto: string) => Promise<void>;
  onTypingChange: (escribiendo: boolean) => void;
}

function formatHoraUtc(iso: string): string {
  if (!iso) return "";
  const hasTz = /[zZ]|[+-]\d{2}:\d{2}$/.test(iso);
  const d = new Date(hasTz ? iso : `${iso}Z`);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function ChatSalaPanel({
  user,
  creadorId,
  participantes,
  mensajes,
  usuariosEscribiendo,
  tutorEscribiendo = false,
  onEnviarMensaje,
  onTypingChange,
}: ChatSalaPanelProps) {
  const [nuevoMensaje, setNuevoMensaje] = useState("");
  const messagesListRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    const el = messagesListRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [mensajes, usuariosEscribiendo, tutorEscribiendo]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, []);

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

  const handleInsertarTutor = () => {
    if (!nuevoMensaje.toLowerCase().includes("@tutor")) {
      setNuevoMensaje((prev) => (prev.trim() ? `@tutor ${prev}` : "@tutor "));
    }
    inputRef.current?.focus();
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
        height: "clamp(460px, calc(100vh - 250px), 680px)",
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
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#0F172A" }}>
            En la sala ({participantes.length})
          </span>
          <span style={{ fontSize: 11, color: "#2563EB", fontWeight: 600 }}>
            Usa @tutor para consultar a la IA
          </span>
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
        ref={messagesListRef}
        style={{
          flex: 1,
          minHeight: 0,
          padding: "14px 16px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        {mensajes.length === 0 ? (
          <div style={{ textAlign: "center", color: "#94A3B8", fontSize: 13, margin: "auto", padding: "0 12px" }}>
            No hay mensajes aún. ¡Saluda a tu equipo o escribe <strong>@tutor</strong> seguido de una duda!
          </div>
        ) : (
          mensajes.map((m) => {
            const esTutor = Boolean(m.es_tutor_ia || m.usuario_id === "tutor-ia");
            const esMio = !esTutor && Boolean(user && m.usuario_id === user.id);

            if (esTutor) {
              return (
                <div
                  key={m.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    width: "100%",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        background: "#EEF2FF",
                        color: "#4338CA",
                        border: "1px solid #C7D2FE",
                        padding: "1px 8px",
                        borderRadius: 10,
                      }}
                    >
                      Tutor IA
                    </span>
                    <span style={{ fontSize: 10, color: "#94A3B8" }}>
                      {formatHoraUtc(m.enviado_en)}
                    </span>
                  </div>
                  <div
                    className="markdown-content"
                    style={{
                      maxWidth: "94%",
                      padding: "12px 15px",
                      borderRadius: "12px 12px 12px 2px",
                      background: "#F5F7FF",
                      border: "1px solid #C7D2FE",
                      color: "#0F172A",
                      fontSize: 13.5,
                      lineHeight: 1.55,
                      wordBreak: "break-word",
                    }}
                  >
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm, remarkMath]}
                      rehypePlugins={[rehypeKatex]}
                    >
                      {m.text}
                    </ReactMarkdown>
                  </div>
                </div>
              );
            }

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
                    {formatHoraUtc(m.enviado_en)}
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

        {tutorEscribiendo && (
          <div
            style={{
              alignSelf: "flex-start",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              background: "#EEF2FF",
              border: "1px solid #C7D2FE",
              color: "#4338CA",
              padding: "7px 12px",
              borderRadius: 10,
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            <span>Tutor IA está analizando la duda...</span>
          </div>
        )}

        {usuariosEscribiendo.length > 0 && (
          <div style={{ fontSize: 12, color: "#64748B", fontStyle: "italic", padding: "2px 4px" }}>
            {usuariosEscribiendo.join(", ")}{" "}
            {usuariosEscribiendo.length === 1 ? "está escribiendo..." : "están escribiendo..."}
          </div>
        )}
      </div>

      {/* Input de Mensaje + Atajo @tutor */}
      <form
        onSubmit={handleSubmit}
        style={{
          padding: "10px 12px",
          borderTop: "1px solid #E2E8F0",
          display: "flex",
          gap: 6,
          background: "#FFFFFF",
          alignItems: "center",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={handleInsertarTutor}
          title="Invocar al Tutor IA en el chat grupal"
          style={{
            background: "#EEF2FF",
            border: "1px solid #C7D2FE",
            color: "#4338CA",
            borderRadius: 8,
            padding: "8px 10px",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          @tutor
        </button>
        <input
          ref={inputRef}
          type="text"
          placeholder="Escribe al grupo o usa @tutor..."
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
            minWidth: 0,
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
            padding: "9px 14px",
            fontWeight: 600,
            fontSize: 13,
            cursor: nuevoMensaje.trim() ? "pointer" : "not-allowed",
            flexShrink: 0,
          }}
        >
          Enviar
        </button>
      </form>
    </div>
  );
}
