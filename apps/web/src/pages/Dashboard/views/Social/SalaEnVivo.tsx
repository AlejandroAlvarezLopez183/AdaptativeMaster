import React, { useEffect, useRef, useState } from "react";
import {
  getWsBaseUrl,
  MensajeSesionResponse,
  RetoPregunta,
  SesionDetalleResponse,
  sesionesClient,
} from "@adaptativemaster/shared";
import { PomodoroGrupal, PomodoroState } from "./PomodoroGrupal";
import { ChatSalaPanel } from "./ChatSalaPanel";
import { PizarraColaborativaPanel } from "./PizarraColaborativaPanel";
import { RetoColaborativoPanel } from "./RetoColaborativoPanel";

interface SalaEnVivoProps {
  user?: any;
  token: string;
  salaInicial: SesionDetalleResponse;
  noticeInicial?: string;
  onSalir: (mensajeAviso?: string) => void;
}

export function SalaEnVivo({
  user,
  token,
  salaInicial,
  noticeInicial,
  onSalir,
}: SalaEnVivoProps) {
  const [sala, setSala] = useState<SesionDetalleResponse>(salaInicial);
  const [mensajes, setMensajes] = useState<MensajeSesionResponse[]>(
    salaInicial.mensajes_recientes || []
  );
  const [salaTab, setSalaTab] = useState<"reto" | "notas">("reto");
  const [wsStatus, setWsStatus] = useState<"connecting" | "connected" | "reconnecting">("connecting");
  const [copiado, setCopiado] = useState(false);
  const [notice, setNotice] = useState(noticeInicial || "");
  const [errorMsg, setErrorMsg] = useState("");
  const [finalizando, setFinalizando] = useState(false);

  // Estado del Reto IA
  const [retos, setRetos] = useState<RetoPregunta[]>([]);
  const [generandoReto, setGenerandoReto] = useState(false);
  const [indiceReto, setIndiceReto] = useState(0);
  const [opcionSeleccionada, setOpcionSeleccionada] = useState<number | null>(null);
  const [retoRespondido, setRetoRespondido] = useState(false);
  const [retoFinalizado, setRetoFinalizado] = useState(false);
  const [aciertosEquipo, setAciertosEquipo] = useState(0);

  // Estado de Pizarra
  const [apuntes, setApuntes] = useState<string>("• Apuntes compartidos de la sesión:\n");
  const [ultimoEditorPizarra, setUltimoEditorPizarra] = useState("");
  const pizarraTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Estado de Pomodoro grupal
  const [pomodoro, setPomodoro] = useState<PomodoroState>({
    modo: "estudio",
    segundosRestantes: 25 * 60,
    corriendo: false,
  });

  // Usuarios escribiendo en chat
  const [typingMap, setTypingMap] = useState<Record<string, string>>({});

  // Refs WS y reconexión
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const manualCloseRef = useRef(false);

  useEffect(() => {
    if (noticeInicial) {
      const t = setTimeout(() => setNotice(""), 5000);
      return () => clearTimeout(t);
    }
  }, [noticeInicial]);

  useEffect(() => {
    manualCloseRef.current = false;
    reconnectAttemptsRef.current = 0;

    const connect = () => {
      if (manualCloseRef.current) return;
      setWsStatus(reconnectAttemptsRef.current > 0 ? "reconnecting" : "connecting");

      const wsUrl = `${getWsBaseUrl()}/sesiones/ws/${salaInicial.id}?token=${token}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        reconnectAttemptsRef.current = 0;
        setWsStatus("connected");
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === "nuevo_mensaje" && data.mensaje) {
            setMensajes((prev) =>
              prev.some((m) => m.id === data.mensaje.id) ? prev : [...prev, data.mensaje]
            );
          } else if (data.type === "usuario_conectado" || data.type === "usuario_desconectado") {
            if (Array.isArray(data.usuarios)) {
              setSala((prev) => ({
                ...prev,
                participantes: data.usuarios.map((u: any) => ({
                  id: u.id,
                  usuario_id: u.id,
                  nombre: u.nombre,
                  conectado: true,
                  unido_en: new Date().toISOString(),
                })),
              }));
            }
          } else if (data.type === "usuario_escribiendo") {
            if (user && data.user_id === user.id) return;
            setTypingMap((prev) => {
              const next = { ...prev };
              if (data.escribiendo) {
                next[data.user_id] = data.user_name || "Compañero";
              } else {
                delete next[data.user_id];
              }
              return next;
            });
          } else if (data.type === "retos_generados" && Array.isArray(data.preguntas)) {
            setRetos(data.preguntas);
            setIndiceReto(0);
            setOpcionSeleccionada(null);
            setRetoRespondido(false);
            setRetoFinalizado(false);
            setAciertosEquipo(0);
            setGenerandoReto(false);
          } else if (data.type === "reto_actualizado" && data.payload) {
            if (data.payload.finalizado) {
              setRetoFinalizado(true);
            } else {
              if (typeof data.payload.indice === "number") {
                setIndiceReto(data.payload.indice);
              }
              if (typeof data.payload.opcion === "number") {
                setOpcionSeleccionada(data.payload.opcion);
                setRetoRespondido(true);
                if (typeof data.payload.aciertos === "number") {
                  setAciertosEquipo(data.payload.aciertos);
                }
              } else if (data.payload.opcion === null) {
                setOpcionSeleccionada(null);
                setRetoRespondido(false);
              }
            }
          } else if (data.type === "pizarra_actualizada" && typeof data.contenido === "string") {
            if (!user || data.emisor_id !== user.id) {
              setApuntes(data.contenido);
              if (data.emisor_nombre && data.emisor_nombre !== "Sistema") {
                setUltimoEditorPizarra(data.emisor_nombre);
              }
            }
          } else if (data.type === "pomodoro_actualizado") {
            let segs = Number(data.segundos_restantes ?? 1500);
            if (data.corriendo && data.actualizado_en) {
              const elapsed = Math.floor((Date.now() - new Date(data.actualizado_en).getTime()) / 1000);
              if (elapsed > 0) segs = Math.max(0, segs - elapsed);
            }
            setPomodoro({
              modo: data.modo === "descanso" ? "descanso" : "estudio",
              segundosRestantes: segs,
              corriendo: Boolean(data.corriendo) && segs > 0,
              ultimoEditor: data.emisor_nombre,
            });
          } else if (data.type === "sala_finalizada") {
            manualCloseRef.current = true;
            ws.close();
            onSalir(data.message || "La sala fue finalizada por su creador.");
          }
        } catch {
          // Ignorar payloads no JSON
        }
      };

      ws.onclose = (ev) => {
        if (manualCloseRef.current || ev.code === 1008) return;
        setWsStatus("reconnecting");
        const delay = Math.min(8000, 1200 * Math.pow(1.6, reconnectAttemptsRef.current));
        reconnectAttemptsRef.current += 1;
        reconnectTimerRef.current = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        // onclose gestionará el reintento
      };
    };

    connect();

    return () => {
      manualCloseRef.current = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (pizarraTimerRef.current) clearTimeout(pizarraTimerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salaInicial.id]);

  const sendWs = (payload: Record<string, any>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
      return true;
    }
    return false;
  };

  const handleEnviarMensaje = async (texto: string) => {
    if (!sendWs({ type: "mensaje", text: texto })) {
      try {
        const msg = await sesionesClient.enviarMensaje(token, sala.id, texto);
        setMensajes((prev) => [...prev, msg]);
      } catch {
        setErrorMsg("No se pudo enviar el mensaje. Revisa tu conexión.");
      }
    }
  };

  const handleTypingChange = (escribiendo: boolean) => {
    sendWs({ type: "escribiendo", escribiendo });
  };

  const handleApuntesChange = (nuevo: string) => {
    setApuntes(nuevo);
    if (pizarraTimerRef.current) clearTimeout(pizarraTimerRef.current);
    pizarraTimerRef.current = setTimeout(() => {
      sendWs({ type: "pizarra_sync", contenido: nuevo });
    }, 200);
  };

  const handlePomodoroSync = (next: {
    modo: "estudio" | "descanso";
    segundos_restantes: number;
    corriendo: boolean;
  }) => {
    sendWs({ type: "pomodoro_sync", ...next });
  };

  const handleGenerarReto = async () => {
    if (generandoReto) return;
    setGenerandoReto(true);
    setErrorMsg("");
    try {
      const res = await sesionesClient.generarRetoIA(token, sala.id);
      if (res.preguntas?.length) {
        setRetos(res.preguntas);
        setIndiceReto(0);
        setOpcionSeleccionada(null);
        setRetoRespondido(false);
        setRetoFinalizado(false);
        setAciertosEquipo(0);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "No se pudo generar el reto con IA.");
    } finally {
      setGenerandoReto(false);
    }
  };

  const handleResponderReto = (idx: number) => {
    const reto = retos[indiceReto];
    if (!reto) return;
    const nuevosAciertos = idx === reto.correcta ? aciertosEquipo + 1 : aciertosEquipo;
    setOpcionSeleccionada(idx);
    setRetoRespondido(true);
    setAciertosEquipo(nuevosAciertos);
    sendWs({
      type: "reto_colaborativo",
      payload: { indice: indiceReto, opcion: idx, aciertos: nuevosAciertos },
    });
  };

  const handleSiguienteReto = () => {
    if (indiceReto < retos.length - 1) {
      const sig = indiceReto + 1;
      setIndiceReto(sig);
      setOpcionSeleccionada(null);
      setRetoRespondido(false);
      sendWs({
        type: "reto_colaborativo",
        payload: { indice: sig, opcion: null },
      });
    } else {
      setRetoFinalizado(true);
      sendWs({
        type: "reto_colaborativo",
        payload: { finalizado: true },
      });
    }
  };

  const handleCopiarCodigo = () => {
    navigator.clipboard.writeText(sala.codigo_invitacion);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const handleAbandonar = async () => {
    manualCloseRef.current = true;
    try {
      await sesionesClient.salirDeSala(token, sala.id);
    } catch {
      // Salir igual
    }
    onSalir();
  };

  const handleFinalizar = async () => {
    if (finalizando) return;
    setFinalizando(true);
    manualCloseRef.current = true;
    try {
      await sesionesClient.finalizarSala(token, sala.id);
      onSalir("Sala finalizada correctamente.");
    } catch (err: any) {
      manualCloseRef.current = false;
      setErrorMsg(err.message || "No se pudo finalizar la sala.");
      setFinalizando(false);
    }
  };

  const esCreador = Boolean(user && sala.creador_id === user.id);

  return (
    <div
      className="animate-fade-in"
      style={{
        display: "flex",
        flexDirection: "column",
        minHeight: "calc(100vh - 120px)",
        gap: 14,
        fontFamily: "'Open Sans', system-ui, sans-serif",
      }}
    >
      {/* Cabecera de la Sala */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: 14,
          padding: "14px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <h2 style={{ fontSize: 17, fontWeight: 700, color: "#0F172A", margin: 0 }}>
              {sala.tema}
            </h2>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                background: wsStatus === "connected" ? "#ECFDF5" : "#FEF3C7",
                border: `1px solid ${wsStatus === "connected" ? "#A7F3D0" : "#FDE68A"}`,
                color: wsStatus === "connected" ? "#059669" : "#B45309",
                padding: "2px 8px",
                borderRadius: 12,
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: wsStatus === "connected" ? "#10B981" : "#D97706",
                }}
              />
              {wsStatus === "connected"
                ? "Conectado"
                : wsStatus === "reconnecting"
                ? "Reconectando..."
                : "Conectando..."}
            </span>
          </div>
          <p style={{ fontSize: 12, color: "#64748B", margin: "2px 0 0" }}>
            Anfitrión: <strong style={{ color: "#334155" }}>{sala.creador_nombre}</strong> ·{" "}
            {sala.participantes.length} {sala.participantes.length === 1 ? "participante" : "participantes"}
          </p>
        </div>

        {/* Pomodoro sincronizado + acciones de sala */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <PomodoroGrupal state={pomodoro} setState={setPomodoro} onSync={handlePomodoroSync} />

          <button
            onClick={handleCopiarCodigo}
            style={{
              background: copiado ? "#ECFDF5" : "#F8FAFC",
              border: `1px solid ${copiado ? "#10B981" : "#CBD5E1"}`,
              color: copiado ? "#059669" : "#334155",
              borderRadius: 8,
              padding: "7px 12px",
              fontSize: 12.5,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: "monospace",
            }}
            title="Copiar código para invitar compañeros"
          >
            {copiado ? "✓ ¡Copiado!" : `Código: ${sala.codigo_invitacion}`}
          </button>

          {esCreador && (
            <button
              onClick={handleFinalizar}
              disabled={finalizando}
              style={{
                background: "#DC2626",
                border: "none",
                color: "#FFFFFF",
                borderRadius: 8,
                padding: "7px 13px",
                fontSize: 12.5,
                fontWeight: 600,
                cursor: finalizando ? "wait" : "pointer",
              }}
            >
              {finalizando ? "Cerrando..." : "Finalizar sala"}
            </button>
          )}

          <button
            onClick={handleAbandonar}
            style={{
              background: "#FEF2F2",
              border: "1px solid #FECACA",
              color: "#DC2626",
              borderRadius: 8,
              padding: "7px 13px",
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Abandonar
          </button>
        </div>
      </div>

      {notice && (
        <div
          style={{
            background: "#ECFDF5",
            border: "1px solid #A7F3D0",
            color: "#065F46",
            padding: "9px 14px",
            borderRadius: 10,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          ✓ {notice}
        </div>
      )}

      {errorMsg && (
        <div
          style={{
            background: "#FEF2F2",
            border: "1px solid #FECACA",
            color: "#DC2626",
            padding: "9px 14px",
            borderRadius: 10,
            fontSize: 13,
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Cuerpo Responsivo: Herramienta Colaborativa + Chat */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
          gap: 16,
          flex: 1,
          minHeight: 0,
        }}
      >
        {/* Columna Izquierda: Reto IA / Pizarra */}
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
          <div
            style={{
              display: "flex",
              borderBottom: "1px solid #E2E8F0",
              background: "#F8FAFC",
              padding: "0 14px",
            }}
          >
            <button
              onClick={() => setSalaTab("reto")}
              style={{
                padding: "12px 16px",
                fontSize: 13,
                fontWeight: 600,
                background: "transparent",
                border: "none",
                borderBottom: salaTab === "reto" ? "2px solid #2563EB" : "2px solid transparent",
                color: salaTab === "reto" ? "#2563EB" : "#64748B",
                cursor: "pointer",
              }}
            >
              🎯 Reto IA Sincronizado
            </button>
            <button
              onClick={() => setSalaTab("notas")}
              style={{
                padding: "12px 16px",
                fontSize: 13,
                fontWeight: 600,
                background: "transparent",
                border: "none",
                borderBottom: salaTab === "notas" ? "2px solid #2563EB" : "2px solid transparent",
                color: salaTab === "notas" ? "#2563EB" : "#64748B",
                cursor: "pointer",
              }}
            >
              📝 Pizarra Colaborativa
            </button>
          </div>

          <div style={{ flex: 1, padding: 22, overflowY: "auto" }}>
            {salaTab === "reto" ? (
              <RetoColaborativoPanel
                temaSala={sala.tema}
                retos={retos}
                indiceReto={indiceReto}
                opcionSeleccionada={opcionSeleccionada}
                retoRespondido={retoRespondido}
                retoFinalizado={retoFinalizado}
                aciertosEquipo={aciertosEquipo}
                generandoReto={generandoReto}
                onGenerarReto={handleGenerarReto}
                onResponder={handleResponderReto}
                onSiguiente={handleSiguienteReto}
              />
            ) : (
              <PizarraColaborativaPanel
                temaSala={sala.tema}
                contenido={apuntes}
                ultimoEditor={ultimoEditorPizarra}
                onChange={handleApuntesChange}
              />
            )}
          </div>
        </div>

        {/* Columna Derecha: Participantes y Chat */}
        <ChatSalaPanel
          user={user}
          creadorId={sala.creador_id}
          participantes={sala.participantes}
          mensajes={mensajes}
          usuariosEscribiendo={Object.values(typingMap)}
          onEnviarMensaje={handleEnviarMensaje}
          onTypingChange={handleTypingChange}
        />
      </div>
    </div>
  );
}

