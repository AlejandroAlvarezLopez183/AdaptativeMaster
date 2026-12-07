import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { iaClient, progresoClient } from '@adaptativemaster/shared';
import { EmparejadorGame } from "./Minijuegos/EmparejadorGame";
import { VerdaderoFalsoGame } from "./Minijuegos/VerdaderoFalsoGame";
import { RellenarGame } from "./Minijuegos/RellenarGame";
import { OrdenarGame } from "./Minijuegos/OrdenarGame";
function hasValidDatos(tipo, data) {
    if (!data || typeof data !== "object")
        return false;
    if (tipo === "EMPAREJAR")
        return Array.isArray(data.pares) && data.pares.length >= 2;
    if (tipo === "VERDADERO_FALSO")
        return Array.isArray(data.preguntas) && data.preguntas.length >= 2;
    if (tipo === "RELLENAR")
        return Array.isArray(data.ejercicios) && data.ejercicios.length >= 2;
    if (tipo === "ORDENAR") {
        return (Array.isArray(data.fragmentos) &&
            data.fragmentos.length >= 3 &&
            Array.isArray(data.orden_correcto) &&
            data.orden_correcto.length === data.fragmentos.length);
    }
    return false;
}
const TIPO_META = {
    EMPAREJAR: { nombre: "Batalla de Conceptos", descripcion: "Empareja cada término con su definición correcta." },
    VERDADERO_FALSO: { nombre: "¿Verdadero o Falso?", descripcion: "Evalúa con agilidad si las siguientes afirmaciones son ciertas." },
    RELLENAR: { nombre: "Completa la frase", descripcion: "Elige el término adecuado que completa el enunciado." },
    ORDENAR: { nombre: "Secuencia lógica", descripcion: "Ordena los fragmentos en la secuencia correcta." },
};
const DEMO_DATA = {
    EMPAREJAR: {
        pares: [
            { termino: "useState", definicion: "Maneja el estado interno de un componente React." },
            { termino: "useEffect", definicion: "Ejecuta efectos secundarios al montar o actualizar." },
            { termino: "Props", definicion: "Datos que pasa el componente padre al hijo." },
        ]
    },
    VERDADERO_FALSO: {
        preguntas: [
            { afirmacion: "React es una librería de JavaScript.", es_verdad: true, explicacion: "Correcto. React es una librería, no un framework completo." },
            { afirmacion: "useEffect se ejecuta antes del renderizado.", es_verdad: false, explicacion: "En realidad se ejecuta después del renderizado del DOM." },
            { afirmacion: "Los componentes funcionales no pueden tener estado.", es_verdad: false, explicacion: "Con Hooks como useState, sí pueden tener estado." },
        ]
    },
    RELLENAR: {
        ejercicios: [
            { frase: "La función ___ se usa para declarar estado en React", respuesta: "useState", opciones: ["useState", "useEffect", "useRef", "useContext"] },
            { frase: "___ permite ejecutar efectos secundarios", respuesta: "useEffect", opciones: ["useState", "useEffect", "useMemo", "useCallback"] },
            { frase: "Para acceder a un elemento del DOM se usa ___", respuesta: "useRef", opciones: ["useState", "useEffect", "useRef", "useId"] },
        ]
    },
    ORDENAR: {
        fragmentos: [
            "import React, { useState } from 'react';",
            "function Counter() {",
            "  const [count, setCount] = useState(0);",
            "  return <button onClick={() => setCount(count + 1)}>{count}</button>;",
            "}",
        ],
        orden_correcto: [0, 1, 2, 3, 4]
    },
};
export function MinijuegoView({ leccionId, onBack, onComplete, tipoMinijuego, datosMinijuego, titulo }) {
    const initialTipo = tipoMinijuego || "EMPAREJAR";
    const initialValid = hasValidDatos(initialTipo, datosMinijuego);
    const [tipo, setTipo] = useState(initialTipo);
    const [datos, setDatos] = useState(initialValid ? datosMinijuego : null);
    const [tituloActivo, setTituloActivo] = useState(titulo || TIPO_META[initialTipo].nombre);
    const [loadingDatos, setLoadingDatos] = useState(!initialValid && Boolean(leccionId));
    const [errorDatos, setErrorDatos] = useState("");
    const [gameStarted, setGameStarted] = useState(false);
    const [finalScore, setFinalScore] = useState(null);
    const [victory, setVictory] = useState(false);
    const [savingProgress, setSavingProgress] = useState(false);
    const [savedXp, setSavedXp] = useState(null);
    const [saveError, setSaveError] = useState(null);
    const cargarMinijuegoIA = async () => {
        if (!leccionId) {
            setDatos(DEMO_DATA[initialTipo]);
            setLoadingDatos(false);
            return;
        }
        const token = localStorage.getItem("token");
        if (!token) {
            setErrorDatos("No hay sesión activa.");
            setLoadingDatos(false);
            return;
        }
        setLoadingDatos(true);
        setErrorDatos("");
        try {
            const res = await iaClient.generarMinijuegoLeccion(leccionId, token);
            const tipoRes = res.tipo_minijuego || initialTipo;
            const tipoFinal = TIPO_META[tipoRes] ? tipoRes : initialTipo;
            if (!hasValidDatos(tipoFinal, res.datos_minijuego)) {
                setErrorDatos("Los ejercicios generados no tienen un formato válido. Intenta generar nuevamente.");
                return;
            }
            setTipo(tipoFinal);
            setDatos(res.datos_minijuego);
            if (res.titulo)
                setTituloActivo(res.titulo);
        }
        catch (err) {
            setErrorDatos(err.message || "No se pudo generar la práctica interactiva. Intenta de nuevo.");
        }
        finally {
            setLoadingDatos(false);
        }
    };
    useEffect(() => {
        if (!initialValid && leccionId) {
            cargarMinijuegoIA();
        }
        else if (!initialValid && !leccionId) {
            setDatos(DEMO_DATA[initialTipo]);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [leccionId]);
    const meta = TIPO_META[tipo] || TIPO_META.EMPAREJAR;
    const guardarProgresoVictoria = async (score) => {
        if (!leccionId)
            return;
        const token = localStorage.getItem("token");
        if (!token)
            return;
        const xpReal = Math.max(25, Math.min(300, score));
        const puntajeReal = Math.max(60, Math.min(100, Math.round((score / 300) * 100)));
        setSavingProgress(true);
        setSaveError(null);
        try {
            const resp = await progresoClient.completarLeccion(leccionId, token, {
                puntaje: puntajeReal,
                xp: xpReal,
            });
            setSavedXp(typeof resp?.xp_ganado === "number" ? resp.xp_ganado : xpReal);
        }
        catch (e) {
            console.error(e);
            setSaveError(e?.message || "No se pudo guardar el progreso en el servidor.");
        }
        finally {
            setSavingProgress(false);
        }
    };
    const handleComplete = (score) => {
        const won = score > 0;
        setFinalScore(score);
        setVictory(won);
        setSavedXp(null);
        setSaveError(null);
        if (won) {
            guardarProgresoVictoria(score);
        }
    };
    if (loadingDatos) {
        return (_jsxs("div", { className: "animate-fade-in", style: {
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                height: "100%", padding: "80px 20px", textAlign: "center", fontFamily: "'Open Sans', system-ui, sans-serif"
            }, children: [_jsx("div", { style: {
                        width: 40, height: 40, border: "3px solid #E2E8F0", borderTopColor: "#2563EB",
                        borderRadius: "50%", animation: "spin 0.8s linear infinite", marginBottom: 16
                    } }), _jsx("style", { children: `@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }` }), _jsx("p", { style: { margin: "0 0 6px", fontSize: 16, fontWeight: 700, color: "#0F172A" }, children: "Preparando tu pr\u00E1ctica interactiva con IA..." }), _jsxs("p", { style: { margin: 0, fontSize: 13.5, color: "#64748B" }, children: ["Generando ejercicios espec\u00EDficos para ", _jsx("strong", { children: tituloActivo }), "."] })] }));
    }
    if (errorDatos || !datos) {
        return (_jsxs("div", { className: "animate-fade-in", style: {
                maxWidth: 480, margin: "60px auto", background: "#FFFFFF", border: "1px solid #E2E8F0",
                borderRadius: 16, padding: "36px 28px", textAlign: "center", fontFamily: "'Open Sans', system-ui, sans-serif"
            }, children: [_jsx("p", { style: { color: "#DC2626", fontSize: 15, fontWeight: 600, margin: "0 0 16px" }, children: errorDatos || "No se pudieron cargar los ejercicios del minijuego." }), _jsxs("div", { style: { display: "flex", gap: 10, justifyContent: "center" }, children: [_jsx("button", { onClick: onBack, style: {
                                background: "#FFFFFF", color: "#475569", border: "1px solid #CBD5E1",
                                padding: "9px 18px", borderRadius: 8, fontSize: 13.5, fontWeight: 600, cursor: "pointer"
                            }, children: "Volver a la ruta" }), _jsx("button", { onClick: cargarMinijuegoIA, style: {
                                background: "#2563EB", color: "#FFFFFF", border: "none",
                                padding: "9px 18px", borderRadius: 8, fontSize: 13.5, fontWeight: 600, cursor: "pointer"
                            }, children: "Reintentar" })] })] }));
    }
    // Pantalla de victoria/derrota
    if (finalScore !== null) {
        return (_jsx("div", { className: "animate-fade-in", style: {
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                height: "100%", gap: 24, fontFamily: "'Open Sans', system-ui, sans-serif", padding: "60px 20px"
            }, children: _jsxs("div", { style: {
                    background: "#FFFFFF",
                    border: "1px solid #E2E8F0",
                    borderRadius: 16,
                    padding: "48px 36px",
                    maxWidth: 480,
                    width: "100%",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                    textAlign: "center"
                }, children: [_jsx("div", { style: {
                            width: 56,
                            height: 56,
                            borderRadius: "50%",
                            background: victory ? "#ECFDF5" : "#FEF2F2",
                            color: victory ? "#059669" : "#DC2626",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            margin: "0 auto 16px"
                        }, children: victory ? (_jsx("svg", { width: "28", height: "28", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: _jsx("polyline", { points: "20 6 9 17 4 12" }) })) : (_jsxs("svg", { width: "28", height: "28", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("line", { x1: "18", y1: "6", x2: "6", y2: "18" }), _jsx("line", { x1: "6", y1: "6", x2: "18", y2: "18" })] })) }), _jsx("h1", { style: {
                            fontSize: 24, margin: "0 0 8px", fontWeight: 700,
                            color: "#0F172A"
                        }, children: victory ? "¡Práctica superada!" : "¡Sigue practicando!" }), _jsxs("p", { style: { color: "#64748B", fontSize: 15, margin: "0 0 10px" }, children: ["Puntuaci\u00F3n obtenida: ", _jsxs("strong", { style: { color: "#0F172A" }, children: [finalScore, " pts"] })] }), victory && (_jsx("p", { style: { color: saveError ? "#DC2626" : "#059669", fontSize: 13.5, fontWeight: 600, margin: "0 0 24px" }, children: savingProgress
                            ? "Guardando tu progreso..."
                            : saveError
                                ? saveError
                                : savedXp !== null
                                    ? `+${savedXp} XP registrados en tu progreso`
                                    : "Progreso registrado" })), !victory && _jsx("div", { style: { marginBottom: 20 } }), _jsxs("div", { style: { display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }, children: [!victory && (_jsxs(_Fragment, { children: [_jsx("button", { onClick: () => { setFinalScore(null); setVictory(false); }, style: {
                                            background: "#2563EB", color: "#FFFFFF",
                                            border: "none", borderRadius: 8,
                                            padding: "10px 20px", fontSize: 14, fontWeight: 600, cursor: "pointer"
                                        }, children: "Reintentar" }), _jsx("button", { onClick: onBack, style: {
                                            background: "#FFFFFF", color: "#475569",
                                            border: "1px solid #CBD5E1", borderRadius: 8,
                                            padding: "10px 20px", fontSize: 14, fontWeight: 600, cursor: "pointer"
                                        }, children: "Volver" })] })), victory && saveError && (_jsx("button", { onClick: () => guardarProgresoVictoria(finalScore), disabled: savingProgress, style: {
                                    background: "#2563EB", color: "#FFFFFF", border: "none", borderRadius: 8,
                                    padding: "10px 20px", fontSize: 14, fontWeight: 600,
                                    cursor: savingProgress ? "wait" : "pointer",
                                }, children: "Reintentar guardado" })), victory && (_jsx("button", { onClick: onComplete, disabled: savingProgress, style: {
                                    background: savingProgress ? "#94A3B8" : "#0F172A", color: "#FFFFFF", border: "none", borderRadius: 8,
                                    padding: "10px 24px", fontSize: 14, fontWeight: 600,
                                    cursor: savingProgress ? "wait" : "pointer",
                                    transition: "all 0.15s ease"
                                }, children: savingProgress ? "Guardando..." : "Continuar la ruta →" }))] })] }) }));
    }
    // Pantalla de presentación del minijuego
    if (!gameStarted) {
        return (_jsxs("div", { className: "animate-fade-in", style: {
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                height: "100%", gap: 20, fontFamily: "'Open Sans', system-ui, sans-serif", padding: "60px 20px"
            }, children: [_jsxs("div", { style: {
                        background: "#FFFFFF", border: "1px solid #E2E8F0",
                        borderRadius: 16, padding: "40px 32px", textAlign: "center", maxWidth: 480,
                        boxShadow: "0 1px 3px rgba(0,0,0,0.04)"
                    }, children: [_jsx("span", { style: {
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 6,
                                background: "#EFF6FF",
                                color: "#1D4ED8",
                                border: "1px solid #DBEAFE",
                                borderRadius: 6,
                                padding: "3px 10px",
                                fontSize: 12,
                                fontWeight: 600,
                                textTransform: "uppercase",
                                marginBottom: 16
                            }, children: "Pr\u00E1ctica interactiva" }), _jsx("h1", { style: { fontSize: 24, color: "#0F172A", margin: "0 0 10px", fontWeight: 700 }, children: tituloActivo || meta.nombre }), _jsx("p", { style: { color: "#64748B", fontSize: 14, margin: "0 0 28px", lineHeight: 1.5 }, children: meta.descripcion }), _jsx("button", { onClick: () => setGameStarted(true), style: {
                                background: "#0F172A", color: "#FFFFFF", border: "none", borderRadius: 8,
                                padding: "12px 36px", fontSize: 14, fontWeight: 600, cursor: "pointer",
                                transition: "all 0.15s ease"
                            }, onMouseEnter: e => (e.currentTarget.style.background = "#1E293B"), onMouseLeave: e => (e.currentTarget.style.background = "#0F172A"), children: "Comenzar actividad" })] }), _jsx("button", { onClick: onBack, style: { background: "none", border: "none", color: "#64748B", cursor: "pointer", fontSize: 13, fontWeight: 500 }, children: "\u2190 Volver a la ruta" })] }));
    }
    // Pantalla de juego activo
    return (_jsxs("div", { className: "animate-fade-in", style: {
            maxWidth: "800px", width: "100%", margin: "0 auto",
            display: "flex", flexDirection: "column", gap: 24, fontFamily: "'Open Sans', system-ui, sans-serif",
            padding: "20px 0"
        }, children: [_jsxs("div", { style: { display: "flex", alignItems: "center", gap: 14 }, children: [_jsx("button", { onClick: onBack, style: {
                            background: "#F1F5F9", border: "none", color: "#475569", cursor: "pointer",
                            width: 32, height: 32, borderRadius: 8, display: "flex", alignItems: "center",
                            justifyContent: "center", fontSize: 14, fontWeight: 700
                        }, children: "\u2190" }), _jsxs("div", { children: [_jsx("div", { style: { fontSize: 11, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.04em", fontWeight: 600 }, children: "Pr\u00E1ctica interactiva" }), _jsx("div", { style: { fontSize: 18, color: "#0F172A", fontWeight: 700 }, children: tituloActivo || meta.nombre })] })] }), _jsxs("div", { style: {
                    background: "#FFFFFF", border: "1px solid #E2E8F0",
                    borderRadius: 14, padding: "32px", boxShadow: "0 1px 3px rgba(0,0,0,0.03)"
                }, children: [tipo === "EMPAREJAR" && (_jsx(EmparejadorGame, { datos: datos, onComplete: handleComplete })), tipo === "VERDADERO_FALSO" && (_jsx(VerdaderoFalsoGame, { datos: datos, onComplete: handleComplete })), tipo === "RELLENAR" && (_jsx(RellenarGame, { datos: datos, onComplete: handleComplete })), tipo === "ORDENAR" && (_jsx(OrdenarGame, { datos: datos, onComplete: handleComplete }))] })] }));
}
