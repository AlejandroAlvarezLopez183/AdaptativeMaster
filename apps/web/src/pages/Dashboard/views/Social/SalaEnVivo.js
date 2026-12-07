import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { getWsBaseUrl, sesionesClient, } from "@adaptativemaster/shared";
import { PomodoroGrupal } from "./PomodoroGrupal";
import { ChatSalaPanel } from "./ChatSalaPanel";
import { PizarraColaborativaPanel } from "./PizarraColaborativaPanel";
import { RetoColaborativoPanel } from "./RetoColaborativoPanel";
import { ObjetivosSesionBar } from "./ObjetivosSesionBar";
export function SalaEnVivo({ user, token, salaInicial, noticeInicial, onSalir, }) {
    const [sala, setSala] = useState(salaInicial);
    const [mensajes, setMensajes] = useState(salaInicial.mensajes_recientes || []);
    const [salaTab, setSalaTab] = useState("reto");
    const [wsStatus, setWsStatus] = useState("connecting");
    const [copiado, setCopiado] = useState(false);
    const [notice, setNotice] = useState(noticeInicial || "");
    const [errorMsg, setErrorMsg] = useState("");
    const [finalizando, setFinalizando] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    // Estado del Reto IA y Modo Duelo
    const [retos, setRetos] = useState([]);
    const [generandoReto, setGenerandoReto] = useState(false);
    const [indiceReto, setIndiceReto] = useState(0);
    const [opcionSeleccionada, setOpcionSeleccionada] = useState(null);
    const [retoRespondido, setRetoRespondido] = useState(false);
    const [retoFinalizado, setRetoFinalizado] = useState(false);
    const [aciertosEquipo, setAciertosEquipo] = useState(0);
    const [modoReto, setModoReto] = useState("equipo");
    const modoRetoRef = useRef("equipo");
    modoRetoRef.current = modoReto;
    const exitedRef = useRef(false);
    const [puntajesDuelo, setPuntajesDuelo] = useState([]);
    const [respondieronIds, setRespondieronIds] = useState([]);
    // Checklist de objetivos compartidos
    const [objetivos, setObjetivos] = useState([]);
    // Estado de Pizarra
    const [apuntes, setApuntes] = useState("• Apuntes compartidos de la sesión:\n");
    const [ultimoEditorPizarra, setUltimoEditorPizarra] = useState("");
    const pizarraTimerRef = useRef(null);
    // Estado de Pomodoro grupal
    const [pomodoro, setPomodoro] = useState({
        modo: "estudio",
        segundosRestantes: 25 * 60,
        corriendo: false,
    });
    // Usuarios escribiendo en chat + estado de Tutor IA
    const [typingMap, setTypingMap] = useState({});
    const [tutorEscribiendo, setTutorEscribiendo] = useState(false);
    // Refs WS y reconexión
    const wsRef = useRef(null);
    const reconnectTimerRef = useRef(null);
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
            if (manualCloseRef.current)
                return;
            setWsStatus(reconnectAttemptsRef.current > 0 ? "reconnecting" : "connecting");
            const wsUrl = `${getWsBaseUrl()}/sesiones/ws/${salaInicial.id}?token=${encodeURIComponent(token)}`;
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
                        setMensajes((prev) => prev.some((m) => m.id === data.mensaje.id) ? prev : [...prev, data.mensaje]);
                    }
                    else if (data.type === "usuario_conectado" || data.type === "usuario_desconectado") {
                        if (data.type === "usuario_desconectado" && data.user_id) {
                            setTypingMap((prev) => {
                                if (!(data.user_id in prev))
                                    return prev;
                                const next = { ...prev };
                                delete next[data.user_id];
                                return next;
                            });
                        }
                        if (Array.isArray(data.usuarios)) {
                            setSala((prev) => ({
                                ...prev,
                                participantes: data.usuarios.map((u) => ({
                                    id: u.id,
                                    usuario_id: u.id,
                                    nombre: u.nombre,
                                    conectado: true,
                                    unido_en: new Date().toISOString(),
                                })),
                            }));
                        }
                    }
                    else if (data.type === "usuario_escribiendo") {
                        if (user && data.user_id === user.id)
                            return;
                        setTypingMap((prev) => {
                            const next = { ...prev };
                            if (data.escribiendo) {
                                next[data.user_id] = data.user_name || "Compañero";
                            }
                            else {
                                delete next[data.user_id];
                            }
                            return next;
                        });
                    }
                    else if (data.type === "tutor_escribiendo") {
                        setTutorEscribiendo(Boolean(data.escribiendo));
                    }
                    else if (data.type === "retos_generados" && Array.isArray(data.preguntas)) {
                        setRetos(data.preguntas);
                        setIndiceReto(0);
                        setOpcionSeleccionada(null);
                        setRetoRespondido(false);
                        setRetoFinalizado(false);
                        setAciertosEquipo(0);
                        setGenerandoReto(false);
                    }
                    else if (data.type === "reto_actualizado" && data.payload) {
                        if (data.payload.finalizado) {
                            setRetoFinalizado(true);
                        }
                        else {
                            if (typeof data.payload.indice === "number") {
                                setIndiceReto(data.payload.indice);
                            }
                            if (typeof data.payload.opcion === "number") {
                                setOpcionSeleccionada(data.payload.opcion);
                                setRetoRespondido(true);
                                if (typeof data.payload.aciertos === "number") {
                                    setAciertosEquipo(data.payload.aciertos);
                                }
                            }
                            else if (data.payload.opcion === null) {
                                setOpcionSeleccionada(null);
                                setRetoRespondido(false);
                            }
                        }
                    }
                    else if (data.type === "pizarra_actualizada" && typeof data.contenido === "string") {
                        if (!user || data.emisor_id !== user.id) {
                            setApuntes(data.contenido);
                            if (data.emisor_nombre && data.emisor_nombre !== "Sistema") {
                                setUltimoEditorPizarra(data.emisor_nombre);
                            }
                        }
                    }
                    else if (data.type === "pomodoro_actualizado") {
                        let segs = Number(data.segundos_restantes ?? 1500);
                        if (data.corriendo && data.actualizado_en) {
                            const elapsed = Math.floor((Date.now() - new Date(data.actualizado_en).getTime()) / 1000);
                            if (elapsed > 0)
                                segs = Math.max(0, segs - elapsed);
                        }
                        setPomodoro({
                            modo: data.modo === "descanso" ? "descanso" : "estudio",
                            segundosRestantes: segs,
                            corriendo: Boolean(data.corriendo) && segs > 0,
                            ultimoEditor: data.emisor_nombre,
                        });
                    }
                    else if (data.type === "objetivos_actualizados") {
                        setObjetivos(Array.isArray(data.objetivos) ? data.objetivos : []);
                    }
                    else if (data.type === "duelo_actualizado") {
                        const nuevoModo = data.modo === "duelo" ? "duelo" : "equipo";
                        if (nuevoModo !== modoRetoRef.current) {
                            setIndiceReto(0);
                            setOpcionSeleccionada(null);
                            setRetoRespondido(false);
                            setRetoFinalizado(false);
                        }
                        setModoReto(nuevoModo);
                        setPuntajesDuelo(Object.values(data.puntajes || {}));
                        setRespondieronIds(Array.isArray(data.respondieron_ids) ? data.respondieron_ids : []);
                    }
                    else if (data.type === "sala_finalizada") {
                        if (exitedRef.current)
                            return;
                        exitedRef.current = true;
                        manualCloseRef.current = true;
                        ws.close();
                        onSalir(data.message || "La sala fue finalizada por su creador.", data.resumen);
                    }
                }
                catch {
                    // Ignorar payloads no JSON
                }
            };
            ws.onclose = (ev) => {
                if (manualCloseRef.current)
                    return;
                if (ev.code === 1008) {
                    setErrorMsg("Tu sesión expiró o no es válida para esta sala. Inicia sesión nuevamente.");
                    return;
                }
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
            if (reconnectTimerRef.current)
                clearTimeout(reconnectTimerRef.current);
            if (pizarraTimerRef.current)
                clearTimeout(pizarraTimerRef.current);
            if (wsRef.current) {
                wsRef.current.close();
                wsRef.current = null;
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [salaInicial.id]);
    const sendWs = (payload) => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify(payload));
            return true;
        }
        return false;
    };
    const handleEnviarMensaje = async (texto) => {
        if (!sendWs({ type: "mensaje", text: texto })) {
            try {
                const msg = await sesionesClient.enviarMensaje(token, sala.id, texto);
                setMensajes((prev) => [...prev, msg]);
            }
            catch {
                setErrorMsg("No se pudo enviar el mensaje. Revisa tu conexión.");
            }
        }
    };
    const handleTypingChange = (escribiendo) => {
        sendWs({ type: "escribiendo", escribiendo });
    };
    const handleApuntesChange = (nuevo) => {
        setApuntes(nuevo);
        if (pizarraTimerRef.current)
            clearTimeout(pizarraTimerRef.current);
        pizarraTimerRef.current = setTimeout(() => {
            sendWs({ type: "pizarra_sync", contenido: nuevo });
        }, 200);
    };
    const handlePomodoroSync = (next) => {
        sendWs({ type: "pomodoro_sync", ...next });
    };
    const handleSyncObjetivos = (next) => {
        setObjetivos(next);
        sendWs({ type: "objetivos_sync", objetivos: next });
    };
    const handleCambiarModoReto = (nuevoModo) => {
        setModoReto(nuevoModo);
        setIndiceReto(0);
        setOpcionSeleccionada(null);
        setRetoRespondido(false);
        setRetoFinalizado(false);
        setAciertosEquipo(0);
        setPuntajesDuelo([]);
        setRespondieronIds([]);
        sendWs({ type: "duelo_modo", modo: nuevoModo });
    };
    const handleGenerarReto = async () => {
        if (generandoReto)
            return;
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
                if (modoReto === "duelo") {
                    setPuntajesDuelo([]);
                    setRespondieronIds([]);
                    sendWs({ type: "duelo_modo", modo: "duelo" });
                }
            }
        }
        catch (err) {
            setErrorMsg(err.message || "No se pudo generar el reto con IA.");
        }
        finally {
            setGenerandoReto(false);
        }
    };
    const handleResponderReto = (idx) => {
        const reto = retos[indiceReto];
        if (!reto)
            return;
        setOpcionSeleccionada(idx);
        setRetoRespondido(true);
        if (modoReto === "duelo") {
            sendWs({
                type: "duelo_respuesta",
                es_correcta: idx === reto.correcta,
            });
            return;
        }
        const nuevosAciertos = idx === reto.correcta ? aciertosEquipo + 1 : aciertosEquipo;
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
            if (modoReto === "duelo") {
                sendWs({ type: "duelo_nueva_ronda" });
            }
            sendWs({
                type: "reto_colaborativo",
                payload: { indice: sig, opcion: null },
            });
        }
        else {
            setRetoFinalizado(true);
            sendWs({
                type: "reto_colaborativo",
                payload: { finalizado: true },
            });
        }
    };
    const handleCopiarCodigo = async () => {
        try {
            await navigator.clipboard.writeText(sala.codigo_invitacion);
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2000);
        }
        catch {
            setErrorMsg("No se pudo copiar automáticamente. Código: " + sala.codigo_invitacion);
        }
    };
    const handleVolverASalas = () => {
        manualCloseRef.current = true;
        if (wsRef.current) {
            wsRef.current.close();
            wsRef.current = null;
        }
        onSalir();
    };
    const handleAbandonar = async () => {
        manualCloseRef.current = true;
        if (wsRef.current) {
            wsRef.current.close();
            wsRef.current = null;
        }
        try {
            await sesionesClient.salirDeSala(token, sala.id);
        }
        catch {
            // Salir igual
        }
        onSalir("Has abandonado la sala.");
    };
    const handleFinalizar = async () => {
        if (finalizando)
            return;
        setFinalizando(true);
        manualCloseRef.current = true;
        try {
            const resumen = await sesionesClient.finalizarSala(token, sala.id);
            if (!exitedRef.current) {
                exitedRef.current = true;
                onSalir("Sala finalizada correctamente.", resumen);
            }
        }
        catch (err) {
            manualCloseRef.current = false;
            setErrorMsg(err.message || "No se pudo finalizar la sala.");
            setFinalizando(false);
        }
    };
    const esCreador = Boolean(user && sala.creador_id === user.id);
    return (_jsxs("div", { className: "animate-fade-in", style: {
            display: "flex",
            flexDirection: "column",
            minHeight: "calc(100vh - 120px)",
            gap: 14,
            fontFamily: "'Open Sans', system-ui, sans-serif",
        }, children: [_jsxs("div", { style: {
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
                }, children: [_jsxs("div", { children: [_jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }, children: [_jsx("h2", { style: { fontSize: 17, fontWeight: 700, color: "#0F172A", margin: 0 }, children: sala.tema }), _jsxs("span", { style: {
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
                                        }, children: [_jsx("span", { style: {
                                                    width: 6,
                                                    height: 6,
                                                    borderRadius: "50%",
                                                    background: wsStatus === "connected" ? "#10B981" : "#D97706",
                                                } }), wsStatus === "connected"
                                                ? "Conectado"
                                                : wsStatus === "reconnecting"
                                                    ? "Reconectando..."
                                                    : "Conectando..."] })] }), _jsxs("p", { style: { fontSize: 12, color: "#64748B", margin: "2px 0 0" }, children: ["Anfitri\u00F3n: ", _jsx("strong", { style: { color: "#334155" }, children: sala.creador_nombre }), " \u00B7", " ", sala.participantes.length, " ", sala.participantes.length === 1 ? "participante" : "participantes"] })] }), _jsxs("div", { style: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }, children: [_jsx(PomodoroGrupal, { state: pomodoro, setState: setPomodoro, onSync: handlePomodoroSync }), _jsx("button", { onClick: handleCopiarCodigo, style: {
                                    background: copiado ? "#ECFDF5" : "#F8FAFC",
                                    border: `1px solid ${copiado ? "#10B981" : "#CBD5E1"}`,
                                    color: copiado ? "#059669" : "#334155",
                                    borderRadius: 8,
                                    padding: "7px 12px",
                                    fontSize: 12.5,
                                    fontWeight: 700,
                                    cursor: "pointer",
                                    fontFamily: "monospace",
                                }, title: "Copiar c\u00F3digo para invitar compa\u00F1eros", children: copiado ? "✓ ¡Copiado!" : `Código: ${sala.codigo_invitacion}` }), _jsx("button", { onClick: handleVolverASalas, style: {
                                    background: "#F8FAFC",
                                    border: "1px solid #CBD5E1",
                                    color: "#334155",
                                    borderRadius: 8,
                                    padding: "7px 13px",
                                    fontSize: 12.5,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                }, title: "Regresar al buscador de salas sin desvincularse de esta sesi\u00F3n", children: "Volver a salas" }), esCreador ? (_jsx("button", { onClick: () => setConfirmAction("finalizar"), disabled: finalizando, style: {
                                    background: "#DC2626",
                                    border: "none",
                                    color: "#FFFFFF",
                                    borderRadius: 8,
                                    padding: "7px 13px",
                                    fontSize: 12.5,
                                    fontWeight: 600,
                                    cursor: finalizando ? "wait" : "pointer",
                                }, children: finalizando ? "Cerrando..." : "Finalizar sala" })) : (_jsx("button", { onClick: () => setConfirmAction("abandonar"), style: {
                                    background: "#FEF2F2",
                                    border: "1px solid #FECACA",
                                    color: "#DC2626",
                                    borderRadius: 8,
                                    padding: "7px 13px",
                                    fontSize: 12.5,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                }, title: "Salir definitivamente y quitar esta sala de Mis sesiones", children: "Abandonar sala" }))] })] }), notice && (_jsxs("div", { style: {
                    background: "#ECFDF5",
                    border: "1px solid #A7F3D0",
                    color: "#065F46",
                    padding: "9px 14px",
                    borderRadius: 10,
                    fontSize: 13,
                    fontWeight: 600,
                }, children: ["\u2713 ", notice] })), errorMsg && (_jsx("div", { style: {
                    background: "#FEF2F2",
                    border: "1px solid #FECACA",
                    color: "#DC2626",
                    padding: "9px 14px",
                    borderRadius: 10,
                    fontSize: 13,
                }, children: errorMsg })), _jsx(ObjetivosSesionBar, { objetivos: objetivos, onSync: handleSyncObjetivos }), _jsxs("div", { style: {
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
                    gap: 16,
                    flex: 1,
                    minHeight: 0,
                }, children: [_jsxs("div", { style: {
                            background: "#FFFFFF",
                            border: "1px solid #E2E8F0",
                            borderRadius: 14,
                            display: "flex",
                            flexDirection: "column",
                            overflow: "hidden",
                            boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                            height: "clamp(460px, calc(100vh - 250px), 680px)",
                        }, children: [_jsxs("div", { style: {
                                    display: "flex",
                                    borderBottom: "1px solid #E2E8F0",
                                    background: "#F8FAFC",
                                    padding: "0 14px",
                                    flexShrink: 0,
                                }, children: [_jsx("button", { onClick: () => setSalaTab("reto"), style: {
                                            padding: "12px 16px",
                                            fontSize: 13,
                                            fontWeight: 600,
                                            background: "transparent",
                                            border: "none",
                                            borderBottom: salaTab === "reto" ? "2px solid #2563EB" : "2px solid transparent",
                                            color: salaTab === "reto" ? "#2563EB" : "#64748B",
                                            cursor: "pointer",
                                        }, children: "Reto IA Sincronizado" }), _jsx("button", { onClick: () => setSalaTab("notas"), style: {
                                            padding: "12px 16px",
                                            fontSize: 13,
                                            fontWeight: 600,
                                            background: "transparent",
                                            border: "none",
                                            borderBottom: salaTab === "notas" ? "2px solid #2563EB" : "2px solid transparent",
                                            color: salaTab === "notas" ? "#2563EB" : "#64748B",
                                            cursor: "pointer",
                                        }, children: "Pizarra Colaborativa" })] }), _jsx("div", { style: { flex: 1, minHeight: 0, padding: 22, overflowY: "auto" }, children: _jsx("div", { className: "tab-fade-in", style: { height: "100%" }, children: salaTab === "reto" ? (_jsx(RetoColaborativoPanel, { temaSala: sala.tema, retos: retos, indiceReto: indiceReto, opcionSeleccionada: opcionSeleccionada, retoRespondido: retoRespondido, retoFinalizado: retoFinalizado, aciertosEquipo: aciertosEquipo, generandoReto: generandoReto, modoReto: modoReto, puntajesDuelo: puntajesDuelo, respondieronCount: respondieronIds.length, totalParticipantes: sala.participantes.length, currentUserId: user?.id, puedeAvanzarDuelo: esCreador, onCambiarModo: handleCambiarModoReto, onGenerarReto: handleGenerarReto, onResponder: handleResponderReto, onSiguiente: handleSiguienteReto })) : (_jsx(PizarraColaborativaPanel, { temaSala: sala.tema, contenido: apuntes, ultimoEditor: ultimoEditorPizarra, onChange: handleApuntesChange })) }, salaTab) })] }), _jsx(ChatSalaPanel, { user: user, creadorId: sala.creador_id, participantes: sala.participantes, mensajes: mensajes, usuariosEscribiendo: Object.values(typingMap), tutorEscribiendo: tutorEscribiendo, onEnviarMensaje: handleEnviarMensaje, onTypingChange: handleTypingChange })] }), confirmAction && (_jsx("div", { className: "modal-backdrop-in", onClick: () => !finalizando && setConfirmAction(null), style: {
                    position: "fixed",
                    inset: 0,
                    background: "rgba(15, 23, 42, 0.55)",
                    backdropFilter: "blur(3px)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 9999,
                    padding: 16,
                }, children: _jsxs("div", { className: "modal-card-in", onClick: (e) => e.stopPropagation(), style: {
                        background: "#FFFFFF",
                        borderRadius: 14,
                        border: "1px solid #E2E8F0",
                        maxWidth: 420,
                        width: "100%",
                        padding: "22px 24px",
                        boxShadow: "0 20px 40px rgba(15, 23, 42, 0.2)",
                    }, children: [_jsx("h3", { style: { margin: "0 0 8px", fontSize: 17, fontWeight: 700, color: "#0F172A" }, children: confirmAction === "finalizar" ? "¿Finalizar esta sala de estudio?" : "¿Abandonar esta sala?" }), _jsx("p", { style: { margin: "0 0 18px", fontSize: 13.5, color: "#475569", lineHeight: 1.55 }, children: confirmAction === "finalizar"
                                ? "La sala se cerrará para todos los participantes conectados, se generará el resumen automático con IA y se otorgará +35 XP al equipo."
                                : "Dejarás de aparecer como participante y esta sala desaparecerá de tu lista de Mis sesiones. Si solo quieres volver al buscador, usa 'Volver a salas'." }), _jsxs("div", { style: { display: "flex", justifyContent: "flex-end", gap: 10 }, children: [_jsx("button", { type: "button", onClick: () => setConfirmAction(null), disabled: finalizando, style: {
                                        background: "#FFFFFF",
                                        border: "1px solid #CBD5E1",
                                        color: "#475569",
                                        borderRadius: 8,
                                        padding: "8px 16px",
                                        fontSize: 13,
                                        fontWeight: 600,
                                        cursor: finalizando ? "not-allowed" : "pointer",
                                    }, children: "Cancelar" }), _jsx("button", { type: "button", disabled: finalizando, onClick: async () => {
                                        const act = confirmAction;
                                        setConfirmAction(null);
                                        if (act === "finalizar") {
                                            await handleFinalizar();
                                        }
                                        else {
                                            await handleAbandonar();
                                        }
                                    }, style: {
                                        background: "#DC2626",
                                        border: "none",
                                        color: "#FFFFFF",
                                        borderRadius: 8,
                                        padding: "8px 16px",
                                        fontSize: 13,
                                        fontWeight: 600,
                                        cursor: finalizando ? "wait" : "pointer",
                                    }, children: confirmAction === "finalizar" ? "Sí, finalizar sala" : "Sí, abandonar sala" })] })] }) }))] }));
}
