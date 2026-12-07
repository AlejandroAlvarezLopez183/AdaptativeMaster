import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
export function PizarraColaborativaPanel({ temaSala, contenido, ultimoEditor, onChange, }) {
    const [copiado, setCopiado] = useState(false);
    const handleCopiar = async () => {
        try {
            await navigator.clipboard.writeText(contenido);
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2000);
        }
        catch {
            // Clipboard no disponible en origen no seguro
        }
    };
    const handleDescargarMd = () => {
        const slug = temaSala
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "") || "apuntes-sesion";
        const header = `# Apuntes de estudio: ${temaSala}\n\n`;
        const blob = new Blob([header + contenido], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${slug}.md`;
        a.click();
        URL.revokeObjectURL(url);
    };
    return (_jsxs("div", { style: { display: "flex", flexDirection: "column", height: "100%", gap: 10 }, children: [_jsxs("div", { style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 8,
                }, children: [_jsxs("div", { children: [_jsx("span", { style: { fontSize: 13.5, fontWeight: 700, color: "#0F172A" }, children: "Notas compartidas del equipo" }), ultimoEditor && (_jsxs("span", { style: { fontSize: 11.5, color: "#2563EB", fontWeight: 600, marginLeft: 10 }, children: ["Editado por ", ultimoEditor] }))] }), _jsxs("div", { style: { display: "flex", gap: 6 }, children: [_jsx("button", { onClick: handleCopiar, style: {
                                    background: copiado ? "#ECFDF5" : "#F8FAFC",
                                    border: `1px solid ${copiado ? "#10B981" : "#CBD5E1"}`,
                                    color: copiado ? "#059669" : "#334155",
                                    borderRadius: 7,
                                    padding: "5px 10px",
                                    fontSize: 12,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                }, children: copiado ? "✓ Copiado" : "Copiar" }), _jsx("button", { onClick: handleDescargarMd, style: {
                                    background: "#EFF6FF",
                                    border: "1px solid #BFDBFE",
                                    color: "#1D4ED8",
                                    borderRadius: 7,
                                    padding: "5px 10px",
                                    fontSize: 12,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                }, children: "Descargar .md \u2193" })] })] }), _jsx("textarea", { value: contenido, onChange: (e) => onChange(e.target.value), placeholder: "Escribe aqu\u00ED f\u00F3rmulas, res\u00FAmenes o conclusiones clave con tu equipo...", style: {
                    flex: 1,
                    minHeight: 260,
                    padding: 14,
                    borderRadius: 10,
                    border: "1px solid #CBD5E1",
                    fontFamily: "'Fira Code', monospace",
                    fontSize: 13,
                    lineHeight: 1.65,
                    color: "#1E293B",
                    background: "#F8FAFC",
                    resize: "none",
                    outline: "none",
                } }), _jsx("div", { style: { fontSize: 11.5, color: "#64748B" }, children: "Sincronizado en tiempo real con todos los participantes conectados. Puedes exportar los apuntes en formato Markdown antes de cerrar la sala." })] }));
}
