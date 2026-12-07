import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
export function SocialLobby({ user, loading, errorMsg, noticeMsg, matchmaking, salasPublicas, misSesiones, creandoSala, uniendoseSala, onRefresh, onCrearSala, onUnirsePorCodigo, onEntrarASala, onFinalizarSalaDesdeLobby, onVerResumenSesion, onInvitarCompanero, }) {
    const [lobbyTab, setLobbyTab] = useState("salas");
    const [searchSalas, setSearchSalas] = useState("");
    const [filtroMisSesiones, setFiltroMisSesiones] = useState("todas");
    const [codigoUnirse, setCodigoUnirse] = useState("");
    const [showCrearModal, setShowCrearModal] = useState(false);
    const [temaNuevo, setTemaNuevo] = useState("");
    const [finalizandoId, setFinalizandoId] = useState(null);
    const [confirmFinalizarId, setConfirmFinalizarId] = useState(null);
    const sesionActivaPropia = misSesiones.find((s) => s.estado === "activa");
    const companeros = matchmaking?.companeros_sugeridos || [];
    const salasFiltradas = salasPublicas.filter((s) => {
        if (!searchSalas.trim())
            return true;
        const q = searchSalas.toLowerCase();
        return (s.tema.toLowerCase().includes(q) ||
            s.creador_nombre.toLowerCase().includes(q) ||
            s.codigo_invitacion.toLowerCase().includes(q));
    });
    const misSesionesFiltradas = misSesiones.filter((s) => {
        if (filtroMisSesiones === "todas")
            return true;
        return s.estado === filtroMisSesiones;
    });
    const handleSubmitCrear = async (e) => {
        e.preventDefault();
        const tema = temaNuevo.trim() || "Estudio Colaborativo";
        const ok = await onCrearSala(tema);
        if (ok !== false) {
            setTemaNuevo("");
            setShowCrearModal(false);
        }
    };
    const handleSubmitUnirse = async (e) => {
        e.preventDefault();
        if (!codigoUnirse.trim())
            return;
        const ok = await onUnirsePorCodigo(codigoUnirse.trim());
        if (ok !== false) {
            setCodigoUnirse("");
        }
    };
    const handleFinalizarClick = (sesionId) => {
        setConfirmFinalizarId(sesionId);
    };
    const ejecutarFinalizarSala = async () => {
        if (!confirmFinalizarId)
            return;
        const sesionId = confirmFinalizarId;
        setConfirmFinalizarId(null);
        setFinalizandoId(sesionId);
        try {
            await onFinalizarSalaDesdeLobby(sesionId);
        }
        finally {
            setFinalizandoId(null);
        }
    };
    return (_jsxs("div", { className: "animate-fade-in", style: {
            maxWidth: 1120,
            margin: "0 auto",
            paddingBottom: 40,
            fontFamily: "'Open Sans', system-ui, sans-serif",
        }, children: [_jsx("div", { style: {
                    background: "#FFFFFF",
                    border: "1px solid #E2E8F0",
                    borderRadius: 16,
                    padding: "24px 28px",
                    marginBottom: 20,
                    boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 18,
                }, children: _jsxs("div", { style: {
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 16,
                    }, children: [_jsxs("div", { children: [_jsx("h1", { style: {
                                        fontSize: 24,
                                        fontWeight: 800,
                                        color: "#0F172A",
                                        margin: "0 0 4px",
                                        letterSpacing: "-0.02em",
                                    }, children: "Estudio Colaborativo" }), _jsx("p", { style: { fontSize: 13.5, color: "#64748B", margin: 0 }, children: "Aprende en tiempo real con chat en vivo, pizarra compartida, Pomodoro grupal y retos generados con IA." })] }), _jsxs("div", { style: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }, children: [_jsxs("form", { onSubmit: handleSubmitUnirse, style: {
                                        display: "flex",
                                        alignItems: "center",
                                        background: "#F8FAFC",
                                        border: "1px solid #CBD5E1",
                                        borderRadius: 9,
                                        padding: "3px 4px 3px 12px",
                                        gap: 6,
                                    }, children: [_jsx("input", { type: "text", placeholder: "C\u00F3digo (ej. ABC-123)", value: codigoUnirse, onChange: (e) => setCodigoUnirse(e.target.value.toUpperCase()), style: {
                                                border: "none",
                                                background: "transparent",
                                                outline: "none",
                                                fontSize: 13,
                                                fontWeight: 600,
                                                color: "#0F172A",
                                                width: 145,
                                                letterSpacing: "0.04em",
                                            } }), _jsx("button", { type: "submit", disabled: uniendoseSala || !codigoUnirse.trim(), style: {
                                                background: codigoUnirse.trim() ? "#0F172A" : "#E2E8F0",
                                                color: codigoUnirse.trim() ? "#FFFFFF" : "#94A3B8",
                                                border: "none",
                                                borderRadius: 7,
                                                padding: "7px 12px",
                                                fontSize: 12.5,
                                                fontWeight: 600,
                                                cursor: uniendoseSala || !codigoUnirse.trim() ? "not-allowed" : "pointer",
                                            }, children: uniendoseSala ? "..." : "Unirse" })] }), _jsxs("button", { onClick: () => setShowCrearModal(true), style: {
                                        background: "#2563EB",
                                        color: "#FFFFFF",
                                        border: "none",
                                        borderRadius: 9,
                                        padding: "10px 18px",
                                        fontSize: 13.5,
                                        fontWeight: 600,
                                        cursor: "pointer",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: 6,
                                        boxShadow: "0 2px 6px rgba(37,99,235,0.22)",
                                    }, children: [_jsx("span", { style: { fontSize: 16, lineHeight: 1 }, children: "+" }), " Crear sala"] })] })] }) }), sesionActivaPropia && (_jsxs("div", { style: {
                    background: "#EFF6FF",
                    border: "1px solid #BFDBFE",
                    borderRadius: 14,
                    padding: "14px 20px",
                    marginBottom: 18,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 14,
                    flexWrap: "wrap",
                }, children: [_jsxs("div", { style: { display: "flex", alignItems: "center", gap: 12 }, children: [_jsx("span", { style: {
                                    width: 10,
                                    height: 10,
                                    borderRadius: "50%",
                                    background: "#10B981",
                                    flexShrink: 0,
                                } }), _jsxs("div", { children: [_jsx("div", { style: {
                                            fontSize: 11,
                                            fontWeight: 700,
                                            color: "#1D4ED8",
                                            textTransform: "uppercase",
                                            letterSpacing: "0.05em",
                                        }, children: "Tu \u00FAltima sesi\u00F3n activa" }), _jsxs("div", { style: { fontSize: 14.5, fontWeight: 700, color: "#0F172A" }, children: [sesionActivaPropia.tema, " ", _jsxs("span", { style: { fontSize: 12, fontFamily: "monospace", color: "#475569" }, children: ["(", sesionActivaPropia.codigo_invitacion, ")"] })] })] })] }), _jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8 }, children: [user && sesionActivaPropia.creador_id === user.id && (_jsx("button", { onClick: () => handleFinalizarClick(sesionActivaPropia.id), disabled: finalizandoId === sesionActivaPropia.id, style: {
                                    background: "#FFFFFF",
                                    color: "#DC2626",
                                    border: "1px solid #FECACA",
                                    borderRadius: 8,
                                    padding: "8px 13px",
                                    fontSize: 12.5,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                }, children: finalizandoId === sesionActivaPropia.id ? "Cerrando..." : "Finalizar" })), _jsx("button", { onClick: () => onEntrarASala(sesionActivaPropia.codigo_invitacion), style: {
                                    background: "#2563EB",
                                    color: "#FFFFFF",
                                    border: "none",
                                    borderRadius: 8,
                                    padding: "8px 16px",
                                    fontSize: 13,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                }, children: "Volver a la sala \u2192" })] })] })), noticeMsg && (_jsxs("div", { style: {
                    background: "#ECFDF5",
                    border: "1px solid #A7F3D0",
                    color: "#065F46",
                    padding: "11px 16px",
                    borderRadius: 10,
                    marginBottom: 16,
                    fontSize: 13,
                    fontWeight: 600,
                }, children: ["\u2713 ", noticeMsg] })), errorMsg && (_jsx("div", { style: {
                    background: "#FEF2F2",
                    border: "1px solid #FECACA",
                    color: "#DC2626",
                    padding: "11px 16px",
                    borderRadius: 10,
                    marginBottom: 16,
                    fontSize: 13,
                }, children: errorMsg })), _jsxs("div", { style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 12,
                    borderBottom: "1px solid #E2E8F0",
                    marginBottom: 20,
                }, children: [_jsx("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" }, children: [
                            { id: "salas", label: "Salas activas", count: salasPublicas.length },
                            { id: "mis_sesiones", label: "Mis sesiones", count: misSesiones.length },
                            { id: "companeros", label: "Compañeros", count: companeros.length },
                        ].map((tab) => {
                            const active = lobbyTab === tab.id;
                            return (_jsxs("button", { onClick: () => setLobbyTab(tab.id), style: {
                                    background: "transparent",
                                    border: "none",
                                    borderBottom: active ? "2.5px solid #2563EB" : "2.5px solid transparent",
                                    color: active ? "#1D4ED8" : "#64748B",
                                    padding: "10px 14px",
                                    fontSize: 13.5,
                                    fontWeight: active ? 700 : 600,
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 7,
                                    marginBottom: -1,
                                }, children: [_jsx("span", { children: tab.label }), _jsx("span", { style: {
                                            fontSize: 11,
                                            fontWeight: 700,
                                            padding: "1px 7px",
                                            borderRadius: 10,
                                            background: active ? "#EFF6FF" : "#F1F5F9",
                                            color: active ? "#2563EB" : "#64748B",
                                        }, children: tab.count })] }, tab.id));
                        }) }), _jsx("button", { onClick: onRefresh, disabled: loading, style: {
                            background: "#FFFFFF",
                            border: "1px solid #E2E8F0",
                            color: "#475569",
                            borderRadius: 8,
                            padding: "6px 12px",
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: loading ? "wait" : "pointer",
                            marginBottom: 8,
                        }, children: loading ? "Actualizando..." : "↻ Actualizar" })] }), lobbyTab === "salas" && (_jsxs("div", { children: [_jsx("div", { style: { marginBottom: 16, maxWidth: 360 }, children: _jsx("input", { type: "text", placeholder: "Buscar sala por tema, creador o c\u00F3digo...", value: searchSalas, onChange: (e) => setSearchSalas(e.target.value), style: {
                                width: "100%",
                                padding: "9px 14px",
                                borderRadius: 9,
                                border: "1px solid #CBD5E1",
                                background: "#FFFFFF",
                                fontSize: 13,
                                color: "#0F172A",
                                outline: "none",
                                boxSizing: "border-box",
                            } }) }), salasFiltradas.length === 0 ? (_jsxs("div", { style: {
                            background: "#FFFFFF",
                            border: "1px dashed #CBD5E1",
                            borderRadius: 14,
                            padding: "40px 24px",
                            textAlign: "center",
                        }, children: [_jsx("p", { style: { color: "#64748B", fontSize: 14, margin: "0 0 14px" }, children: searchSalas
                                    ? `No se encontraron salas activas para "${searchSalas}".`
                                    : "No hay salas públicas abiertas en este momento." }), _jsx("button", { onClick: () => setShowCrearModal(true), style: {
                                    background: "#2563EB",
                                    color: "#FFFFFF",
                                    border: "none",
                                    borderRadius: 8,
                                    padding: "9px 18px",
                                    fontSize: 13,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                }, children: "+ Abrir la primera sala" })] })) : (_jsx("div", { style: {
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))",
                            gap: 16,
                        }, children: salasFiltradas.map((sala) => (_jsxs("div", { style: {
                                background: "#FFFFFF",
                                border: "1px solid #E2E8F0",
                                borderRadius: 12,
                                padding: "18px 20px",
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "space-between",
                                gap: 14,
                                boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                            }, children: [_jsxs("div", { children: [_jsxs("div", { style: {
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "space-between",
                                                marginBottom: 8,
                                            }, children: [_jsxs("span", { style: {
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        gap: 5,
                                                        fontSize: 11,
                                                        fontWeight: 700,
                                                        color: "#059669",
                                                        background: "#ECFDF5",
                                                        border: "1px solid #A7F3D0",
                                                        padding: "2px 8px",
                                                        borderRadius: 10,
                                                    }, children: ["\u25CF En vivo \u00B7 ", sala.participantes_count, " conectados"] }), _jsx("span", { style: {
                                                        fontSize: 11.5,
                                                        fontFamily: "monospace",
                                                        fontWeight: 700,
                                                        color: "#64748B",
                                                    }, children: sala.codigo_invitacion })] }), _jsx("h3", { style: { margin: "0 0 4px", fontSize: 15.5, fontWeight: 700, color: "#0F172A" }, children: sala.tema }), _jsxs("p", { style: { margin: 0, fontSize: 12.5, color: "#64748B" }, children: ["Creada por ", _jsx("strong", { children: sala.creador_nombre })] })] }), _jsx("button", { onClick: () => onEntrarASala(sala.codigo_invitacion), style: {
                                        background: "#0F172A",
                                        color: "#FFFFFF",
                                        border: "none",
                                        borderRadius: 8,
                                        padding: "9px 14px",
                                        fontSize: 13,
                                        fontWeight: 600,
                                        cursor: "pointer",
                                    }, children: "Entrar a la sala \u2192" })] }, sala.id))) }))] })), lobbyTab === "mis_sesiones" && (_jsxs("div", { children: [_jsx("div", { style: { display: "flex", gap: 8, marginBottom: 16 }, children: [
                            { id: "todas", label: "Todas" },
                            { id: "activa", label: "Activas" },
                            { id: "finalizada", label: "Finalizadas" },
                        ].map((f) => (_jsx("button", { onClick: () => setFiltroMisSesiones(f.id), style: {
                                background: filtroMisSesiones === f.id ? "#0F172A" : "#FFFFFF",
                                color: filtroMisSesiones === f.id ? "#FFFFFF" : "#475569",
                                border: "1px solid #CBD5E1",
                                borderRadius: 16,
                                padding: "5px 14px",
                                fontSize: 12.5,
                                fontWeight: 600,
                                cursor: "pointer",
                            }, children: f.label }, f.id))) }), misSesionesFiltradas.length === 0 ? (_jsx("div", { style: {
                            background: "#FFFFFF",
                            border: "1px dashed #CBD5E1",
                            borderRadius: 14,
                            padding: "36px 24px",
                            textAlign: "center",
                            color: "#64748B",
                            fontSize: 14,
                        }, children: "A\u00FAn no tienes sesiones en esta categor\u00EDa." })) : (_jsx("div", { style: {
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                            gap: 14,
                        }, children: misSesionesFiltradas.map((s) => {
                            const estaActiva = s.estado === "activa";
                            const esCreador = user && s.creador_id === user.id;
                            return (_jsxs("div", { style: {
                                    background: "#FFFFFF",
                                    border: "1px solid #E2E8F0",
                                    borderRadius: 12,
                                    padding: "16px 18px",
                                    display: "flex",
                                    flexDirection: "column",
                                    justifyContent: "space-between",
                                    gap: 10,
                                }, children: [_jsxs("div", { children: [_jsxs("div", { style: {
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "space-between",
                                                    marginBottom: 6,
                                                }, children: [_jsx("span", { style: {
                                                            fontSize: 11,
                                                            fontWeight: 700,
                                                            padding: "2px 8px",
                                                            borderRadius: 10,
                                                            background: estaActiva ? "#ECFDF5" : "#F1F5F9",
                                                            color: estaActiva ? "#059669" : "#64748B",
                                                            border: `1px solid ${estaActiva ? "#A7F3D0" : "#E2E8F0"}`,
                                                        }, children: estaActiva ? "● Activa" : "Finalizada" }), _jsx("span", { style: { fontSize: 11.5, fontFamily: "monospace", fontWeight: 700, color: "#64748B" }, children: s.codigo_invitacion })] }), _jsx("div", { style: { fontSize: 14.5, fontWeight: 700, color: "#0F172A", marginBottom: 4 }, children: s.tema }), _jsxs("div", { style: { fontSize: 12, color: "#64748B" }, children: [esCreador ? "Creada por ti" : `Creada por ${s.creador_nombre}`, " \u00B7", " ", new Date(s.creada_en).toLocaleDateString("es-MX", { day: "numeric", month: "short" })] })] }), estaActiva ? (_jsxs("div", { style: { display: "flex", gap: 8, marginTop: 4 }, children: [_jsx("button", { onClick: () => onEntrarASala(s.codigo_invitacion), style: {
                                                    flex: 1,
                                                    background: "#0F172A",
                                                    color: "#FFFFFF",
                                                    border: "none",
                                                    borderRadius: 7,
                                                    padding: "8px 12px",
                                                    fontSize: 12.5,
                                                    fontWeight: 600,
                                                    cursor: "pointer",
                                                }, children: "Reingresar \u2192" }), esCreador && (_jsx("button", { onClick: () => handleFinalizarClick(s.id), disabled: finalizandoId === s.id, style: {
                                                    background: "#FEF2F2",
                                                    color: "#DC2626",
                                                    border: "1px solid #FECACA",
                                                    borderRadius: 7,
                                                    padding: "8px 12px",
                                                    fontSize: 12.5,
                                                    fontWeight: 600,
                                                    cursor: "pointer",
                                                }, children: finalizandoId === s.id ? "..." : "Finalizar" }))] })) : (_jsx("button", { onClick: () => onVerResumenSesion(s.id), style: {
                                            marginTop: 4,
                                            background: "#EFF6FF",
                                            color: "#1D4ED8",
                                            border: "1px solid #BFDBFE",
                                            borderRadius: 7,
                                            padding: "8px 12px",
                                            fontSize: 12.5,
                                            fontWeight: 600,
                                            cursor: "pointer",
                                            alignSelf: "flex-start",
                                        }, children: "Ver resumen" }))] }, s.id));
                        }) }))] })), lobbyTab === "companeros" && (_jsx("div", { children: companeros.length === 0 ? (_jsxs("div", { style: {
                        background: "#FFFFFF",
                        border: "1px dashed #CBD5E1",
                        borderRadius: 14,
                        padding: "40px 24px",
                        textAlign: "center",
                    }, children: [_jsx("p", { style: { color: "#334155", fontSize: 15, fontWeight: 600, margin: "0 0 6px" }, children: "A\u00FAn no hay otros estudiantes disponibles en tu \u00E1rea" }), _jsx("p", { style: { color: "#64748B", fontSize: 13.5, margin: "0 0 16px" }, children: "Crea una sala y comparte tu c\u00F3digo de invitaci\u00F3n con tus compa\u00F1eros de clase." }), _jsx("button", { onClick: () => setShowCrearModal(true), style: {
                                background: "#2563EB",
                                color: "#FFFFFF",
                                border: "none",
                                borderRadius: 8,
                                padding: "9px 18px",
                                fontSize: 13,
                                fontWeight: 600,
                                cursor: "pointer",
                            }, children: "+ Crear sala y obtener c\u00F3digo" })] })) : (_jsx("div", { style: {
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))",
                        gap: 16,
                    }, children: companeros.map((comp) => (_jsxs("div", { style: {
                            background: "#FFFFFF",
                            border: "1px solid #E2E8F0",
                            borderRadius: 12,
                            padding: "18px",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            gap: 14,
                        }, children: [_jsxs("div", { children: [_jsxs("div", { style: { display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }, children: [_jsx("div", { style: {
                                                    width: 38,
                                                    height: 38,
                                                    borderRadius: "50%",
                                                    background: "#EFF6FF",
                                                    border: "1px solid #DBEAFE",
                                                    color: "#2563EB",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    fontSize: 13,
                                                    fontWeight: 700,
                                                    flexShrink: 0,
                                                }, children: comp.nombre.slice(0, 2).toUpperCase() }), _jsxs("div", { style: { minWidth: 0 }, children: [_jsx("div", { style: { fontSize: 14, fontWeight: 700, color: "#0F172A" }, children: comp.nombre }), _jsxs("div", { style: { fontSize: 12, color: "#64748B" }, children: ["Nivel ", comp.nivel] })] })] }), _jsx("span", { style: {
                                            display: "inline-block",
                                            background: "#F1F5F9",
                                            color: "#475569",
                                            padding: "3px 9px",
                                            borderRadius: 6,
                                            fontSize: 11.5,
                                            fontWeight: 600,
                                        }, children: comp.tag_interes })] }), _jsx("button", { onClick: () => onInvitarCompanero(comp), style: {
                                    background: "#F8FAFC",
                                    border: "1px solid #CBD5E1",
                                    color: "#1D4ED8",
                                    borderRadius: 8,
                                    padding: "8px 12px",
                                    fontSize: 12.5,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                }, children: "Crear sala y copiar c\u00F3digo \u2192" })] }, comp.id))) })) })), showCrearModal && (_jsx("div", { className: "modal-backdrop-in", onClick: () => !creandoSala && setShowCrearModal(false), style: {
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
                        borderRadius: 16,
                        border: "1px solid #E2E8F0",
                        padding: "26px 24px",
                        width: "100%",
                        maxWidth: 440,
                        boxShadow: "0 20px 40px rgba(15,23,42,0.18)",
                    }, children: [_jsx("h3", { style: { margin: "0 0 6px", fontSize: 18, fontWeight: 700, color: "#0F172A" }, children: "Crear nueva sala de estudio" }), _jsx("p", { style: { margin: "0 0 18px", fontSize: 13.5, color: "#64748B", lineHeight: 1.5 }, children: "Define el tema principal. La IA podr\u00E1 generar retos colaborativos basados en este tema." }), _jsxs("form", { onSubmit: handleSubmitCrear, children: [_jsx("label", { style: {
                                        display: "block",
                                        fontSize: 12.5,
                                        fontWeight: 600,
                                        color: "#334155",
                                        marginBottom: 6,
                                    }, children: "Tema o materia" }), _jsx("input", { type: "text", autoFocus: true, placeholder: "Ej. Python desde cero, C\u00E1lculo integral, FastAPI...", value: temaNuevo, onChange: (e) => setTemaNuevo(e.target.value), disabled: creandoSala, style: {
                                        width: "100%",
                                        padding: "10px 14px",
                                        borderRadius: 8,
                                        border: "1px solid #CBD5E1",
                                        fontSize: 14,
                                        color: "#0F172A",
                                        outline: "none",
                                        boxSizing: "border-box",
                                        marginBottom: 18,
                                    } }), _jsxs("div", { style: { display: "flex", justifyContent: "flex-end", gap: 10 }, children: [_jsx("button", { type: "button", onClick: () => setShowCrearModal(false), disabled: creandoSala, style: {
                                                background: "#FFFFFF",
                                                border: "1px solid #CBD5E1",
                                                color: "#475569",
                                                borderRadius: 8,
                                                padding: "9px 16px",
                                                fontSize: 13.5,
                                                fontWeight: 600,
                                                cursor: "pointer",
                                            }, children: "Cancelar" }), _jsx("button", { type: "submit", disabled: creandoSala, style: {
                                                background: "#2563EB",
                                                border: "none",
                                                color: "#FFFFFF",
                                                borderRadius: 8,
                                                padding: "9px 18px",
                                                fontSize: 13.5,
                                                fontWeight: 600,
                                                cursor: creandoSala ? "wait" : "pointer",
                                            }, children: creandoSala ? "Creando..." : "Crear sala →" })] })] })] }) })), confirmFinalizarId && (_jsx("div", { className: "modal-backdrop-in", onClick: () => setConfirmFinalizarId(null), style: {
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
                    }, children: [_jsx("h3", { style: { margin: "0 0 8px", fontSize: 17, fontWeight: 700, color: "#0F172A" }, children: "\u00BFFinalizar esta sala de estudio?" }), _jsx("p", { style: { margin: "0 0 18px", fontSize: 13.5, color: "#475569", lineHeight: 1.55 }, children: "Se cerrar\u00E1 la sala para todos los participantes conectados, se generar\u00E1 el resumen autom\u00E1tico con IA y se otorgar\u00E1 +35 XP al equipo." }), _jsxs("div", { style: { display: "flex", justifyContent: "flex-end", gap: 10 }, children: [_jsx("button", { type: "button", onClick: () => setConfirmFinalizarId(null), style: {
                                        background: "#FFFFFF",
                                        border: "1px solid #CBD5E1",
                                        color: "#475569",
                                        borderRadius: 8,
                                        padding: "8px 16px",
                                        fontSize: 13,
                                        fontWeight: 600,
                                        cursor: "pointer",
                                    }, children: "Cancelar" }), _jsx("button", { type: "button", onClick: ejecutarFinalizarSala, style: {
                                        background: "#DC2626",
                                        border: "none",
                                        color: "#FFFFFF",
                                        borderRadius: 8,
                                        padding: "8px 16px",
                                        fontSize: 13,
                                        fontWeight: 600,
                                        cursor: "pointer",
                                    }, children: "S\u00ED, finalizar sala" })] })] }) }))] }));
}
