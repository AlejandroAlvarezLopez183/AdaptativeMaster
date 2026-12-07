import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
export function OrdenarGame({ datos, onComplete }) {
    const { fragmentos, orden_correcto } = datos;
    // Estado: lista de ítems en el orden actual (guardamos índices originales)
    const [items, setItems] = useState(() => [...Array(fragmentos.length).keys()].sort(() => Math.random() - 0.5));
    const [dragIndex, setDragIndex] = useState(null);
    const [verificado, setVerificado] = useState(false);
    const [esCorrecto, setEsCorrecto] = useState(false);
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
    return (_jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 20, width: "100%", maxWidth: 680, margin: "0 auto" }, children: [_jsx("div", { style: { textAlign: "center" }, children: _jsx("p", { style: { color: "#64748B", fontSize: 14, margin: 0 }, children: "Arrastra los fragmentos para ordenarlos en la secuencia correcta" }) }), _jsx("div", { style: { display: "flex", flexDirection: "column", gap: 10 }, children: items.map((itemIdx, pos) => {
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
                                }, children: fragmentos[itemIdx] }), !verificado && _jsx("span", { style: { color: "#94A3B8", fontSize: 18 }, children: "\u283F" }), isCorrect && _jsx("span", { style: { color: "#059669", fontWeight: 700 }, children: "\u2713" }), isWrong && _jsx("span", { style: { color: "#DC2626", fontWeight: 700 }, children: "\u2715" })] }, itemIdx));
                }) }), verificado ? (_jsx("div", { style: { textAlign: "center", color: esCorrecto ? "#059669" : "#DC2626", fontWeight: 700, fontSize: 16 }, children: esCorrecto ? "¡Orden perfecto!" : "Orden incorrecto. Inténtalo de nuevo." })) : (_jsx("button", { onClick: handleVerificar, style: {
                    background: "#0F172A", color: "#FFFFFF", border: "none", borderRadius: 10,
                    padding: "12px 36px", fontSize: 14, fontWeight: 600, cursor: "pointer",
                    alignSelf: "center", transition: "all 0.15s ease"
                }, onMouseEnter: e => e.currentTarget.style.background = "#1E293B", onMouseLeave: e => e.currentTarget.style.background = "#0F172A", children: "Verificar orden \u2192" }))] }));
}
