import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { iaClient, } from "@adaptativemaster/shared";
function parseUtcDate(iso) {
    if (!iso)
        return new Date();
    const hasTz = /[zZ]|[+-]\d{2}:\d{2}$/.test(iso);
    return new Date(hasTz ? iso : `${iso}Z`);
}
function formatFechaRelativa(iso) {
    const date = parseUtcDate(iso);
    const diffMs = Date.now() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1)
        return "Ahora";
    if (diffMin < 60)
        return `Hace ${diffMin} min`;
    const diffHrs = Math.floor(diffMin / 60);
    if (diffHrs < 24)
        return `Hace ${diffHrs} h`;
    const diffDays = Math.floor(diffHrs / 24);
    if (diffDays === 1)
        return "Ayer";
    if (diffDays < 7)
        return `Hace ${diffDays} días`;
    return date.toLocaleDateString("es-MX", { day: "numeric", month: "short" });
}
function formatHoraMensaje(iso) {
    const date = parseUtcDate(iso);
    return date.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
}
function stripMarkdownPreview(text) {
    if (!text)
        return "";
    return text
        .replace(/#{1,6}\s+/g, "")
        .replace(/\*\*(.*?)\*\*/g, "$1")
        .replace(/\*(.*?)\*/g, "$1")
        .replace(/`{1,3}[^`]*`{1,3}/g, "[código]")
        .replace(/\$([^$]+)\$/g, "$1")
        .replace(/\|/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}
export function TutorView({ setActive, rutaId, leccionId, onSelectRuta, onSelectLeccion, onBackToLesson, }) {
    const [mensajes, setMensajes] = useState([]);
    const [conversaciones, setConversaciones] = useState([]);
    const [ruta, setRuta] = useState(null);
    const [inputMsg, setInputMsg] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadingChat, setLoadingChat] = useState(false);
    const [sending, setSending] = useState(false);
    const [sendError, setSendError] = useState(null);
    const chatEndRef = useRef(null);
    const inputRef = useRef(null);
    const [activeRutaId, setActiveRutaId] = useState(rutaId || null);
    const [activeLeccionId, setActiveLeccionId] = useState(leccionId || null);
    const activeLeccionRef = useRef(activeLeccionId);
    activeLeccionRef.current = activeLeccionId;
    const [todasLasRutas, setTodasLasRutas] = useState([]);
    // Panel de historial state (cerrado por defecto en móvil < 900px)
    const [sidebarOpen, setSidebarOpen] = useState(() => typeof window === "undefined" || window.innerWidth >= 900);
    const [searchHistory, setSearchHistory] = useState("");
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    // Modal de nueva conversación
    const [showNewChatModal, setShowNewChatModal] = useState(false);
    const [modalRutaId, setModalRutaId] = useState("");
    const [modalRutaDetalle, setModalRutaDetalle] = useState(null);
    const [modalLeccionId, setModalLeccionId] = useState("");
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
    const filteredMentions = MENTIONS.filter((m) => m.id.toLowerCase().includes(mentionQuery.toLowerCase()));
    const sugerencias = [
        "Explícame los conceptos básicos",
        "Ponme un ejercicio práctico",
        "Hazme un cuadro comparativo",
        "Evalúa lo que aprendí",
    ];
    // Carga inicial de rutas + historial de chats del usuario (solo al montar)
    useEffect(() => {
        let cancelled = false;
        const fetchData = async () => {
            const token = localStorage.getItem("token");
            if (!token) {
                if (!cancelled)
                    setLoading(false);
                return;
            }
            setLoading(true);
            try {
                const [rutasAll, convsData] = await Promise.all([
                    iaClient.getRutas(token),
                    iaClient.getConversacionesTutor(token).catch(() => []),
                ]);
                if (cancelled)
                    return;
                const rutasEnCurso = [
                    ...(rutasAll?.en_curso || []),
                    ...(rutasAll?.completado || []),
                    ...(rutasAll?.guardado || []),
                ];
                setTodasLasRutas(rutasEnCurso);
                setConversaciones(convsData);
                // Prioridad de selección inicial:
                // 1) Si vienen props explícitos (ej. desde una lección), abrir esa lección.
                // 2) Si el usuario entra directo al Tutor IA y ya tiene chats previos, abrir su chat más reciente.
                // 3) Si no tiene chats previos, abrir la primera ruta/lección disponible.
                let targetRutaId = rutaId || null;
                let targetLeccionId = leccionId || null;
                if (!targetRutaId && !targetLeccionId && convsData.length > 0) {
                    targetRutaId = convsData[0].ruta_id;
                    targetLeccionId = convsData[0].leccion_id;
                }
                else if (!targetRutaId && rutasEnCurso.length > 0) {
                    targetRutaId = rutasEnCurso[0].id;
                }
                if (targetRutaId) {
                    setActiveRutaId(targetRutaId);
                    const rutaData = await iaClient.getRutaDetalle(targetRutaId, token);
                    if (cancelled)
                        return;
                    setRuta(rutaData);
                    if (!targetLeccionId) {
                        const chatEnRuta = convsData.find((c) => c.ruta_id === targetRutaId);
                        targetLeccionId =
                            chatEnRuta?.leccion_id ||
                                (rutaData.temario?.length > 0 ? rutaData.temario[0].id : null);
                    }
                    if (targetLeccionId) {
                        setActiveLeccionId(targetLeccionId);
                        const msgsData = await iaClient.getHistorialChat(targetLeccionId, token);
                        if (cancelled)
                            return;
                        setMensajes(msgsData);
                    }
                }
            }
            catch (error) {
                console.error("Error inicializando tutor", error);
            }
            finally {
                if (!cancelled)
                    setLoading(false);
            }
        };
        fetchData();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [mensajes, sending]);
    const refreshConversaciones = async () => {
        const token = localStorage.getItem("token");
        if (!token)
            return;
        try {
            const convs = await iaClient.getConversacionesTutor(token);
            setConversaciones(convs);
        }
        catch (err) {
            console.error("Error actualizando historial de conversaciones", err);
        }
    };
    // Cambiar a una conversación desde el panel lateral
    const handleSelectConversacion = async (conv) => {
        if (conv.leccion_id === activeLeccionId && conv.ruta_id === activeRutaId)
            return;
        const token = localStorage.getItem("token");
        if (!token)
            return;
        setLoadingChat(true);
        setConfirmDeleteId(null);
        try {
            if (conv.ruta_id !== activeRutaId) {
                setActiveRutaId(conv.ruta_id);
                const rutaData = await iaClient.getRutaDetalle(conv.ruta_id, token);
                setRuta(rutaData);
            }
            setActiveLeccionId(conv.leccion_id);
            const msgs = await iaClient.getHistorialChat(conv.leccion_id, token);
            setMensajes(msgs);
        }
        catch (error) {
            console.error("Error cargando conversación", error);
        }
        finally {
            setLoadingChat(false);
        }
    };
    // Cambiar de ruta en el selector superior
    const handleRutaChange = async (newRutaId) => {
        if (!newRutaId || newRutaId === activeRutaId)
            return;
        const token = localStorage.getItem("token");
        if (!token)
            return;
        setLoadingChat(true);
        try {
            setActiveRutaId(newRutaId);
            const rutaData = await iaClient.getRutaDetalle(newRutaId, token);
            setRuta(rutaData);
            const firstLeccionId = rutaData.temario && rutaData.temario.length > 0 ? rutaData.temario[0].id : null;
            setActiveLeccionId(firstLeccionId);
            if (firstLeccionId) {
                const msgs = await iaClient.getHistorialChat(firstLeccionId, token);
                setMensajes(msgs);
            }
            else {
                setMensajes([]);
            }
        }
        catch (error) {
            console.error("Error cambiando de ruta", error);
        }
        finally {
            setLoadingChat(false);
        }
    };
    // Cambiar de lección en el selector superior
    const handleLeccionChange = async (newLeccionId) => {
        if (!newLeccionId || newLeccionId === activeLeccionId)
            return;
        const token = localStorage.getItem("token");
        if (!token)
            return;
        setLoadingChat(true);
        try {
            setActiveLeccionId(newLeccionId);
            const msgs = await iaClient.getHistorialChat(newLeccionId, token);
            setMensajes(msgs);
        }
        catch (error) {
            console.error("Error cambiando de lección", error);
        }
        finally {
            setLoadingChat(false);
        }
    };
    // Eliminar una conversación del historial
    const handleDeleteConversacion = async (targetLecId, e) => {
        e.stopPropagation();
        const token = localStorage.getItem("token");
        if (!token)
            return;
        setDeletingId(targetLecId);
        try {
            await iaClient.eliminarHistorialChat(targetLecId, token);
            setConversaciones((prev) => prev.filter((c) => c.leccion_id !== targetLecId));
            if (activeLeccionId === targetLecId) {
                setMensajes([]);
            }
            setConfirmDeleteId(null);
        }
        catch (error) {
            console.error("Error eliminando conversación", error);
        }
        finally {
            setDeletingId(null);
        }
    };
    // Modal de "Nueva consulta"
    const openNewChatModal = async () => {
        const initialRutaId = activeRutaId || (todasLasRutas[0]?.id ?? "");
        setModalRutaId(initialRutaId);
        setShowNewChatModal(true);
        if (initialRutaId === activeRutaId && ruta) {
            setModalRutaDetalle(ruta);
            const sinChat = ruta.temario?.find((t) => !conversaciones.some((c) => c.leccion_id === t.id));
            setModalLeccionId(sinChat?.id || ruta.temario?.[0]?.id || "");
        }
        else if (initialRutaId) {
            await handleModalRutaSelect(initialRutaId);
        }
    };
    const handleModalRutaSelect = async (rId) => {
        setModalRutaId(rId);
        const token = localStorage.getItem("token");
        if (!token || !rId)
            return;
        setLoadingModalRuta(true);
        try {
            const det = await iaClient.getRutaDetalle(rId, token);
            setModalRutaDetalle(det);
            const sinChat = det.temario?.find((t) => !conversaciones.some((c) => c.leccion_id === t.id));
            setModalLeccionId(sinChat?.id || det.temario?.[0]?.id || "");
        }
        catch (err) {
            console.error("Error cargando temario para nueva consulta", err);
        }
        finally {
            setLoadingModalRuta(false);
        }
    };
    const confirmNewChatSelection = async () => {
        if (!modalRutaId || !modalLeccionId)
            return;
        const token = localStorage.getItem("token");
        if (!token)
            return;
        setShowNewChatModal(false);
        setLoadingChat(true);
        try {
            setActiveRutaId(modalRutaId);
            if (modalRutaDetalle && modalRutaDetalle.id === modalRutaId) {
                setRuta(modalRutaDetalle);
            }
            else {
                const det = await iaClient.getRutaDetalle(modalRutaId, token);
                setRuta(det);
            }
            setActiveLeccionId(modalLeccionId);
            const msgs = await iaClient.getHistorialChat(modalLeccionId, token);
            setMensajes(msgs);
            setTimeout(() => inputRef.current?.focus(), 100);
        }
        catch (err) {
            console.error("Error abriendo consulta", err);
        }
        finally {
            setLoadingChat(false);
        }
    };
    const handleSend = async (text) => {
        if (!text.trim() || !activeLeccionId || sending)
            return;
        const token = localStorage.getItem("token");
        if (!token)
            return;
        const targetLeccionId = activeLeccionId;
        const nowIso = new Date().toISOString();
        const tempId = `temp-${Date.now()}`;
        const trimmed = text.trim();
        setSendError(null);
        setMensajes((prev) => [
            ...prev,
            {
                id: tempId,
                leccion_id: targetLeccionId,
                rol: "user",
                text: trimmed,
                creado_en: nowIso,
            },
        ]);
        setInputMsg("");
        setShowMentions(false);
        setSending(true);
        // Actualización optimista del historial lateral
        const leccionNombre = ruta?.temario?.find((t) => t.id === targetLeccionId)?.nombre || "Lección";
        const rutaNombre = ruta?.titulo || "Ruta de aprendizaje";
        setConversaciones((prev) => {
            const existing = prev.find((c) => c.leccion_id === targetLeccionId);
            const updatedItem = {
                leccion_id: targetLeccionId,
                leccion_titulo: existing?.leccion_titulo || leccionNombre,
                ruta_id: activeRutaId || existing?.ruta_id || "",
                ruta_tema: existing?.ruta_tema || rutaNombre,
                ultimo_mensaje: trimmed,
                ultimo_rol: "user",
                ultimo_mensaje_en: nowIso,
                total_mensajes: (existing?.total_mensajes || 0) + 1,
            };
            return [updatedItem, ...prev.filter((c) => c.leccion_id !== targetLeccionId)];
        });
        try {
            const res = await iaClient.chatTutor(targetLeccionId, { text: trimmed }, token);
            if (activeLeccionRef.current === targetLeccionId) {
                setMensajes((prev) => [...prev, res]);
            }
            await refreshConversaciones();
        }
        catch (error) {
            console.error("Error al enviar mensaje", error);
            if (activeLeccionRef.current === targetLeccionId) {
                setMensajes((prev) => prev.filter((m) => m.id !== tempId));
                setInputMsg(trimmed);
            }
            setSendError(error?.message || "No se pudo enviar tu consulta al Tutor IA. Intenta de nuevo.");
            await refreshConversaciones();
        }
        finally {
            setSending(false);
        }
    };
    const handleKeyDown = (e) => {
        if (e.key === "Enter") {
            handleSend(inputMsg);
        }
    };
    const handleInputChange = (e) => {
        const val = e.target.value;
        setInputMsg(val);
        const words = val.split(" ");
        const lastWord = words[words.length - 1];
        if (lastWord.startsWith("@")) {
            setShowMentions(true);
            setMentionQuery(lastWord.substring(1));
            setMentionIndex(val.lastIndexOf(lastWord));
        }
        else {
            setShowMentions(false);
        }
    };
    const handleMentionSelect = (mentionLabel) => {
        if (mentionIndex !== -1) {
            const before = inputMsg.substring(0, mentionIndex);
            setInputMsg(before + mentionLabel + " ");
        }
        setShowMentions(false);
        inputRef.current?.focus();
    };
    if (loading) {
        return (_jsx("div", { style: { color: "#64748B", textAlign: "center", padding: "60px 0", fontSize: 14 }, children: "Conectando con tu tutor IA y cargando tu historial..." }));
    }
    if (!ruta || !activeLeccionId) {
        return (_jsxs("div", { style: {
                textAlign: "center",
                padding: "60px 24px",
                maxWidth: 460,
                margin: "40px auto",
                background: "#FFFFFF",
                borderRadius: 16,
                border: "1px solid #E2E8F0",
            }, children: [_jsx("div", { style: {
                        width: 48,
                        height: 48,
                        borderRadius: 12,
                        background: "#EFF6FF",
                        color: "#2563EB",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        margin: "0 auto 16px",
                    }, children: _jsxs("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [_jsx("rect", { x: "3", y: "11", width: "18", height: "10", rx: "2" }), _jsx("circle", { cx: "12", cy: "5", r: "2" }), _jsx("path", { d: "M12 7v4" })] }) }), _jsx("h3", { style: { color: "#0F172A", margin: "0 0 8px", fontSize: 17, fontWeight: 700 }, children: "A\u00FAn no tienes una ruta activa para consultar" }), _jsx("p", { style: { color: "#64748B", margin: "0 0 20px", fontSize: 14, lineHeight: 1.5 }, children: "Crea una ruta de aprendizaje para desbloquear tu Tutor IA personalizado y guardar tu historial de chats." }), _jsx("button", { onClick: () => setActive?.("nueva_ruta_wizard"), style: {
                        background: "#2563EB",
                        color: "#FFFFFF",
                        border: "none",
                        padding: "10px 20px",
                        borderRadius: 8,
                        cursor: "pointer",
                        fontSize: 13,
                        fontWeight: 600,
                    }, children: "Crear mi primera ruta \u2192" })] }));
    }
    const leccionActiva = ruta.temario?.find((t) => t.id === activeLeccionId);
    const conversacionesFiltradas = conversaciones.filter((c) => {
        if (!searchHistory.trim())
            return true;
        const q = searchHistory.toLowerCase();
        return (c.leccion_titulo.toLowerCase().includes(q) ||
            c.ruta_tema.toLowerCase().includes(q) ||
            c.ultimo_mensaje.toLowerCase().includes(q));
    });
    return (_jsxs("div", { className: "animate-fade-in", style: {
            width: "100%",
            maxWidth: 1240,
            margin: "0 auto",
            fontFamily: "'Open Sans', system-ui, sans-serif",
            display: "flex",
            gap: 20,
            height: "calc(100vh - 120px)",
            minHeight: 520,
        }, children: [sidebarOpen && (_jsxs("aside", { style: {
                    width: 310,
                    flexShrink: 0,
                    background: "#FFFFFF",
                    border: "1px solid #E2E8F0",
                    borderRadius: 14,
                    display: "flex",
                    flexDirection: "column",
                    overflow: "hidden",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                }, children: [_jsxs("div", { style: {
                            padding: "16px 16px 12px",
                            borderBottom: "1px solid #F1F5F9",
                            display: "flex",
                            flexDirection: "column",
                            gap: 10,
                        }, children: [_jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [_jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8 }, children: [_jsx("span", { style: { fontSize: 14, fontWeight: 700, color: "#0F172A" }, children: "Mis chats" }), _jsx("span", { style: {
                                                    background: "#EFF6FF",
                                                    color: "#2563EB",
                                                    border: "1px solid #DBEAFE",
                                                    borderRadius: 10,
                                                    padding: "1px 7px",
                                                    fontSize: 11,
                                                    fontWeight: 700,
                                                }, children: conversaciones.length })] }), _jsxs("button", { onClick: openNewChatModal, title: "Iniciar consulta en otra lecci\u00F3n", style: {
                                            background: "#0F172A",
                                            color: "#FFFFFF",
                                            border: "none",
                                            borderRadius: 7,
                                            padding: "5px 10px",
                                            fontSize: 12,
                                            fontWeight: 600,
                                            cursor: "pointer",
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: 5,
                                        }, children: [_jsx("span", { style: { fontSize: 14, lineHeight: 1 }, children: "+" }), " Nuevo chat"] })] }), conversaciones.length > 0 && (_jsxs("div", { style: {
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 8,
                                    background: "#F8FAFC",
                                    border: "1px solid #E2E8F0",
                                    borderRadius: 8,
                                    padding: "6px 10px",
                                }, children: [_jsxs("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "#94A3B8", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("circle", { cx: "11", cy: "11", r: "8" }), _jsx("line", { x1: "21", y1: "21", x2: "16.65", y2: "16.65" })] }), _jsx("input", { type: "text", placeholder: "Buscar en tu historial...", value: searchHistory, onChange: (e) => setSearchHistory(e.target.value), style: {
                                            border: "none",
                                            background: "transparent",
                                            outline: "none",
                                            fontSize: 12.5,
                                            color: "#0F172A",
                                            width: "100%",
                                        } }), searchHistory && (_jsx("button", { onClick: () => setSearchHistory(""), style: {
                                            background: "transparent",
                                            border: "none",
                                            color: "#94A3B8",
                                            cursor: "pointer",
                                            padding: 0,
                                            fontSize: 13,
                                            lineHeight: 1,
                                        }, children: "\u00D7" }))] }))] }), _jsx("div", { style: {
                            flex: 1,
                            overflowY: "auto",
                            padding: "8px",
                            display: "flex",
                            flexDirection: "column",
                            gap: 4,
                        }, children: conversaciones.length === 0 ? (_jsxs("div", { style: {
                                textAlign: "center",
                                padding: "36px 16px",
                                color: "#64748B",
                            }, children: [_jsx("div", { style: {
                                        width: 38,
                                        height: 38,
                                        borderRadius: 10,
                                        background: "#F8FAFC",
                                        border: "1px solid #E2E8F0",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        margin: "0 auto 10px",
                                        color: "#94A3B8",
                                    }, children: _jsx("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", children: _jsx("path", { d: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" }) }) }), _jsx("p", { style: { margin: "0 0 4px", fontSize: 13, fontWeight: 600, color: "#334155" }, children: "Sin chats todav\u00EDa" }), _jsx("p", { style: { margin: 0, fontSize: 12, lineHeight: 1.5 }, children: "Tus conversaciones con el Tutor IA aparecer\u00E1n aqu\u00ED autom\u00E1ticamente." })] })) : conversacionesFiltradas.length === 0 ? (_jsxs("div", { style: { textAlign: "center", padding: "28px 12px", color: "#94A3B8", fontSize: 12.5 }, children: ["No se encontraron chats para \"", searchHistory, "\"."] })) : (conversacionesFiltradas.map((conv) => {
                            const isSelected = conv.leccion_id === activeLeccionId;
                            const isConfirming = confirmDeleteId === conv.leccion_id;
                            const preview = stripMarkdownPreview(conv.ultimo_mensaje);
                            return (_jsxs("div", { onClick: () => handleSelectConversacion(conv), style: {
                                    padding: "10px 12px",
                                    borderRadius: 10,
                                    cursor: "pointer",
                                    background: isSelected ? "#EFF6FF" : "transparent",
                                    border: isSelected ? "1px solid #BFDBFE" : "1px solid transparent",
                                    transition: "all 0.15s ease",
                                    position: "relative",
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 5,
                                }, onMouseEnter: (e) => {
                                    if (!isSelected)
                                        e.currentTarget.style.background = "#F8FAFC";
                                }, onMouseLeave: (e) => {
                                    if (!isSelected)
                                        e.currentTarget.style.background = "transparent";
                                }, children: [_jsxs("div", { style: {
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            gap: 6,
                                        }, children: [_jsx("span", { style: {
                                                    fontSize: 10.5,
                                                    fontWeight: 600,
                                                    color: isSelected ? "#2563EB" : "#64748B",
                                                    background: isSelected ? "#DBEAFE" : "#F1F5F9",
                                                    padding: "2px 7px",
                                                    borderRadius: 6,
                                                    whiteSpace: "nowrap",
                                                    overflow: "hidden",
                                                    textOverflow: "ellipsis",
                                                    maxWidth: 175,
                                                }, title: conv.ruta_tema, children: conv.ruta_tema }), _jsx("span", { style: { fontSize: 10.5, color: "#94A3B8", flexShrink: 0 }, children: formatFechaRelativa(conv.ultimo_mensaje_en) })] }), _jsx("div", { style: {
                                            fontSize: 13,
                                            fontWeight: isSelected ? 700 : 600,
                                            color: isSelected ? "#1E3A8A" : "#0F172A",
                                            lineHeight: 1.35,
                                            display: "-webkit-box",
                                            WebkitLineClamp: 2,
                                            WebkitBoxOrient: "vertical",
                                            overflow: "hidden",
                                        }, title: conv.leccion_titulo, children: conv.leccion_titulo }), isConfirming ? (_jsxs("div", { onClick: (e) => e.stopPropagation(), style: {
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            background: "#FEF2F2",
                                            border: "1px solid #FECACA",
                                            borderRadius: 6,
                                            padding: "4px 8px",
                                            marginTop: 2,
                                        }, children: [_jsx("span", { style: { fontSize: 11, color: "#B91C1C", fontWeight: 600 }, children: "\u00BFBorrar este chat?" }), _jsxs("div", { style: { display: "flex", gap: 6 }, children: [_jsx("button", { disabled: deletingId === conv.leccion_id, onClick: (e) => handleDeleteConversacion(conv.leccion_id, e), style: {
                                                            background: "#DC2626",
                                                            color: "#FFFFFF",
                                                            border: "none",
                                                            borderRadius: 4,
                                                            padding: "2px 7px",
                                                            fontSize: 11,
                                                            fontWeight: 600,
                                                            cursor: "pointer",
                                                        }, children: deletingId === conv.leccion_id ? "..." : "Sí" }), _jsx("button", { onClick: (e) => {
                                                            e.stopPropagation();
                                                            setConfirmDeleteId(null);
                                                        }, style: {
                                                            background: "#FFFFFF",
                                                            color: "#475569",
                                                            border: "1px solid #CBD5E1",
                                                            borderRadius: 4,
                                                            padding: "2px 7px",
                                                            fontSize: 11,
                                                            fontWeight: 600,
                                                            cursor: "pointer",
                                                        }, children: "No" })] })] })) : (_jsxs("div", { style: {
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            gap: 8,
                                        }, children: [_jsxs("span", { style: {
                                                    fontSize: 12,
                                                    color: "#64748B",
                                                    whiteSpace: "nowrap",
                                                    overflow: "hidden",
                                                    textOverflow: "ellipsis",
                                                    flex: 1,
                                                }, children: [conv.ultimo_rol === "user" ? "Tú: " : "", preview || "Conversación iniciada"] }), _jsxs("div", { style: { display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }, children: [_jsxs("span", { style: {
                                                            fontSize: 10.5,
                                                            color: "#94A3B8",
                                                            fontWeight: 600,
                                                        }, title: `${conv.total_mensajes} mensajes`, children: [conv.total_mensajes, " msj"] }), _jsx("button", { onClick: (e) => {
                                                            e.stopPropagation();
                                                            setConfirmDeleteId(conv.leccion_id);
                                                        }, title: "Borrar historial de este chat", style: {
                                                            background: "transparent",
                                                            border: "none",
                                                            color: "#94A3B8",
                                                            cursor: "pointer",
                                                            padding: 3,
                                                            borderRadius: 4,
                                                            display: "flex",
                                                            alignItems: "center",
                                                            justifyContent: "center",
                                                        }, onMouseEnter: (e) => (e.currentTarget.style.color = "#DC2626"), onMouseLeave: (e) => (e.currentTarget.style.color = "#94A3B8"), children: _jsxs("svg", { width: "13", height: "13", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("polyline", { points: "3 6 5 6 21 6" }), _jsx("path", { d: "M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" }), _jsx("path", { d: "M10 11v6" }), _jsx("path", { d: "M14 11v6" })] }) })] })] }))] }, conv.leccion_id));
                        })) })] })), _jsxs("div", { style: {
                    flex: 1,
                    minWidth: 0,
                    display: "flex",
                    flexDirection: "column",
                    height: "100%",
                }, children: [sendError && (_jsxs("div", { style: { background: "#FEF2F2", border: "1px solid #FECACA", color: "#DC2626", padding: "10px 14px", borderRadius: 10, fontSize: 13, marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }, children: [_jsx("span", { children: sendError }), _jsx("button", { type: "button", onClick: () => setSendError(null), style: { background: "transparent", border: "none", color: "#DC2626", cursor: "pointer", fontWeight: 700, fontSize: 14 }, children: "\u00D7" })] })), _jsxs("div", { style: {
                            background: "#FFFFFF",
                            border: "1px solid #E2E8F0",
                            borderRadius: 14,
                            padding: "12px 16px",
                            display: "flex",
                            alignItems: "center",
                            gap: 14,
                            marginBottom: 14,
                            boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                            flexWrap: "wrap",
                        }, children: [onBackToLesson && (_jsx("button", { type: "button", onClick: onBackToLesson, style: {
                                    background: "#FFFFFF",
                                    border: "1px solid #CBD5E1",
                                    color: "#334155",
                                    borderRadius: 8,
                                    padding: "8px 12px",
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 6,
                                    fontSize: 12.5,
                                    fontWeight: 600,
                                    flexShrink: 0,
                                }, children: "\u2190 Volver a la lecci\u00F3n" })), _jsxs("button", { onClick: () => setSidebarOpen((prev) => !prev), title: sidebarOpen ? "Ocultar historial de chats" : "Mostrar historial de chats", style: {
                                    background: sidebarOpen ? "#EFF6FF" : "#F8FAFC",
                                    border: `1px solid ${sidebarOpen ? "#BFDBFE" : "#CBD5E1"}`,
                                    color: sidebarOpen ? "#2563EB" : "#475569",
                                    borderRadius: 8,
                                    padding: "8px 10px",
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 6,
                                    fontSize: 12.5,
                                    fontWeight: 600,
                                    flexShrink: 0,
                                }, children: [_jsxs("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("rect", { x: "3", y: "3", width: "18", height: "18", rx: "2", ry: "2" }), _jsx("line", { x1: "9", y1: "3", x2: "9", y2: "21" })] }), !sidebarOpen && _jsxs("span", { children: ["Historial (", conversaciones.length, ")"] })] }), _jsxs("div", { style: { flex: 1, display: "flex", gap: 14, flexWrap: "wrap", minWidth: 0 }, children: [_jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 3, flex: 1, minWidth: 180 }, children: [_jsx("span", { style: {
                                                    fontSize: 10.5,
                                                    color: "#64748B",
                                                    textTransform: "uppercase",
                                                    letterSpacing: "0.04em",
                                                    fontWeight: 600,
                                                }, children: "Ruta activa" }), _jsxs("select", { value: activeRutaId || "", onChange: (e) => handleRutaChange(e.target.value), style: {
                                                    background: "#F8FAFC",
                                                    border: "1px solid #CBD5E1",
                                                    color: "#0F172A",
                                                    padding: "6px 10px",
                                                    borderRadius: 8,
                                                    fontSize: 13,
                                                    outline: "none",
                                                    cursor: "pointer",
                                                    width: "100%",
                                                }, children: [_jsx("option", { value: ruta.id, children: ruta.titulo }), todasLasRutas
                                                        .filter((r) => r.id !== ruta.id)
                                                        .map((r) => (_jsx("option", { value: r.id, children: r.titulo }, r.id)))] })] }), _jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 3, flex: 1.3, minWidth: 200 }, children: [_jsx("span", { style: {
                                                    fontSize: 10.5,
                                                    color: "#64748B",
                                                    textTransform: "uppercase",
                                                    letterSpacing: "0.04em",
                                                    fontWeight: 600,
                                                }, children: "Lecci\u00F3n en consulta" }), _jsx("select", { value: activeLeccionId || "", onChange: (e) => handleLeccionChange(e.target.value), style: {
                                                    background: "#EFF6FF",
                                                    border: "1px solid #BFDBFE",
                                                    color: "#1D4ED8",
                                                    padding: "6px 10px",
                                                    borderRadius: 8,
                                                    fontSize: 13,
                                                    outline: "none",
                                                    cursor: "pointer",
                                                    fontWeight: 600,
                                                    width: "100%",
                                                }, children: ruta.temario?.map((t) => {
                                                    const hasMsgs = conversaciones.some((c) => c.leccion_id === t.id);
                                                    return (_jsxs("option", { value: t.id, children: [hasMsgs ? "[Chat] " : "", t.nombre] }, t.id));
                                                }) })] })] }), setActive && (_jsx("button", { onClick: () => {
                                    onSelectRuta?.(activeRutaId);
                                    onSelectLeccion?.(activeLeccionId);
                                    const nodo = ruta?.temario?.find((t) => t.id === activeLeccionId);
                                    if (nodo?.tipo === "quiz" || nodo?.tipo === "boss") {
                                        setActive("examen");
                                    }
                                    else if (nodo?.tipo === "minijuego") {
                                        setActive("minijuego");
                                    }
                                    else {
                                        setActive("leccion_contenido");
                                    }
                                }, title: "Abrir el contenido te\u00F3rico de esta lecci\u00F3n", style: {
                                    background: "#FFFFFF",
                                    border: "1px solid #E2E8F0",
                                    color: "#334155",
                                    borderRadius: 8,
                                    padding: "7px 12px",
                                    fontSize: 12.5,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                    flexShrink: 0,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 5,
                                }, onMouseEnter: (e) => {
                                    e.currentTarget.style.borderColor = "#CBD5E1";
                                    e.currentTarget.style.background = "#F8FAFC";
                                }, onMouseLeave: (e) => {
                                    e.currentTarget.style.borderColor = "#E2E8F0";
                                    e.currentTarget.style.background = "#FFFFFF";
                                }, children: "Ver lecci\u00F3n \u2192" }))] }), _jsxs("div", { style: {
                            flex: 1,
                            overflowY: "auto",
                            marginBottom: 14,
                            padding: "12px 6px",
                            display: "flex",
                            flexDirection: "column",
                            gap: 14,
                        }, children: [loadingChat ? (_jsx("div", { style: { color: "#64748B", textAlign: "center", margin: "auto", fontSize: 13.5 }, children: "Cargando mensajes de la conversaci\u00F3n..." })) : mensajes.length === 0 ? (_jsxs("div", { style: {
                                    textAlign: "center",
                                    color: "#64748B",
                                    marginTop: "auto",
                                    marginBottom: "auto",
                                    padding: "20px",
                                }, children: [_jsx("div", { style: {
                                            width: 48,
                                            height: 48,
                                            borderRadius: 12,
                                            background: "#EFF6FF",
                                            color: "#2563EB",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            margin: "0 auto 16px",
                                        }, children: _jsxs("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("rect", { x: "3", y: "11", width: "18", height: "10", rx: "2" }), _jsx("circle", { cx: "12", cy: "5", r: "2" }), _jsx("path", { d: "M12 7v4" })] }) }), _jsx("h3", { style: { margin: "0 0 6px", color: "#0F172A", fontSize: 18, fontWeight: 700 }, children: "Tutor IA de estudio" }), _jsxs("p", { style: { margin: "0 auto", fontSize: 14, maxWidth: 480, lineHeight: 1.5 }, children: ["\u00BFTienes dudas sobre ", _jsx("strong", { children: leccionActiva?.nombre }), "? Elige una sugerencia o escribe tu pregunta y se guardar\u00E1 en tu historial."] }), _jsx("div", { style: {
                                            display: "flex",
                                            flexWrap: "wrap",
                                            gap: 10,
                                            justifyContent: "center",
                                            marginTop: 24,
                                        }, children: sugerencias.map((sug, idx) => (_jsx("button", { onClick: () => handleSend(sug), style: {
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
                                            }, onMouseEnter: (e) => {
                                                e.currentTarget.style.borderColor = "#2563EB";
                                                e.currentTarget.style.color = "#2563EB";
                                                e.currentTarget.style.background = "#EFF6FF";
                                            }, onMouseLeave: (e) => {
                                                e.currentTarget.style.borderColor = "#CBD5E1";
                                                e.currentTarget.style.color = "#0F172A";
                                                e.currentTarget.style.background = "#FFFFFF";
                                            }, children: sug }, idx))) })] })) : (mensajes.map((msg, idx) => (_jsxs("div", { style: {
                                    alignSelf: msg.rol === "user" ? "flex-end" : "flex-start",
                                    maxWidth: "84%",
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: msg.rol === "user" ? "flex-end" : "flex-start",
                                    gap: 4,
                                }, children: [_jsx("div", { style: {
                                            background: msg.rol === "user" ? "#0F172A" : "#FFFFFF",
                                            border: msg.rol === "user" ? "none" : "1px solid #E2E8F0",
                                            padding: "14px 18px",
                                            borderRadius: msg.rol === "user" ? "14px 14px 2px 14px" : "14px 14px 14px 2px",
                                            color: msg.rol === "user" ? "#FFFFFF" : "#0F172A",
                                            boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                                            lineHeight: 1.6,
                                            fontSize: 14,
                                            width: "100%",
                                        }, children: _jsx("div", { className: msg.rol === "user" ? "markdown-content user-markdown-bubble" : "markdown-content", children: _jsx(ReactMarkdown, { remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [rehypeKatex], components: {
                                                    table: ({ children }) => (_jsx("div", { style: {
                                                            overflowX: "auto",
                                                            margin: "12px 0",
                                                            borderRadius: 8,
                                                            border: "1px solid #E2E8F0",
                                                        }, children: _jsx("table", { style: {
                                                                width: "100%",
                                                                borderCollapse: "collapse",
                                                                textAlign: "left",
                                                                fontSize: 13,
                                                            }, children: children }) })),
                                                    thead: ({ children }) => (_jsx("thead", { style: {
                                                            background: "#F8FAFC",
                                                            borderBottom: "2px solid #E2E8F0",
                                                        }, children: children })),
                                                    th: ({ children }) => (_jsx("th", { style: {
                                                            padding: "8px 12px",
                                                            fontWeight: 600,
                                                            color: "#0F172A",
                                                            borderRight: "1px solid #E2E8F0",
                                                        }, children: children })),
                                                    td: ({ children }) => (_jsx("td", { style: {
                                                            padding: "8px 12px",
                                                            borderBottom: "1px solid #F1F5F9",
                                                            borderRight: "1px solid #F1F5F9",
                                                        }, children: children })),
                                                }, children: (() => {
                                                    let text = msg.text || "";
                                                    text = text.replace(/(\|\s*)\n\s*\n+(\s*\|)/g, "$1\n$2");
                                                    text = text.replace(/([^\n|])\n(\|)/g, "$1\n\n$2");
                                                    text = text.replace(/(\|\s*)\n([^\n|])/g, "$1\n\n$2");
                                                    return text;
                                                })() }) }) }), msg.creado_en && (_jsxs("span", { style: { fontSize: 10.5, color: "#94A3B8", padding: "0 4px" }, children: [msg.rol === "user" ? "Tú" : "Tutor IA", " \u00B7 ", formatHoraMensaje(msg.creado_en)] }))] }, msg.id || idx)))), sending && (_jsxs("div", { style: {
                                    alignSelf: "flex-start",
                                    background: "#FFFFFF",
                                    border: "1px solid #E2E8F0",
                                    padding: "12px 18px",
                                    borderRadius: "14px 14px 14px 2px",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "8px",
                                    boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                                }, children: [_jsx("span", { style: { color: "#64748B", fontSize: 13, fontWeight: 500 }, children: "El tutor est\u00E1 respondiendo" }), _jsxs("div", { style: { display: "flex", gap: 4 }, children: [_jsx("span", { style: {
                                                    width: 6,
                                                    height: 6,
                                                    borderRadius: "50%",
                                                    background: "#2563EB",
                                                    animation: "pulse 1s infinite",
                                                } }), _jsx("span", { style: {
                                                    width: 6,
                                                    height: 6,
                                                    borderRadius: "50%",
                                                    background: "#2563EB",
                                                    animation: "pulse 1s infinite 0.2s",
                                                } }), _jsx("span", { style: {
                                                    width: 6,
                                                    height: 6,
                                                    borderRadius: "50%",
                                                    background: "#2563EB",
                                                    animation: "pulse 1s infinite 0.4s",
                                                } })] })] })), _jsx("div", { ref: chatEndRef })] }), _jsxs("div", { style: { position: "relative", marginTop: "auto" }, children: [showMentions && filteredMentions.length > 0 && (_jsxs("div", { style: {
                                    position: "absolute",
                                    bottom: "100%",
                                    left: 0,
                                    marginBottom: 8,
                                    background: "#FFFFFF",
                                    border: "1px solid #CBD5E1",
                                    borderRadius: 10,
                                    padding: "6px 0",
                                    boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                                    zIndex: 50,
                                    minWidth: 260,
                                }, children: [_jsx("div", { style: {
                                            padding: "4px 14px 6px",
                                            fontSize: 11,
                                            color: "#94A3B8",
                                            fontWeight: 600,
                                            borderBottom: "1px solid #F1F5F9",
                                            textTransform: "uppercase",
                                        }, children: "Atajos de contexto" }), filteredMentions.map((m) => (_jsxs("div", { onClick: () => handleMentionSelect(m.label), style: {
                                            padding: "8px 14px",
                                            cursor: "pointer",
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: 2,
                                        }, onMouseEnter: (e) => (e.currentTarget.style.background = "#F8FAFC"), onMouseLeave: (e) => (e.currentTarget.style.background = "transparent"), children: [_jsx("span", { style: { color: "#2563EB", fontWeight: 600, fontSize: 13 }, children: m.label }), _jsx("span", { style: { color: "#64748B", fontSize: 11 }, children: m.desc })] }, m.id)))] })), _jsxs("div", { style: {
                                    display: "flex",
                                    background: "#FFFFFF",
                                    border: "1px solid #CBD5E1",
                                    borderRadius: 12,
                                    padding: "6px 8px 6px 16px",
                                    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                                    alignItems: "center",
                                }, children: [_jsx("input", { ref: inputRef, type: "text", placeholder: `Escribe tu consulta sobre ${leccionActiva?.nombre || "la lección"}... (usa @ para contexto)`, value: inputMsg, onChange: handleInputChange, onKeyDown: handleKeyDown, disabled: sending, style: {
                                            flex: 1,
                                            border: "none",
                                            background: "transparent",
                                            color: "#0F172A",
                                            fontSize: 14,
                                            outline: "none",
                                            padding: "8px 0",
                                        } }), _jsx("button", { onClick: () => handleSend(inputMsg), disabled: sending || !inputMsg.trim(), style: {
                                            background: sending || !inputMsg.trim() ? "#F1F5F9" : "#0F172A",
                                            color: sending || !inputMsg.trim() ? "#94A3B8" : "#FFFFFF",
                                            border: "none",
                                            borderRadius: 8,
                                            padding: "9px 18px",
                                            fontSize: 13,
                                            fontWeight: 600,
                                            cursor: sending || !inputMsg.trim() ? "not-allowed" : "pointer",
                                            transition: "all 0.15s ease",
                                        }, children: "Enviar" })] })] })] }), showNewChatModal && (_jsx("div", { onClick: () => setShowNewChatModal(false), style: {
                    position: "fixed",
                    inset: 0,
                    background: "rgba(15, 23, 42, 0.45)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 1000,
                    padding: 16,
                }, children: _jsxs("div", { onClick: (e) => e.stopPropagation(), style: {
                        background: "#FFFFFF",
                        borderRadius: 16,
                        border: "1px solid #E2E8F0",
                        padding: 24,
                        width: "100%",
                        maxWidth: 460,
                        boxShadow: "0 20px 40px rgba(15,23,42,0.16)",
                    }, children: [_jsxs("div", { style: {
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                marginBottom: 6,
                            }, children: [_jsx("h3", { style: { margin: 0, fontSize: 17, fontWeight: 700, color: "#0F172A" }, children: "Nueva consulta con el Tutor IA" }), _jsx("button", { onClick: () => setShowNewChatModal(false), style: {
                                        background: "transparent",
                                        border: "none",
                                        color: "#94A3B8",
                                        fontSize: 20,
                                        cursor: "pointer",
                                        lineHeight: 1,
                                    }, children: "\u00D7" })] }), _jsx("p", { style: { margin: "0 0 18px", fontSize: 13, color: "#64748B", lineHeight: 1.5 }, children: "Selecciona la ruta y la lecci\u00F3n sobre la que deseas iniciar o retomar una conversaci\u00F3n." }), _jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 14 }, children: [_jsxs("div", { children: [_jsx("label", { style: {
                                                display: "block",
                                                fontSize: 12,
                                                fontWeight: 600,
                                                color: "#334155",
                                                marginBottom: 6,
                                            }, children: "Ruta de aprendizaje" }), _jsx("select", { value: modalRutaId, onChange: (e) => handleModalRutaSelect(e.target.value), style: {
                                                width: "100%",
                                                padding: "9px 12px",
                                                borderRadius: 8,
                                                border: "1px solid #CBD5E1",
                                                background: "#F8FAFC",
                                                color: "#0F172A",
                                                fontSize: 13.5,
                                                outline: "none",
                                            }, children: todasLasRutas.map((r) => (_jsx("option", { value: r.id, children: r.titulo }, r.id))) })] }), _jsxs("div", { children: [_jsx("label", { style: {
                                                display: "block",
                                                fontSize: 12,
                                                fontWeight: 600,
                                                color: "#334155",
                                                marginBottom: 6,
                                            }, children: "Lecci\u00F3n o tema" }), loadingModalRuta ? (_jsx("div", { style: { fontSize: 13, color: "#64748B", padding: "8px 0" }, children: "Cargando temario..." })) : (_jsx("select", { value: modalLeccionId, onChange: (e) => setModalLeccionId(e.target.value), style: {
                                                width: "100%",
                                                padding: "9px 12px",
                                                borderRadius: 8,
                                                border: "1px solid #CBD5E1",
                                                background: "#FFFFFF",
                                                color: "#0F172A",
                                                fontSize: 13.5,
                                                outline: "none",
                                            }, children: modalRutaDetalle?.temario?.map((t) => {
                                                const yaTieneChat = conversaciones.some((c) => c.leccion_id === t.id);
                                                return (_jsxs("option", { value: t.id, children: [yaTieneChat ? "(Con historial) " : "(Nuevo) ", t.nombre] }, t.id));
                                            }) }))] })] }), _jsxs("div", { style: {
                                display: "flex",
                                justifyContent: "flex-end",
                                gap: 10,
                                marginTop: 22,
                            }, children: [_jsx("button", { onClick: () => setShowNewChatModal(false), style: {
                                        background: "#FFFFFF",
                                        border: "1px solid #CBD5E1",
                                        color: "#475569",
                                        borderRadius: 8,
                                        padding: "8px 16px",
                                        fontSize: 13,
                                        fontWeight: 600,
                                        cursor: "pointer",
                                    }, children: "Cancelar" }), _jsx("button", { onClick: confirmNewChatSelection, disabled: !modalLeccionId || loadingModalRuta, style: {
                                        background: "#2563EB",
                                        border: "none",
                                        color: "#FFFFFF",
                                        borderRadius: 8,
                                        padding: "8px 18px",
                                        fontSize: 13,
                                        fontWeight: 600,
                                        cursor: !modalLeccionId || loadingModalRuta ? "not-allowed" : "pointer",
                                        opacity: !modalLeccionId || loadingModalRuta ? 0.6 : 1,
                                    }, children: "Abrir chat" })] })] }) }))] }));
}
