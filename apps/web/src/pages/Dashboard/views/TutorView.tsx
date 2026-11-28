import React, { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { iaClient, TutorChatResponse, RutaDetalle, ConversacionTutor } from "@adaptativemaster/shared";

interface TutorViewProps {
  setActive?: (v: string) => void;
  rutaId?: string | null;
  leccionId?: string | null;
}

function formatFechaRelativa(fechaStr: string): string {
  try {
    const d = new Date(fechaStr);
    const ahora = new Date();
    const diffMs = ahora.getTime() - d.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHoras = Math.floor(diffMin / 60);
    const diffDias = Math.floor(diffHoras / 24);

    if (diffMin < 2) return "Ahora";
    if (diffMin < 60) return `Hace ${diffMin} min`;
    if (diffHoras < 24 && d.getDate() === ahora.getDate()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    if (diffDias === 1) return "Ayer";
    if (diffDias < 7) return `Hace ${diffDias} d`;
    return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
  } catch {
    return "";
  }
}

export function TutorView({ setActive, rutaId, leccionId }: TutorViewProps) {
  const [mensajes, setMensajes] = useState<TutorChatResponse[]>([]);
  const [ruta, setRuta] = useState<RutaDetalle | null>(null);
  const [conversaciones, setConversaciones] = useState<ConversacionTutor[]>([]);
  const [inputMsg, setInputMsg] = useState("");
  const [busquedaHistorial, setBusquedaHistorial] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingChat, setLoadingChat] = useState(false);
  const [sending, setSending] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const [showModalNuevoChat, setShowModalNuevoChat] = useState(false);
  const [chatAEliminar, setChatAEliminar] = useState<ConversacionTutor | null>(null);
  const [eliminandoChat, setEliminandoChat] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const [activeRutaId, setActiveRutaId] = useState<string | null>(rutaId || null);
  const [activeLeccionId, setActiveLeccionId] = useState<string | null>(leccionId || null);
  const [todasLasRutas, setTodasLasRutas] = useState<{ id: string; titulo: string }[]>([]);

  // Para el modal de nuevo chat
  const [modalRutaId, setModalRutaId] = useState<string>("");
  const [modalRutaDetalle, setModalRutaDetalle] = useState<RutaDetalle | null>(null);
  const [modalLeccionId, setModalLeccionId] = useState<string>("");
  const [loadingModalRuta, setLoadingModalRuta] = useState(false);

  // Menciones state
  const [showMentions, setShowMentions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState("");
  const [mentionIndex, setMentionIndex] = useState(-1);

  const MENTIONS = [
    { id: "ruta_actual", label: "@ruta_actual", desc: "Contexto de tu ruta completa" },
    { id: "leccion_actual", label: "@leccion_actual", desc: "Contexto de la lección actual" },
    { id: "mis_errores", label: "@mis_errores", desc: "Análisis de tus fallos recientes" },
  ];

  const filteredMentions = MENTIONS.filter(m => m.id.toLowerCase().includes(mentionQuery.toLowerCase()));

  const sugerencias = [
    "Explícame los conceptos básicos de este tema",
    "Ponme un ejercicio práctico con solución",
    "¿Cuáles son las dudas más comunes en este tema?",
    "Evalúa lo que he comprendido con 2 preguntas",
  ];

  // Carga inicial de datos
  const cargarHistorialConversaciones = async (token: string) => {
    try {
      const convs = await iaClient.getConversacionesTutor(token);
      setConversaciones(convs || []);
      return convs || [];
    } catch (e) {
      console.error("Error al cargar historial de conversaciones", e);
      return [];
    }
  };

  useEffect(() => {
    const initData = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }
      setLoading(true);

      try {
        const [rutasAll, convs] = await Promise.all([
          iaClient.getRutas(token),
          cargarHistorialConversaciones(token),
        ]);

        const rutasEnCurso = rutasAll?.en_curso || [];
        setTodasLasRutas(rutasEnCurso);

        // Determinamos la ruta y lección a abrir
        let targetRutaId = rutaId;
        let targetLeccionId = leccionId;

        // Si no se pasó ruta/lección por prop, pero hay historial, abrimos la última conversación
        if (!targetLeccionId && convs.length > 0) {
          targetLeccionId = convs[0].leccion_id;
          targetRutaId = convs[0].ruta_id;
        }

        // Si aún no hay target, usamos la primera ruta disponible
        if (!targetRutaId && rutasEnCurso.length > 0) {
          targetRutaId = rutasEnCurso[0].id;
        }

        if (targetRutaId) {
          setActiveRutaId(targetRutaId);
          const rutaData = await iaClient.getRutaDetalle(targetRutaId, token);
          setRuta(rutaData);

          if (!targetLeccionId && rutaData.temario?.length > 0) {
            targetLeccionId = rutaData.temario[0].id;
          }

          if (targetLeccionId) {
            setActiveLeccionId(targetLeccionId);
            const msgsData = await iaClient.getHistorialChat(targetLeccionId, token);
            setMensajes(msgsData || []);
          }
        }
      } catch (error) {
        console.error("Error inicializando tutor:", error);
      } finally {
        setLoading(false);
      }
    };

    initData();
  }, [rutaId, leccionId]);

  // Scroll automático al cambiar mensajes
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mensajes]);

  // Cambiar a una conversación del historial
  const handleSelectConversacion = async (conv: ConversacionTutor) => {
    const token = localStorage.getItem("token");
    if (!token) return;

    if (activeLeccionId === conv.leccion_id) return;

    setLoadingChat(true);
    setActiveLeccionId(conv.leccion_id);
    setActiveRutaId(conv.ruta_id);

    try {
      // Si la ruta cambió, recargar el detalle de ruta
      if (!ruta || ruta.id !== conv.ruta_id) {
        const rutaData = await iaClient.getRutaDetalle(conv.ruta_id, token);
        setRuta(rutaData);
      }
      const msgsData = await iaClient.getHistorialChat(conv.leccion_id, token);
      setMensajes(msgsData || []);
    } catch (e) {
      console.error("Error al cargar conversación seleccionada", e);
    } finally {
      setLoadingChat(false);
    }
  };

  // Cambiar de lección desde el selector
  const handleCambiarLeccion = async (nuevaLeccionId: string) => {
    const token = localStorage.getItem("token");
    if (!token || !nuevaLeccionId) return;

    setActiveLeccionId(nuevaLeccionId);
    setLoadingChat(true);
    try {
      const msgsData = await iaClient.getHistorialChat(nuevaLeccionId, token);
      setMensajes(msgsData || []);
    } catch (e) {
      console.error("Error cambiando de lección", e);
    } finally {
      setLoadingChat(false);
    }
  };

  // Cambiar de ruta desde el selector
  const handleCambiarRuta = async (nuevaRutaId: string) => {
    const token = localStorage.getItem("token");
    if (!token || !nuevaRutaId) return;

    setLoadingChat(true);
    setActiveRutaId(nuevaRutaId);
    try {
      const rutaData = await iaClient.getRutaDetalle(nuevaRutaId, token);
      setRuta(rutaData);
      const primeraLeccion = rutaData.temario?.[0]?.id || null;
      if (primeraLeccion) {
        setActiveLeccionId(primeraLeccion);
        const msgsData = await iaClient.getHistorialChat(primeraLeccion, token);
        setMensajes(msgsData || []);
      }
    } catch (e) {
      console.error("Error cambiando de ruta", e);
    } finally {
      setLoadingChat(false);
    }
  };

  // Enviar mensaje
  const handleSend = async (text: string) => {
    if (!text.trim() || !activeLeccionId) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    const tempId = Date.now().toString();
    const userMsg: TutorChatResponse = {
      id: tempId,
      leccion_id: activeLeccionId,
      rol: "user",
      text: text,
      creado_en: new Date().toISOString(),
    };

    setMensajes((prev) => [...prev, userMsg]);
    setInputMsg("");
    setSending(true);

    try {
      const res = await iaClient.chatTutor(activeLeccionId, { text }, token);
      setMensajes((prev) => [...prev, res]);
      // Refrescar conversaciones del historial para actualizar el snippet y fecha
      cargarHistorialConversaciones(token);
    } catch (error) {
      console.error("Error al enviar mensaje", error);
    } finally {
      setSending(false);
    }
  };

  // Eliminar conversación del historial
  const handleConfirmarEliminar = async () => {
    if (!chatAEliminar) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    setEliminandoChat(true);
    try {
      await iaClient.eliminarHistorialChat(chatAEliminar.leccion_id, token);
      setConversaciones((prev) => prev.filter((c) => c.leccion_id !== chatAEliminar.leccion_id));

      // Si borramos la conversación activa, vaciamos los mensajes
      if (activeLeccionId === chatAEliminar.leccion_id) {
        setMensajes([]);
      }
      setChatAEliminar(null);
    } catch (e) {
      console.error("Error al eliminar conversación", e);
    } finally {
      setEliminandoChat(false);
    }
  };

  // Abrir modal de nuevo chat
  const handleAbrirNuevoChat = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const defaultRutaId = activeRutaId || (todasLasRutas[0]?.id || "");
    setModalRutaId(defaultRutaId);
    setShowModalNuevoChat(true);

    if (defaultRutaId) {
      setLoadingModalRuta(true);
      try {
        const rutaData = await iaClient.getRutaDetalle(defaultRutaId, token);
        setModalRutaDetalle(rutaData);
        if (rutaData.temario && rutaData.temario.length > 0) {
          setModalLeccionId(rutaData.temario[0].id);
        }
      } catch (e) {
        console.error("Error cargando temario para modal", e);
      } finally {
        setLoadingModalRuta(false);
      }
    }
  };

  const handleModalRutaChange = async (rId: string) => {
    setModalRutaId(rId);
    const token = localStorage.getItem("token");
    if (!token) return;

    setLoadingModalRuta(true);
    try {
      const rutaData = await iaClient.getRutaDetalle(rId, token);
      setModalRutaDetalle(rutaData);
      if (rutaData.temario && rutaData.temario.length > 0) {
        setModalLeccionId(rutaData.temario[0].id);
      }
    } catch (e) {
      console.error("Error cargando temario", e);
    } finally {
      setLoadingModalRuta(false);
    }
  };

  const handleConfirmarNuevoChat = async () => {
    if (!modalRutaId || !modalLeccionId) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    setShowModalNuevoChat(false);
    setLoadingChat(true);
    setActiveRutaId(modalRutaId);
    setActiveLeccionId(modalLeccionId);

    try {
      if (modalRutaDetalle && modalRutaDetalle.id === modalRutaId) {
        setRuta(modalRutaDetalle);
      } else {
        const rData = await iaClient.getRutaDetalle(modalRutaId, token);
        setRuta(rData);
      }
      const msgsData = await iaClient.getHistorialChat(modalLeccionId, token);
      setMensajes(msgsData || []);
    } catch (e) {
      console.error("Error iniciando chat", e);
    } finally {
      setLoadingChat(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSend(inputMsg);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputMsg(val);

    const words = val.split(" ");
    const lastWord = words[words.length - 1];

    if (lastWord.startsWith("@")) {
      setShowMentions(true);
      setMentionQuery(lastWord.substring(1));
      setMentionIndex(val.lastIndexOf(lastWord));
    } else {
      setShowMentions(false);
    }
  };

  const handleMentionSelect = (mentionLabel: string) => {
    if (mentionIndex !== -1) {
      const before = inputMsg.substring(0, mentionIndex);
      setInputMsg(before + mentionLabel + " ");
    }
    setShowMentions(false);
  };

  // Filtrar conversaciones según el término de búsqueda
  const conversacionesFiltradas = conversaciones.filter((c) => {
    const q = busquedaHistorial.toLowerCase();
    return (
      c.leccion_titulo.toLowerCase().includes(q) ||
      c.ruta_tema.toLowerCase().includes(q) ||
      c.ultimo_mensaje.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div style={{ color: "#64748B", textAlign: "center", padding: "80px 0", fontSize: 14 }}>
        <div style={{
          width: 36, height: 36, border: '3px solid #E2E8F0', borderTopColor: '#2563EB',
          borderRadius: '50%', margin: '0 auto 16px', animation: 'spin 1s linear infinite'
        }} />
        Conectando con tu tutor IA...
      </div>
    );
  }

  if (!ruta && todasLasRutas.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "60px 0", maxWidth: 440, margin: "0 auto" }}>
        <div style={{
          width: 56, height: 56, borderRadius: "50%", background: "#EFF6FF", color: "#2563EB",
          display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px"
        }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        </div>
        <h3 style={{ fontSize: 18, fontWeight: 700, color: "#0F172A", margin: "0 0 8px" }}>
          Aún no tienes rutas de aprendizaje
        </h3>
        <p style={{ color: "#64748B", fontSize: 14, margin: "0 0 20px" }}>
          Crea tu primera ruta para poder consultar dudas temáticas con tu Tutor IA.
        </p>
        <button
          onClick={() => setActive?.("aprendizaje")}
          style={{
            background: "#2563EB", color: "#FFFFFF", border: "none", padding: "10px 20px",
            borderRadius: 8, cursor: "pointer", fontSize: 14, fontWeight: 600
          }}
        >
          Crear una ruta
        </button>
      </div>
    );
  }

  const leccionActiva = ruta?.temario?.find((t) => t.id === activeLeccionId);

  return (
    <div
      className="animate-fade-in"
      style={{
        maxWidth: "1280px",
        width: "100%",
        margin: "0 auto",
        fontFamily: "'Open Sans', system-ui, sans-serif",
        display: "flex",
        flexDirection: "column",
        height: "calc(100vh - 120px)",
      }}
    >
      {/* Barra de cabecera con botón volver y toggle */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <button
          onClick={() => setActive?.("ruta_detalle")}
          style={{
            background: "transparent",
            border: "none",
            color: "#64748B",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: 0,
            fontSize: 13,
            fontWeight: 500,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "#0F172A")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "#64748B")}
        >
          <span>←</span> Volver al temario
        </button>

        <button
          onClick={() => setShowSidebar((prev) => !prev)}
          style={{
            background: showSidebar ? "#EFF6FF" : "#FFFFFF",
            border: `1px solid ${showSidebar ? "#BFDBFE" : "#CBD5E1"}`,
            color: showSidebar ? "#2563EB" : "#475569",
            padding: "5px 12px",
            borderRadius: 8,
            fontSize: 12,
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: 6,
            cursor: "pointer",
            transition: "all 0.15s ease",
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <line x1="9" y1="3" x2="9" y2="21" />
          </svg>
          {showSidebar ? "Ocultar historial" : "Mostrar historial de chats"}
        </button>
      </div>

      {/* Contenedor principal de 2 columnas: Historial + Chat */}
      <div
        style={{
          flex: 1,
          display: "flex",
          gap: 16,
          minHeight: 0,
          background: "#FFFFFF",
          borderRadius: 14,
          border: "1px solid #E2E8F0",
          boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
          overflow: "hidden",
        }}
      >
        {/* PANEL LATERAL: HISTORIAL DE CHATS */}
        {showSidebar && (
          <aside
            style={{
              width: "320px",
              minWidth: "280px",
              borderRight: "1px solid #E2E8F0",
              background: "#F8FAFC",
              display: "flex",
              flexDirection: "column",
              height: "100%",
            }}
          >
            {/* Cabecera del historial */}
            <div style={{ padding: "16px 16px 12px", borderBottom: "1px solid #E2E8F0" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      background: "#EFF6FF",
                      color: "#2563EB",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                  </div>
                  <div>
                    <h2 style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", margin: 0 }}>
                      Historial de chats
                    </h2>
                    <span style={{ fontSize: 11, color: "#64748B" }}>
                      {conversaciones.length} {conversaciones.length === 1 ? "conversación" : "conversaciones"}
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleAbrirNuevoChat}
                  title="Iniciar nueva consulta temática"
                  style={{
                    background: "#2563EB",
                    color: "#FFFFFF",
                    border: "none",
                    borderRadius: 7,
                    padding: "6px 10px",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    boxShadow: "0 1px 2px rgba(37,99,235,0.2)",
                  }}
                >
                  <span style={{ fontSize: 14, lineHeight: 1 }}>+</span> Nuevo
                </button>
              </div>

              {/* Buscador de chats */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  background: "#FFFFFF",
                  border: "1px solid #CBD5E1",
                  borderRadius: 8,
                  padding: "5px 10px",
                  gap: 6,
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  placeholder="Buscar en tus chats..."
                  value={busquedaHistorial}
                  onChange={(e) => setBusquedaHistorial(e.target.value)}
                  style={{
                    border: "none",
                    outline: "none",
                    background: "transparent",
                    fontSize: 12,
                    color: "#0F172A",
                    width: "100%",
                  }}
                />
                {busquedaHistorial && (
                  <button
                    onClick={() => setBusquedaHistorial("")}
                    style={{ background: "transparent", border: "none", color: "#94A3B8", cursor: "pointer", padding: 0 }}
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            {/* Lista scrollable de conversaciones */}
            <div style={{ flex: 1, overflowY: "auto", padding: "8px" }}>
              {conversacionesFiltradas.length === 0 ? (
                <div style={{ padding: "32px 16px", textAlign: "center", color: "#64748B" }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: "50%",
                      background: "#F1F5F9",
                      color: "#94A3B8",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "0 auto 12px",
                    }}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                  </div>
                  <p style={{ margin: "0 0 6px", fontSize: 13, fontWeight: 600, color: "#334155" }}>
                    {busquedaHistorial ? "No se encontraron chats" : "Sin historial aún"}
                  </p>
                  <p style={{ margin: 0, fontSize: 12, color: "#94A3B8" }}>
                    {busquedaHistorial
                      ? "Intenta con otra palabra clave"
                      : "Tus conversaciones con el tutor se guardarán aquí automáticamente."}
                  </p>
                </div>
              ) : (
                conversacionesFiltradas.map((conv) => {
                  const esActivo = activeLeccionId === conv.leccion_id;
                  return (
                    <div
                      key={conv.leccion_id}
                      onClick={() => handleSelectConversacion(conv)}
                      style={{
                        position: "relative",
                        padding: "10px 12px",
                        borderRadius: 10,
                        marginBottom: 6,
                        cursor: "pointer",
                        background: esActivo ? "#FFFFFF" : "transparent",
                        border: `1px solid ${esActivo ? "#BFDBFE" : "transparent"}`,
                        boxShadow: esActivo ? "0 2px 4px rgba(37,99,235,0.06)" : "none",
                        transition: "all 0.15s ease",
                      }}
                      onMouseEnter={(e) => {
                        if (!esActivo) e.currentTarget.style.background = "#F1F5F9";
                      }}
                      onMouseLeave={(e) => {
                        if (!esActivo) e.currentTarget.style.background = "transparent";
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 3 }}>
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            color: esActivo ? "#1D4ED8" : "#64748B",
                            background: esActivo ? "#EFF6FF" : "#E2E8F0",
                            padding: "2px 6px",
                            borderRadius: 4,
                            maxWidth: "180px",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {conv.ruta_tema}
                        </span>
                        <span style={{ fontSize: 11, color: "#94A3B8", flexShrink: 0, marginLeft: 6 }}>
                          {formatFechaRelativa(conv.ultimo_mensaje_fecha)}
                        </span>
                      </div>

                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: esActivo ? 700 : 600,
                          color: esActivo ? "#0F172A" : "#334155",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          marginBottom: 4,
                        }}
                      >
                        {conv.leccion_titulo}
                      </div>

                      <div
                        style={{
                          fontSize: 11.5,
                          color: "#64748B",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <span style={{ color: conv.rol_ultimo_mensaje === "user" ? "#2563EB" : "#059669", fontWeight: 600 }}>
                          {conv.rol_ultimo_mensaje === "user" ? "Tú:" : "IA:"}
                        </span>
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                          {conv.ultimo_mensaje.replace(/[\n#*`]/g, " ")}
                        </span>
                      </div>

                      {/* Botón eliminar al hover */}
                      <button
                        title="Eliminar este chat"
                        onClick={(e) => {
                          e.stopPropagation();
                          setChatAEliminar(conv);
                        }}
                        style={{
                          position: "absolute",
                          right: 8,
                          bottom: 8,
                          background: "transparent",
                          border: "none",
                          color: "#94A3B8",
                          cursor: "pointer",
                          padding: 4,
                          borderRadius: 4,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          opacity: 0.6,
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = "#DC2626";
                          e.currentTarget.style.opacity = "1";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = "#94A3B8";
                          e.currentTarget.style.opacity = "0.6";
                        }}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        )}

        {/* PANEL DERECHO: CONVERSACIÓN ACTIVA */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, height: "100%" }}>
          {/* Barra superior de contexto de lección */}
          <div
            style={{
              padding: "12px 20px",
              borderBottom: "1px solid #E2E8F0",
              background: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flex: 1 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: "#EFF6FF",
                  color: "#2563EB",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>

              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <h3
                    style={{
                      margin: 0,
                      fontSize: 15,
                      fontWeight: 700,
                      color: "#0F172A",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {leccionActiva?.nombre || "Consulta temática"}
                  </h3>
                  <span
                    style={{
                      background: "#ECFDF5",
                      color: "#059669",
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: 12,
                      border: "1px solid #A7F3D0",
                      flexShrink: 0,
                    }}
                  >
                    Tutor activo
                  </span>
                </div>
                <div style={{ fontSize: 12, color: "#64748B", display: "flex", alignItems: "center", gap: 6 }}>
                  <span>Ruta:</span>
                  <strong style={{ color: "#334155" }}>{ruta?.titulo || "Cargando..."}</strong>
                </div>
              </div>
            </div>

            {/* Selectores rápidos para cambiar tema */}
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <select
                  value={activeRutaId || ""}
                  onChange={(e) => handleCambiarRuta(e.target.value)}
                  style={{
                    background: "#F8FAFC",
                    border: "1px solid #CBD5E1",
                    color: "#0F172A",
                    padding: "5px 10px",
                    borderRadius: 7,
                    fontSize: 12,
                    fontWeight: 600,
                    outline: "none",
                    cursor: "pointer",
                    maxWidth: 160,
                  }}
                >
                  {todasLasRutas.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.titulo}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <select
                  value={activeLeccionId || ""}
                  onChange={(e) => handleCambiarLeccion(e.target.value)}
                  style={{
                    background: "#EFF6FF",
                    border: "1px solid #BFDBFE",
                    color: "#1D4ED8",
                    padding: "5px 10px",
                    borderRadius: 7,
                    fontSize: 12,
                    fontWeight: 600,
                    outline: "none",
                    cursor: "pointer",
                    maxWidth: 200,
                  }}
                >
                  {ruta?.temario?.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nombre}
                    </option>
                  ))}
                </select>
              </div>

              {mensajes.length > 0 && (
                <button
                  title="Vaciar mensajes de esta lección"
                  onClick={() => {
                    if (activeLeccionId && ruta) {
                      setChatAEliminar({
                        leccion_id: activeLeccionId,
                        leccion_titulo: leccionActiva?.nombre || "esta lección",
                        ruta_id: ruta.id,
                        ruta_tema: ruta.titulo,
                        ultimo_mensaje: "",
                        ultimo_mensaje_fecha: new Date().toISOString(),
                        total_mensajes: mensajes.length,
                      });
                    }
                  }}
                  style={{
                    background: "transparent",
                    border: "1px solid #E2E8F0",
                    color: "#64748B",
                    borderRadius: 7,
                    padding: "5px 8px",
                    fontSize: 12,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = "#DC2626";
                    e.currentTarget.style.borderColor = "#FCA5A5";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = "#64748B";
                    e.currentTarget.style.borderColor = "#E2E8F0";
                  }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                  Vaciar
                </button>
              )}
            </div>
          </div>

          {/* Área de mensajes */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "18px 24px",
              display: "flex",
              flexDirection: "column",
              gap: 14,
              background: "#F8FAFC",
            }}
          >
            {loadingChat ? (
              <div style={{ textAlign: "center", padding: "60px 0", color: "#64748B", fontSize: 13 }}>
                <div style={{
                  width: 28, height: 28, border: '2px solid #CBD5E1', borderTopColor: '#2563EB',
                  borderRadius: '50%', margin: '0 auto 12px', animation: 'spin 1s linear infinite'
                }} />
                Cargando conversación...
              </div>
            ) : mensajes.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748B", marginTop: "auto", marginBottom: "auto", padding: "20px" }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: "#EFF6FF",
                    color: "#2563EB",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 16px",
                  }}
                >
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="10" rx="2" />
                    <circle cx="12" cy="5" r="2" />
                    <path d="M12 7v4" />
                  </svg>
                </div>
                <h3 style={{ margin: "0 0 6px", color: "#0F172A", fontSize: 18, fontWeight: 700 }}>
                  Tutor IA Adaptativo
                </h3>
                <p style={{ margin: 0, fontSize: 14, maxWidth: 500, marginLeft: "auto", marginRight: "auto" }}>
                  ¿Tienes dudas sobre <strong>{leccionActiva?.nombre || "este tema"}</strong>? Haz una pregunta directa o prueba una sugerencia rápida.
                </p>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", marginTop: 24, maxWidth: 580, marginLeft: "auto", marginRight: "auto" }}>
                  {sugerencias.map((sug, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSend(sug)}
                      style={{
                        background: "#FFFFFF",
                        border: "1px solid #CBD5E1",
                        color: "#0F172A",
                        padding: "8px 14px",
                        borderRadius: 20,
                        fontSize: 13,
                        fontWeight: 500,
                        cursor: "pointer",
                        boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                        transition: "all 0.15s ease",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = "#2563EB";
                        e.currentTarget.style.color = "#2563EB";
                        e.currentTarget.style.background = "#EFF6FF";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = "#CBD5E1";
                        e.currentTarget.style.color = "#0F172A";
                        e.currentTarget.style.background = "#FFFFFF";
                      }}
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              mensajes.map((msg, idx) => (
                <div
                  key={msg.id || idx}
                  style={{
                    alignSelf: msg.rol === "user" ? "flex-end" : "flex-start",
                    background: msg.rol === "user" ? "#0F172A" : "#FFFFFF",
                    border: msg.rol === "user" ? "none" : "1px solid #E2E8F0",
                    padding: "14px 18px",
                    borderRadius: msg.rol === "user" ? "14px 14px 2px 14px" : "14px 14px 14px 2px",
                    maxWidth: "84%",
                    color: msg.rol === "user" ? "#FFFFFF" : "#0F172A",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                    lineHeight: 1.6,
                    fontSize: 14,
                  }}
                >
                  {/* Encabezado del remitente */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      marginBottom: 6,
                      fontSize: 11,
                      fontWeight: 700,
                      color: msg.rol === "user" ? "#94A3B8" : "#2563EB",
                    }}
                  >
                    <span>{msg.rol === "user" ? "Tú" : "Tutor IA"}</span>
                    {msg.creado_en && (
                      <span style={{ fontWeight: 400, color: msg.rol === "user" ? "#64748B" : "#94A3B8" }}>
                        · {formatFechaRelativa(msg.creado_en)}
                      </span>
                    )}
                  </div>

                  <div className="markdown-content">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm, remarkMath]}
                      rehypePlugins={[rehypeKatex]}
                      components={{
                        table: ({ children }) => (
                          <div style={{ overflowX: "auto", margin: "12px 0", borderRadius: 8, border: "1px solid #E2E8F0" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
                              {children}
                            </table>
                          </div>
                        ),
                        thead: ({ children }) => (
                          <thead style={{ background: "#F8FAFC", borderBottom: "2px solid #E2E8F0" }}>{children}</thead>
                        ),
                        th: ({ children }) => (
                          <th style={{ padding: "8px 12px", fontWeight: 600, color: "#0F172A", borderRight: "1px solid #E2E8F0" }}>
                            {children}
                          </th>
                        ),
                        td: ({ children }) => (
                          <td style={{ padding: "8px 12px", borderBottom: "1px solid #F1F5F9", borderRight: "1px solid #F1F5F9" }}>
                            {children}
                          </td>
                        ),
                      }}
                    >
                      {(() => {
                        let text = msg.text || "";
                        text = text.replace(/(\|\s*)\n\s*\n+(\s*\|)/g, "$1\n$2");
                        text = text.replace(/([^\n|])\n(\|)/g, "$1\n\n$2");
                        text = text.replace(/(\|\s*)\n([^\n|])/g, "$1\n\n$2");
                        return text;
                      })()}
                    </ReactMarkdown>
                  </div>
                </div>
              ))
            )}

            {sending && (
              <div
                style={{
                  alignSelf: "flex-start",
                  background: "#FFFFFF",
                  border: "1px solid #E2E8F0",
                  padding: "12px 18px",
                  borderRadius: "14px 14px 14px 2px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                }}
              >
                <span style={{ color: "#64748B", fontSize: 13, fontWeight: 500 }}>El tutor está respondiendo</span>
                <div style={{ display: "flex", gap: 4 }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#2563EB", animation: "pulse 1s infinite" }} />
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#2563EB", animation: "pulse 1s infinite 0.2s" }} />
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#2563EB", animation: "pulse 1s infinite 0.4s" }} />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input de Chat con menciones */}
          <div style={{ position: "relative", padding: "14px 20px", background: "#FFFFFF", borderTop: "1px solid #E2E8F0" }}>
            {showMentions && filteredMentions.length > 0 && (
              <div
                style={{
                  position: "absolute",
                  bottom: "100%",
                  left: 20,
                  marginBottom: 8,
                  background: "#FFFFFF",
                  border: "1px solid #CBD5E1",
                  borderRadius: 10,
                  padding: "6px 0",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                  zIndex: 50,
                  minWidth: 260,
                }}
              >
                <div style={{ padding: "4px 14px 6px", fontSize: 11, color: "#94A3B8", fontWeight: 600, borderBottom: "1px solid #F1F5F9", textTransform: "uppercase" }}>
                  Atajos de contexto
                </div>
                {filteredMentions.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => handleMentionSelect(m.label)}
                    style={{
                      padding: "8px 14px",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      gap: 2,
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "#F8FAFC")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <span style={{ color: "#2563EB", fontWeight: 600, fontSize: 13 }}>{m.label}</span>
                    <span style={{ color: "#64748B", fontSize: 11 }}>{m.desc}</span>
                  </div>
                ))}
              </div>
            )}

            <div
              style={{
                display: "flex",
                background: "#F8FAFC",
                border: "1px solid #CBD5E1",
                borderRadius: 12,
                padding: "6px 8px 6px 16px",
                alignItems: "center",
              }}
            >
              <input
                type="text"
                placeholder={`Pregunta sobre ${leccionActiva?.nombre || "este tema"}... (usa @ para contexto)`}
                value={inputMsg}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                disabled={sending}
                style={{
                  flex: 1,
                  border: "none",
                  background: "transparent",
                  color: "#0F172A",
                  fontSize: 14,
                  outline: "none",
                  padding: "8px 0",
                }}
              />
              <button
                onClick={() => handleSend(inputMsg)}
                disabled={sending || !inputMsg.trim()}
                style={{
                  background: sending || !inputMsg.trim() ? "#E2E8F0" : "#2563EB",
                  color: sending || !inputMsg.trim() ? "#94A3B8" : "#FFFFFF",
                  border: "none",
                  borderRadius: 8,
                  padding: "9px 18px",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: sending || !inputMsg.trim() ? "not-allowed" : "pointer",
                  transition: "all 0.15s ease",
                  boxShadow: sending || !inputMsg.trim() ? "none" : "0 1px 3px rgba(37,99,235,0.3)",
                }}
              >
                Enviar
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL NUEVA CONSULTA / NUEVO CHAT */}
      {showModalNuevoChat && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 16,
              maxWidth: 480,
              width: "100%",
              padding: "24px",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              border: "1px solid #E2E8F0",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: "#EFF6FF",
                    color: "#2563EB",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "#0F172A" }}>
                  Nueva consulta con el Tutor
                </h3>
              </div>
              <button
                onClick={() => setShowModalNuevoChat(false)}
                style={{ background: "transparent", border: "none", color: "#94A3B8", cursor: "pointer", fontSize: 20, padding: 0 }}
              >
                ×
              </button>
            </div>

            <p style={{ margin: "0 0 20px", fontSize: 13.5, color: "#64748B", lineHeight: 1.5 }}>
              Selecciona la ruta y el tema que deseas consultar con la IA. Se creará una sesión enfocada en ese contenido.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 24 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 6, textTransform: "uppercase" }}>
                  1. Ruta de aprendizaje
                </label>
                <select
                  value={modalRutaId}
                  onChange={(e) => handleModalRutaChange(e.target.value)}
                  style={{
                    width: "100%",
                    background: "#F8FAFC",
                    border: "1px solid #CBD5E1",
                    color: "#0F172A",
                    padding: "9px 12px",
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 600,
                    outline: "none",
                  }}
                >
                  {todasLasRutas.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.titulo}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 6, textTransform: "uppercase" }}>
                  2. Lección o tema a consultar
                </label>
                {loadingModalRuta ? (
                  <div style={{ padding: "10px", fontSize: 13, color: "#64748B", textAlign: "center" }}>
                    Cargando temas...
                  </div>
                ) : (
                  <select
                    value={modalLeccionId}
                    onChange={(e) => setModalLeccionId(e.target.value)}
                    style={{
                      width: "100%",
                      background: "#EFF6FF",
                      border: "1px solid #BFDBFE",
                      color: "#1D4ED8",
                      padding: "9px 12px",
                      borderRadius: 8,
                      fontSize: 13,
                      fontWeight: 600,
                      outline: "none",
                    }}
                  >
                    {modalRutaDetalle?.temario?.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nombre}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button
                onClick={() => setShowModalNuevoChat(false)}
                style={{
                  background: "#F1F5F9",
                  border: "none",
                  color: "#475569",
                  padding: "9px 16px",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmarNuevoChat}
                disabled={!modalLeccionId || loadingModalRuta}
                style={{
                  background: !modalLeccionId || loadingModalRuta ? "#CBD5E1" : "#2563EB",
                  color: "#FFFFFF",
                  border: "none",
                  padding: "9px 18px",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: !modalLeccionId || loadingModalRuta ? "not-allowed" : "pointer",
                }}
              >
                Abrir consulta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMACIÓN DE ELIMINACIÓN */}
      {chatAEliminar && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 16,
              maxWidth: 420,
              width: "100%",
              padding: "24px",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              border: "1px solid #E2E8F0",
              textAlign: "center",
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: "50%",
                background: "#FEE2E2",
                color: "#DC2626",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
            </div>

            <h3 style={{ margin: "0 0 8px", fontSize: 17, fontWeight: 700, color: "#0F172A" }}>
              ¿Eliminar esta conversación?
            </h3>
            <p style={{ margin: "0 0 20px", fontSize: 13.5, color: "#64748B", lineHeight: 1.5 }}>
              Se borrarán los mensajes del chat sobre <strong style={{ color: "#0F172A" }}>"{chatAEliminar.leccion_titulo}"</strong>. Esta acción no se puede deshacer.
            </p>

            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              <button
                disabled={eliminandoChat}
                onClick={() => setChatAEliminar(null)}
                style={{
                  background: "#F1F5F9",
                  border: "none",
                  color: "#475569",
                  padding: "9px 18px",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                disabled={eliminandoChat}
                onClick={handleConfirmarEliminar}
                style={{
                  background: "#DC2626",
                  color: "#FFFFFF",
                  border: "none",
                  padding: "9px 18px",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: eliminandoChat ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                {eliminandoChat ? "Eliminando..." : "Sí, eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
