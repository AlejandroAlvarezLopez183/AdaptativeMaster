import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect } from "react";
const DURACION_ESTUDIO = 25 * 60;
const DURACION_DESCANSO = 5 * 60;
export function PomodoroGrupal({ state, setState, onSync }) {
    useEffect(() => {
        if (!state.corriendo)
            return;
        const timer = setInterval(() => {
            setState((prev) => {
                if (!prev.corriendo)
                    return prev;
                if (prev.segundosRestantes <= 1) {
                    return { ...prev, segundosRestantes: 0, corriendo: false };
                }
                return { ...prev, segundosRestantes: prev.segundosRestantes - 1 };
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [state.corriendo, setState]);
    const mins = String(Math.floor(state.segundosRestantes / 60)).padStart(2, "0");
    const secs = String(state.segundosRestantes % 60).padStart(2, "0");
    const toggleRun = () => {
        const nextCorriendo = !state.corriendo;
        const nextSegundos = state.segundosRestantes === 0
            ? state.modo === "estudio"
                ? DURACION_ESTUDIO
                : DURACION_DESCANSO
            : state.segundosRestantes;
        setState((prev) => ({
            ...prev,
            corriendo: nextCorriendo,
            segundosRestantes: nextSegundos,
        }));
        onSync({
            modo: state.modo,
            segundos_restantes: nextSegundos,
            corriendo: nextCorriendo,
        });
    };
    const cambiarModo = (nuevoModo) => {
        const segs = nuevoModo === "estudio" ? DURACION_ESTUDIO : DURACION_DESCANSO;
        setState({ modo: nuevoModo, segundosRestantes: segs, corriendo: false });
        onSync({ modo: nuevoModo, segundos_restantes: segs, corriendo: false });
    };
    const reiniciar = () => {
        const segs = state.modo === "estudio" ? DURACION_ESTUDIO : DURACION_DESCANSO;
        setState((prev) => ({ ...prev, segundosRestantes: segs, corriendo: false }));
        onSync({ modo: state.modo, segundos_restantes: segs, corriendo: false });
    };
    return (_jsxs("div", { style: {
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            background: state.modo === "estudio" ? "#F8FAFC" : "#ECFDF5",
            border: `1px solid ${state.modo === "estudio" ? "#CBD5E1" : "#A7F3D0"}`,
            borderRadius: 10,
            padding: "5px 10px",
        }, title: "Temporizador Pomodoro sincronizado con todos los miembros de la sala", children: [_jsxs("div", { style: { display: "flex", gap: 4 }, children: [_jsx("button", { onClick: () => cambiarModo("estudio"), style: {
                            background: state.modo === "estudio" ? "#0F172A" : "transparent",
                            color: state.modo === "estudio" ? "#FFFFFF" : "#64748B",
                            border: "none",
                            borderRadius: 6,
                            padding: "3px 7px",
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                        }, children: "25m" }), _jsx("button", { onClick: () => cambiarModo("descanso"), style: {
                            background: state.modo === "descanso" ? "#059669" : "transparent",
                            color: state.modo === "descanso" ? "#FFFFFF" : "#64748B",
                            border: "none",
                            borderRadius: 6,
                            padding: "3px 7px",
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                        }, children: "5m" })] }), _jsxs("span", { style: {
                    fontFamily: "monospace",
                    fontSize: 14,
                    fontWeight: 800,
                    color: state.corriendo ? "#2563EB" : "#0F172A",
                    minWidth: 46,
                    textAlign: "center",
                }, children: [mins, ":", secs] }), _jsx("button", { onClick: toggleRun, style: {
                    background: state.corriendo ? "#FEF3C7" : "#EFF6FF",
                    color: state.corriendo ? "#B45309" : "#1D4ED8",
                    border: `1px solid ${state.corriendo ? "#FDE68A" : "#BFDBFE"}`,
                    borderRadius: 6,
                    padding: "3px 8px",
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: "pointer",
                }, children: state.corriendo ? "Pausar" : "Iniciar" }), _jsx("button", { onClick: reiniciar, title: "Reiniciar temporizador", style: {
                    background: "transparent",
                    border: "none",
                    color: "#64748B",
                    fontSize: 13,
                    cursor: "pointer",
                    padding: "2px 4px",
                }, children: "\u21BB" })] }));
}
