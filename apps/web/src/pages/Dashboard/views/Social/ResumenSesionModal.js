import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
export function ResumenSesionModal({ resumen, onClose }) {
    const [copiado, setCopiado] = useState(false);
    const handleCopiar = async () => {
        try {
            await navigator.clipboard.writeText(`# Resumen: ${resumen.tema}\n\n${resumen.resumen}`);
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2000);
        }
        catch {
            // Clipboard no disponible
        }
    };
    const handleDescargarMd = () => {
        const slug = resumen.tema
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "") || "resumen-sesion";
        const contenido = `# Resumen de sesión: ${resumen.tema}\n\n${resumen.resumen}\n`;
        const blob = new Blob([contenido], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${slug}.md`;
        a.click();
        URL.revokeObjectURL(url);
    };
    return (_jsx("div", { className: "modal-backdrop-in", onClick: onClose, style: {
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
            fontFamily: "'Open Sans', system-ui, sans-serif",
        }, children: _jsxs("div", { className: "modal-card-in", onClick: (e) => e.stopPropagation(), style: {
                background: "#FFFFFF",
                borderRadius: 16,
                border: "1px solid #E2E8F0",
                width: "100%",
                maxWidth: 640,
                maxHeight: "85vh",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                boxShadow: "0 24px 48px rgba(15, 23, 42, 0.22)",
            }, children: [_jsxs("div", { style: {
                        padding: "20px 24px 16px",
                        borderBottom: "1px solid #E2E8F0",
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "space-between",
                        gap: 12,
                    }, children: [_jsxs("div", { children: [_jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }, children: [_jsx("span", { style: {
                                                fontSize: 11,
                                                fontWeight: 700,
                                                textTransform: "uppercase",
                                                letterSpacing: "0.05em",
                                                color: "#1D4ED8",
                                                background: "#EFF6FF",
                                                border: "1px solid #DBEAFE",
                                                padding: "2px 8px",
                                                borderRadius: 10,
                                            }, children: "Resumen generado con IA" }), resumen.xp_otorgado > 0 && (_jsxs("span", { style: {
                                                fontSize: 11,
                                                fontWeight: 700,
                                                color: "#047857",
                                                background: "#ECFDF5",
                                                border: "1px solid #A7F3D0",
                                                padding: "2px 8px",
                                                borderRadius: 10,
                                            }, children: ["+", resumen.xp_otorgado, " XP ganados"] }))] }), _jsx("h2", { style: { margin: 0, fontSize: 19, fontWeight: 700, color: "#0F172A" }, children: resumen.tema })] }), _jsx("button", { onClick: onClose, style: {
                                background: "transparent",
                                border: "none",
                                color: "#64748B",
                                fontSize: 22,
                                lineHeight: 1,
                                cursor: "pointer",
                                padding: "2px 6px",
                            }, title: "Cerrar", children: "\u00D7" })] }), _jsx("div", { className: "markdown-content", style: {
                        padding: "20px 24px",
                        overflowY: "auto",
                        flex: 1,
                        fontSize: 14,
                        lineHeight: 1.65,
                        color: "#1E293B",
                    }, children: _jsx(ReactMarkdown, { remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [rehypeKatex], children: resumen.resumen }) }), _jsxs("div", { style: {
                        padding: "14px 24px",
                        borderTop: "1px solid #E2E8F0",
                        background: "#F8FAFC",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 10,
                    }, children: [_jsxs("div", { style: { display: "flex", gap: 8 }, children: [_jsx("button", { onClick: handleCopiar, style: {
                                        background: copiado ? "#ECFDF5" : "#FFFFFF",
                                        border: `1px solid ${copiado ? "#10B981" : "#CBD5E1"}`,
                                        color: copiado ? "#059669" : "#334155",
                                        borderRadius: 8,
                                        padding: "8px 14px",
                                        fontSize: 13,
                                        fontWeight: 600,
                                        cursor: "pointer",
                                    }, children: copiado ? "Copiado" : "Copiar resumen" }), _jsx("button", { onClick: handleDescargarMd, style: {
                                        background: "#EFF6FF",
                                        border: "1px solid #BFDBFE",
                                        color: "#1D4ED8",
                                        borderRadius: 8,
                                        padding: "8px 14px",
                                        fontSize: 13,
                                        fontWeight: 600,
                                        cursor: "pointer",
                                    }, children: "Descargar .md" })] }), _jsx("button", { onClick: onClose, style: {
                                background: "#0F172A",
                                border: "none",
                                color: "#FFFFFF",
                                borderRadius: 8,
                                padding: "8px 18px",
                                fontSize: 13,
                                fontWeight: 600,
                                cursor: "pointer",
                            }, children: "Cerrar" })] })] }) }));
}
