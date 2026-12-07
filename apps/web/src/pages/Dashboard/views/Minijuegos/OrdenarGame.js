import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
export function OrdenarGame({ datos, onComplete }) {
    const fragmentos = Array.isArray(datos?.fragmentos) ? datos.fragmentos : [];
    const orden_correcto = Array.isArray(datos?.orden_correcto) && datos.orden_correcto.length === fragmentos.length
        ? datos.orden_correcto
        : fragmentos.map((_, i) => i);
    // Estado: lista de ítems en el orden actual (Fisher-Yates evitando iniciar ya resuelto)
    const [items, setItems] = useState(() => {
        const arr = [...Array(fragmentos.length).keys()];
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        if (arr.length > 1 && arr.every((val, pos) => orden_correcto[pos] === val)) {
            [arr[0], arr[1]] = [arr[1], arr[0]];
        }
        return arr;
    });
    const [dragIndex, setDragIndex] = useState(null);
    const [verificado, setVerificado] = useState(false);
    const [esCorrecto, setEsCorrecto] = useState(false);
    if (fragmentos.length === 0)
        return null;
    const moveItem = (from, to) => {
        if (verificado || to < 0 || to >= items.length)
            return;
        const next = [...items];
        const [removed] = next.splice(from, 1);
        next.splice(to, 0, removed);
        setItems(next);
    };
    const handleDragStart = (i) => setDragIndex(i);
    const handleDragOver = (e, i) => {
        e.preventDefault();
        if (dragIndex === null || dragIndex === i)
            return;
        const newItems = [...items];
        const [removed] = newItems.splice(dragIndex, 1);
        newItems.splice(i, 0, removed);
        setItems(newItems);
        setDragIndex(i);
    };
    const handleDragEnd = () => setDragIndex(null);
    const handleVerificar = () => {
        const esOk = items.every((itemIdx, pos) => orden_correcto[pos] === itemIdx);
        setEsCorrecto(esOk);
        setVerificado(true);
        setTimeout(() => {
            onComplete(esOk ? 300 : 0);
        }, 1800);
    };
    return (_jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 20, width: "100%", maxWidth: 680, margin: "0 auto" }, children: [_jsx("div", { style: { textAlign: "center" }, children: _jsx("p", { style: { color: "#64748B", fontSize: 14, margin: 0 }, children: "Arrastra los fragmentos o usa las flechas \u2191 / \u2193 para ordenarlos en la secuencia correcta" }) }), _jsx("div", { style: { display: "flex", flexDirection: "column", gap: 10 }, children: items.map((itemIdx, pos) => {
                    const isCorrect = verificado && orden_correcto[pos] === itemIdx;
                    const isWrong = verificado && orden_correcto[pos] !== itemIdx;
                    return (_jsxs("div", { draggable: !verificado, onDragStart: () => handleDragStart(pos), onDragOver: (e) => handleDragOver(e, pos), onDragEnd: handleDragEnd, style: {
                            background: isCorrect ? "#ECFDF5" : isWrong ? "#FEF2F2" : dragIndex === pos ? "#EFF6FF" : "#F8FAFC",
                            border: `1.5px solid ${isCorrect ? "#059669" : isWrong ? "#DC2626" : dragIndex === pos ? "#2563EB" : "#CBD5E1"}`,
                            borderRadius: 10, padding: "14px 18px",
                            display: "flex", alignItems: "center", gap: 14,
                            cursor: verificado ? "default" : "grab",
                            transition: "all 0.15s ease",
                            userSelect: "none",
                        }, children: [_jsx("span", { style: {
                                    color: isCorrect ? "#059669" : isWrong ? "#DC2626" : "#64748B",
                                    fontWeight: 700,
                                    minWidth: 24,
                                    fontSize: 13
                                }, children: pos + 1 }), _jsx("code", { style: {
                                    fontFamily: "'Fira Code', 'Courier New', monospace",
                                    fontSize: 13.5,
                                    color: isCorrect ? "#065F46" : isWrong ? "#991B1B" : "#0F172A",
                                    flex: 1, lineHeight: 1.5
                                }, children: fragmentos[itemIdx] }), !verificado && (_jsxs("div", { style: { display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }, children: [_jsx("button", { type: "button", "aria-label": "Subir elemento", disabled: pos === 0, onClick: () => moveItem(pos, pos - 1), style: {
                                            background: "#FFFFFF",
                                            border: "1px solid #CBD5E1",
                                            color: pos === 0 ? "#CBD5E1" : "#334155",
                                            borderRadius: 6,
                                            width: 28,
                                            height: 28,
                                            fontSize: 13,
                                            fontWeight: 700,
                                            cursor: pos === 0 ? "not-allowed" : "pointer",
                                            display: "inline-flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                        }, children: "\u2191" }), _jsx("button", { type: "button", "aria-label": "Bajar elemento", disabled: pos === items.length - 1, onClick: () => moveItem(pos, pos + 1), style: {
                                            background: "#FFFFFF",
                                            border: "1px solid #CBD5E1",
                                            color: pos === items.length - 1 ? "#CBD5E1" : "#334155",
                                            borderRadius: 6,
                                            width: 28,
                                            height: 28,
                                            fontSize: 13,
                                            fontWeight: 700,
                                            cursor: pos === items.length - 1 ? "not-allowed" : "pointer",
                                            display: "inline-flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                        }, children: "\u2193" }), _jsx("span", { style: { color: "#94A3B8", fontSize: 18, marginLeft: 4 }, children: "\u283F" })] })), isCorrect && _jsx("span", { style: { color: "#059669", fontWeight: 700 }, children: "\u2713" }), isWrong && _jsx("span", { style: { color: "#DC2626", fontWeight: 700 }, children: "\u2715" })] }, itemIdx));
                }) }), verificado ? (_jsx("div", { style: { textAlign: "center", color: esCorrecto ? "#059669" : "#DC2626", fontWeight: 700, fontSize: 16 }, children: esCorrecto ? "¡Orden perfecto!" : "Orden incorrecto. Inténtalo de nuevo." })) : (_jsx("button", { onClick: handleVerificar, style: {
                    background: "#0F172A", color: "#FFFFFF", border: "none", borderRadius: 10,
                    padding: "12px 36px", fontSize: 14, fontWeight: 600, cursor: "pointer",
                    alignSelf: "center", transition: "all 0.15s ease"
                }, onMouseEnter: e => e.currentTarget.style.background = "#1E293B", onMouseLeave: e => e.currentTarget.style.background = "#0F172A", children: "Verificar orden \u2192" }))] }));
}
