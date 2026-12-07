import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
const MAX_OBJETIVOS = 8;
export function ObjetivosSesionBar({ objetivos, onSync }) {
    const [nuevoTexto, setNuevoTexto] = useState("");
    const [colapsado, setColapsado] = useState(false);
    const completados = objetivos.filter((o) => o.completado).length;
    const handleAgregar = (e) => {
        e.preventDefault();
        const limpio = nuevoTexto.trim();
        if (!limpio || objetivos.length >= MAX_OBJETIVOS)
            return;
        const nuevo = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            texto: limpio.slice(0, 120),
            completado: false,
        };
        onSync([...objetivos, nuevo]);
        setNuevoTexto("");
    };
    const handleToggle = (id) => {
        const next = objetivos.map((o) => o.id === id ? { ...o, completado: !o.completado } : o);
        onSync(next);
    };
    const handleEliminar = (id) => {
        const next = objetivos.filter((o) => o.id !== id);
        onSync(next);
    };
    return (_jsxs("div", { style: {
            background: "#FFFFFF",
            border: "1px solid #E2E8F0",
            borderRadius: 12,
            padding: "10px 16px",
            boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
        }, children: [_jsxs("div", { style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    flexWrap: "wrap",
                }, children: [_jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8 }, children: [_jsx("span", { style: {
                                    fontSize: 12.5,
                                    fontWeight: 700,
                                    color: "#0F172A",
                                    letterSpacing: "0.01em",
                                }, children: "Objetivos de la sesi\u00F3n" }), _jsxs("span", { style: {
                                    fontSize: 11,
                                    fontWeight: 700,
                                    color: completados === objetivos.length && objetivos.length > 0 ? "#059669" : "#2563EB",
                                    background: completados === objetivos.length && objetivos.length > 0 ? "#ECFDF5" : "#EFF6FF",
                                    border: `1px solid ${completados === objetivos.length && objetivos.length > 0 ? "#A7F3D0" : "#BFDBFE"}`,
                                    borderRadius: 10,
                                    padding: "1px 8px",
                                }, children: [completados, "/", objetivos.length, " completados"] })] }), _jsx("button", { type: "button", onClick: () => setColapsado((prev) => !prev), style: {
                            background: "transparent",
                            border: "none",
                            color: "#64748B",
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                            padding: "2px 6px",
                        }, children: colapsado ? "Mostrar" : "Ocultar" })] }), !colapsado && (_jsxs("div", { style: { marginTop: 10, display: "flex", flexDirection: "column", gap: 10 }, children: [objetivos.length > 0 ? (_jsx("div", { style: { display: "flex", flexWrap: "wrap", gap: 8 }, children: objetivos.map((obj) => (_jsxs("div", { style: {
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 7,
                                padding: "5px 10px",
                                borderRadius: 8,
                                border: `1px solid ${obj.completado ? "#A7F3D0" : "#CBD5E1"}`,
                                background: obj.completado ? "#ECFDF5" : "#F8FAFC",
                                color: obj.completado ? "#065F46" : "#1E293B",
                                fontSize: 12.5,
                                fontWeight: 500,
                            }, children: [_jsx("button", { type: "button", onClick: () => handleToggle(obj.id), "aria-label": obj.completado ? "Desmarcar objetivo" : "Completar objetivo", style: {
                                        width: 16,
                                        height: 16,
                                        borderRadius: 4,
                                        border: `1.5px solid ${obj.completado ? "#10B981" : "#94A3B8"}`,
                                        background: obj.completado ? "#10B981" : "#FFFFFF",
                                        color: "#FFFFFF",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontSize: 11,
                                        fontWeight: 700,
                                        cursor: "pointer",
                                        padding: 0,
                                        flexShrink: 0,
                                    }, children: obj.completado ? "✓" : "" }), _jsx("span", { onClick: () => handleToggle(obj.id), style: {
                                        cursor: "pointer",
                                        textDecoration: obj.completado ? "line-through" : "none",
                                        opacity: obj.completado ? 0.8 : 1,
                                    }, children: obj.texto }), _jsx("button", { type: "button", onClick: () => handleEliminar(obj.id), title: "Eliminar objetivo", "aria-label": "Eliminar objetivo", style: {
                                        background: "transparent",
                                        border: "none",
                                        color: "#94A3B8",
                                        cursor: "pointer",
                                        fontSize: 14,
                                        lineHeight: 1,
                                        padding: "0 2px",
                                    }, children: "\u00D7" })] }, obj.id))) })) : (_jsx("p", { style: { margin: 0, fontSize: 12, color: "#64748B" }, children: "Define metas breves para esta sesi\u00F3n (por ejemplo: repasar un subtema o completar el reto IA). Se sincronizan en vivo con todo el equipo." })), objetivos.length < MAX_OBJETIVOS && (_jsxs("form", { onSubmit: handleAgregar, style: { display: "flex", alignItems: "center", gap: 8, maxWidth: 460 }, children: [_jsx("input", { type: "text", value: nuevoTexto, onChange: (e) => setNuevoTexto(e.target.value), placeholder: "A\u00F1adir objetivo compartido...", maxLength: 120, style: {
                                    flex: 1,
                                    padding: "6px 10px",
                                    fontSize: 12.5,
                                    border: "1px solid #CBD5E1",
                                    borderRadius: 7,
                                    outline: "none",
                                    color: "#0F172A",
                                    background: "#FFFFFF",
                                } }), _jsx("button", { type: "submit", disabled: !nuevoTexto.trim(), style: {
                                    background: nuevoTexto.trim() ? "#2563EB" : "#CBD5E1",
                                    color: "#FFFFFF",
                                    border: "none",
                                    borderRadius: 7,
                                    padding: "6px 12px",
                                    fontSize: 12.5,
                                    fontWeight: 600,
                                    cursor: nuevoTexto.trim() ? "pointer" : "not-allowed",
                                }, children: "Agregar" })] }))] }))] }));
}
