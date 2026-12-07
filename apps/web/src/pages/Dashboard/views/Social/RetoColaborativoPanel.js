import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
function TablaPosicionesDuelo({ puntajes, currentUserId, titulo, }) {
    const ordenados = [...puntajes].sort((a, b) => b.puntos - a.puntos || b.aciertos - a.aciertos);
    return (_jsxs("div", { style: {
            background: "#F8FAFC",
            border: "1px solid #E2E8F0",
            borderRadius: 10,
            padding: "12px 14px",
            width: "100%",
            textAlign: "left",
        }, children: [_jsx("div", { style: {
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#334155",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    marginBottom: 8,
                }, children: titulo }), ordenados.length === 0 ? (_jsx("p", { style: { margin: 0, fontSize: 12.5, color: "#64748B" }, children: "A\u00FAn no hay respuestas registradas en este duelo." })) : (_jsx("div", { style: { display: "flex", flexDirection: "column", gap: 6 }, children: ordenados.map((item, idx) => {
                    const esYo = currentUserId && item.user_id === currentUserId;
                    return (_jsxs("div", { style: {
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "7px 10px",
                            borderRadius: 8,
                            background: esYo ? "#EFF6FF" : "#FFFFFF",
                            border: `1px solid ${esYo ? "#BFDBFE" : "#E2E8F0"}`,
                            fontSize: 13,
                        }, children: [_jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8 }, children: [_jsxs("span", { style: {
                                            minWidth: 24,
                                            fontWeight: 800,
                                            color: idx === 0 ? "#1D4ED8" : "#64748B",
                                            fontSize: 12,
                                        }, children: ["#", idx + 1] }), _jsxs("span", { style: { fontWeight: esYo ? 700 : 600, color: "#0F172A" }, children: [item.nombre, esYo ? " (Tú)" : ""] }), typeof item.ultima_ronda_ok === "boolean" && (_jsx("span", { style: {
                                            fontSize: 11,
                                            fontWeight: 700,
                                            padding: "1px 6px",
                                            borderRadius: 6,
                                            background: item.ultima_ronda_ok ? "#ECFDF5" : "#FEF2F2",
                                            color: item.ultima_ronda_ok ? "#059669" : "#DC2626",
                                        }, children: item.ultima_ronda_ok ? "Acertó" : "Falló" }))] }), _jsxs("div", { style: { display: "flex", alignItems: "center", gap: 10 }, children: [_jsxs("span", { style: { fontSize: 12, color: "#64748B" }, children: [item.aciertos, " ", item.aciertos === 1 ? "acierto" : "aciertos"] }), _jsxs("span", { style: {
                                            fontWeight: 800,
                                            color: "#0F172A",
                                            fontSize: 13,
                                            minWidth: 58,
                                            textAlign: "right",
                                        }, children: [item.puntos, " pts"] })] })] }, item.user_id));
                }) }))] }));
}
export function RetoColaborativoPanel({ temaSala, retos, indiceReto, opcionSeleccionada, retoRespondido, retoFinalizado, aciertosEquipo, generandoReto, modoReto, puntajesDuelo, respondieronCount, totalParticipantes, currentUserId, puedeAvanzarDuelo = true, onCambiarModo, onGenerarReto, onResponder, onSiguiente, }) {
    const renderSelectorModo = () => (_jsxs("div", { style: {
            display: "inline-flex",
            background: "#F1F5F9",
            border: "1px solid #E2E8F0",
            borderRadius: 8,
            padding: 3,
            gap: 2,
        }, children: [_jsx("button", { type: "button", onClick: () => modoReto !== "equipo" && onCambiarModo("equipo"), style: {
                    background: modoReto === "equipo" ? "#FFFFFF" : "transparent",
                    color: modoReto === "equipo" ? "#0F172A" : "#64748B",
                    border: "none",
                    borderRadius: 6,
                    padding: "5px 11px",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: modoReto === "equipo" ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                }, children: "Modo Equipo" }), _jsx("button", { type: "button", onClick: () => modoReto !== "duelo" && onCambiarModo("duelo"), style: {
                    background: modoReto === "duelo" ? "#FFFFFF" : "transparent",
                    color: modoReto === "duelo" ? "#2563EB" : "#64748B",
                    border: "none",
                    borderRadius: 6,
                    padding: "5px 11px",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: modoReto === "duelo" ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                }, children: "Modo Duelo" })] }));
    if (retos.length === 0) {
        return (_jsxs("div", { style: {
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                padding: "32px 20px",
                height: "100%",
                gap: 14,
            }, children: [renderSelectorModo(), _jsx("div", { style: {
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
                    }, children: "IA" }), _jsxs("h3", { style: { margin: 0, fontSize: 18, fontWeight: 700, color: "#0F172A" }, children: ["Reto IA sobre \"", temaSala, "\""] }), _jsx("p", { style: { margin: 0, fontSize: 13.5, color: "#64748B", maxWidth: 430, lineHeight: 1.55 }, children: modoReto === "duelo"
                        ? "En Modo Duelo cada participante responde por su cuenta y suma puntos por acierto y rapidez (+120 pts al primer acierto de la ronda, +100 pts al resto)."
                        : "Genera un set de 5 preguntas técnicas adaptadas al tema real de esta sala. Todos los participantes conectados recibirán el mismo reto sincronizado." }), _jsx("button", { onClick: onGenerarReto, disabled: generandoReto, style: {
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
                    }, children: generandoReto ? "Generando preguntas con IA..." : "Generar reto con IA" })] }));
    }
    if (retoFinalizado) {
        const porcentaje = Math.round((aciertosEquipo / retos.length) * 100);
        return (_jsxs("div", { style: {
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                padding: "24px 16px",
                height: "100%",
                gap: 14,
            }, children: [renderSelectorModo(), _jsx("div", { style: {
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
                    }, children: modoReto === "duelo" || porcentaje >= 60 ? "✓" : "!" }), _jsx("h3", { style: { margin: 0, fontSize: 19, fontWeight: 800, color: "#0F172A" }, children: modoReto === "duelo" ? "Duelo completado" : "Reto grupal completado" }), modoReto === "duelo" ? (_jsx("div", { style: { width: "100%", maxWidth: 460 }, children: _jsx(TablaPosicionesDuelo, { puntajes: puntajesDuelo, currentUserId: currentUserId, titulo: "Tabla de posiciones final" }) })) : (_jsxs("p", { style: { margin: 0, fontSize: 14.5, color: "#475569" }, children: ["El equipo logr\u00F3", " ", _jsxs("strong", { style: { color: "#0F172A" }, children: [aciertosEquipo, " de ", retos.length] }), " ", "aciertos (", porcentaje, "%) sobre ", _jsx("strong", { children: temaSala }), "."] })), _jsx("button", { onClick: onGenerarReto, disabled: generandoReto, style: {
                        marginTop: 6,
                        background: "#2563EB",
                        color: "#FFFFFF",
                        border: "none",
                        borderRadius: 10,
                        padding: "10px 22px",
                        fontSize: 13.5,
                        fontWeight: 600,
                        cursor: generandoReto ? "wait" : "pointer",
                    }, children: generandoReto ? "Generando nuevo reto..." : "↻ Generar nuevo reto IA" })] }));
    }
    const retoActual = retos[indiceReto];
    if (!retoActual)
        return null;
    const progressPct = ((indiceReto + 1) / retos.length) * 100;
    return (_jsxs("div", { children: [_jsxs("div", { style: {
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 12,
                    flexWrap: "wrap",
                    gap: 8,
                }, children: [_jsxs("div", { style: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }, children: [renderSelectorModo(), _jsxs("span", { style: {
                                    fontSize: 12,
                                    fontWeight: 700,
                                    color: "#2563EB",
                                    textTransform: "uppercase",
                                    letterSpacing: "0.05em",
                                }, children: ["Pregunta ", indiceReto + 1, " de ", retos.length] }), modoReto === "duelo" ? (_jsxs("span", { style: {
                                    fontSize: 11.5,
                                    fontWeight: 700,
                                    color: "#1D4ED8",
                                    background: "#EFF6FF",
                                    border: "1px solid #BFDBFE",
                                    padding: "2px 8px",
                                    borderRadius: 10,
                                }, children: ["Respondieron: ", respondieronCount, "/", Math.max(1, totalParticipantes)] })) : (_jsxs("span", { style: {
                                    fontSize: 11.5,
                                    fontWeight: 700,
                                    color: "#059669",
                                    background: "#ECFDF5",
                                    border: "1px solid #A7F3D0",
                                    padding: "2px 8px",
                                    borderRadius: 10,
                                }, children: ["Aciertos: ", aciertosEquipo] }))] }), _jsx("button", { onClick: onGenerarReto, disabled: generandoReto, style: {
                            background: "#F8FAFC",
                            border: "1px solid #CBD5E1",
                            color: "#334155",
                            borderRadius: 7,
                            padding: "5px 10px",
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: generandoReto ? "wait" : "pointer",
                        }, children: generandoReto ? "Generando..." : "↻ Nuevo reto IA" })] }), _jsx("div", { style: {
                    width: "100%",
                    height: 6,
                    background: "#F1F5F9",
                    borderRadius: 4,
                    overflow: "hidden",
                    marginBottom: 18,
                }, children: _jsx("div", { style: {
                        width: `${progressPct}%`,
                        height: "100%",
                        background: "#2563EB",
                        transition: "width 0.3s ease",
                    } }) }), _jsx("h3", { style: { fontSize: 16, fontWeight: 700, color: "#0F172A", lineHeight: 1.45, margin: "0 0 18px" }, children: retoActual.pregunta }), _jsx("div", { style: { display: "flex", flexDirection: "column", gap: 10, marginBottom: 18 }, children: retoActual.opciones.map((opcion, idx) => {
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
                        }
                        else if (seleccionada && !esCorrecta) {
                            bg = "#FEF2F2";
                            border = "#EF4444";
                            textColor = "#991B1B";
                        }
                    }
                    else if (seleccionada) {
                        bg = "#EFF6FF";
                        border = "#2563EB";
                        textColor = "#1D4ED8";
                    }
                    return (_jsxs("button", { onClick: () => !retoRespondido && onResponder(idx), disabled: retoRespondido, style: {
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
                        }, children: [_jsx("span", { style: {
                                    width: 24,
                                    height: 24,
                                    borderRadius: "50%",
                                    background: retoRespondido && esCorrecta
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
                                }, children: String.fromCharCode(65 + idx) }), _jsx("span", { style: { flex: 1 }, children: opcion })] }, idx));
                }) }), retoRespondido && (_jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 14 }, children: [retoActual.explicacion && (_jsxs("div", { style: {
                            padding: "14px 16px",
                            background: opcionSeleccionada === retoActual.correcta ? "#F0FDF4" : "#FFFBEB",
                            border: `1px solid ${opcionSeleccionada === retoActual.correcta ? "#BBF7D0" : "#FDE68A"}`,
                            borderRadius: 10,
                        }, children: [_jsx("div", { style: {
                                    fontSize: 13,
                                    fontWeight: 700,
                                    color: opcionSeleccionada === retoActual.correcta ? "#166534" : "#92400E",
                                    marginBottom: 4,
                                }, children: opcionSeleccionada === retoActual.correcta
                                    ? "✓ Respuesta correcta"
                                    : "Explicación del concepto" }), _jsx("div", { style: { fontSize: 13, color: "#374151", lineHeight: 1.5 }, children: retoActual.explicacion })] })), modoReto === "duelo" && (_jsx(TablaPosicionesDuelo, { puntajes: puntajesDuelo, currentUserId: currentUserId, titulo: "Tabla de posiciones en vivo" })), modoReto === "duelo" && !puedeAvanzarDuelo ? (_jsx("div", { style: { fontSize: 12.5, color: "#64748B", fontWeight: 600 }, children: "Esperando a que el anfitri\u00F3n avance a la siguiente pregunta..." })) : (_jsx("button", { onClick: onSiguiente, style: {
                            alignSelf: "flex-start",
                            background: "#2563EB",
                            color: "#FFFFFF",
                            border: "none",
                            borderRadius: 8,
                            padding: "10px 20px",
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: "pointer",
                        }, children: indiceReto < retos.length - 1
                            ? "Siguiente pregunta →"
                            : modoReto === "duelo"
                                ? "Ver podio final →"
                                : "Ver resumen del equipo →" }))] }))] }));
}
