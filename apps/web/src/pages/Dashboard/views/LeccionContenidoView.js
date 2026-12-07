import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { iaClient, progresoClient } from "@adaptativemaster/shared";
export function LeccionContenidoView({ leccionId, onGoBack, onOpenTutor, onComplete }) {
    const [lesson, setLesson] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isGenerating, setIsGenerating] = useState(false);
    const [errorMsg, setErrorMsg] = useState(null);
    const [retryKey, setRetryKey] = useState(0);
    const [elapsedSec, setElapsedSec] = useState(0);
    const [cambiandoVideo, setCambiandoVideo] = useState(false);
    const [videoNotice, setVideoNotice] = useState(null);
    const [completing, setCompleting] = useState(false);
    const [completeError, setCompleteError] = useState(null);
    const handleCambiarVideo = async () => {
        if (!leccionId || cambiandoVideo)
            return;
        const token = localStorage.getItem("token");
        if (!token)
            return;
        setCambiandoVideo(true);
        setVideoNotice(null);
        try {
            const updated = await iaClient.cambiarVideoLeccion(leccionId, token);
            setLesson(updated);
        }
        catch (err) {
            setVideoNotice(err?.message || "No se encontró otro video alternativo en este momento.");
        }
        finally {
            setCambiandoVideo(false);
        }
    };
    useEffect(() => {
        if (!isGenerating) {
            setElapsedSec(0);
            return;
        }
        const start = Date.now();
        const timer = setInterval(() => {
            setElapsedSec(Math.floor((Date.now() - start) / 1000));
        }, 1000);
        return () => clearInterval(timer);
    }, [isGenerating]);
    useEffect(() => {
        let cancelled = false;
        const fetchLeccion = async () => {
            if (!leccionId) {
                setLoading(false);
                return;
            }
            const token = localStorage.getItem("token");
            if (!token) {
                setLoading(false);
                return;
            }
            try {
                setLoading(true);
                setErrorMsg(null);
                const data = await iaClient.getLeccion(leccionId, token);
                if (cancelled)
                    return;
                setLesson(data);
                // Si no tiene contenido teórico, llamar a generar (teoría + video en paralelo en backend)
                if (!data.contenido?.teoria) {
                    setIsGenerating(true);
                    try {
                        const updated = await iaClient.generarContenidoLeccion(leccionId, token);
                        if (!cancelled)
                            setLesson(updated);
                    }
                    catch (genError) {
                        console.error("Error generando contenido de lección:", genError);
                        if (!cancelled) {
                            setErrorMsg(genError?.message ||
                                "La IA tardó demasiado en generar el contenido de esta lección. Puedes intentarlo nuevamente.");
                        }
                    }
                    finally {
                        if (!cancelled)
                            setIsGenerating(false);
                    }
                }
            }
            catch (error) {
                console.error("Error al obtener la lección:", error);
                if (!cancelled) {
                    setErrorMsg(error?.message || "No se pudo cargar la información de la lección.");
                }
            }
            finally {
                if (!cancelled)
                    setLoading(false);
            }
        };
        fetchLeccion();
        return () => {
            cancelled = true;
        };
    }, [leccionId, retryKey]);
    if (loading || isGenerating) {
        return (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '90px 20px', color: '#0F172A', gap: 14, textAlign: 'center', maxWidth: 440, margin: '0 auto' }, children: [_jsx("div", { style: {
                        width: 44,
                        height: 44,
                        border: '3px solid #E2E8F0',
                        borderTopColor: '#2563EB',
                        borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite',
                    } }), _jsx("p", { style: { fontSize: 16, fontWeight: 700, color: '#0F172A', margin: 0 }, children: isGenerating ? "Generando contenido personalizado de la lección..." : "Cargando lección..." }), isGenerating && (_jsxs(_Fragment, { children: [_jsx("p", { style: { fontSize: 13.5, color: '#64748B', margin: 0, lineHeight: 1.5 }, children: elapsedSec < 8
                                ? "Redactando explicación teórica y ejemplos prácticos..."
                                : elapsedSec < 18
                                    ? "Buscando un video explicativo relevante en paralelo..."
                                    : "Finalizando los recursos de apoyo de tu lección..." }), _jsx("div", { style: { width: '100%', height: 6, background: '#E2E8F0', borderRadius: 4, overflow: 'hidden' }, children: _jsx("div", { style: {
                                    width: `${Math.min(92, 20 + elapsedSec * 3)}%`,
                                    height: '100%',
                                    background: '#2563EB',
                                    transition: 'width 0.8s ease',
                                } }) }), _jsxs("span", { style: { fontSize: 12, color: '#94A3B8' }, children: ["Tiempo transcurrido: ", elapsedSec, "s"] })] })), _jsx("button", { type: "button", onClick: onGoBack, style: {
                        marginTop: 4,
                        background: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        color: '#475569',
                        borderRadius: 8,
                        padding: '8px 16px',
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: 'pointer',
                    }, children: "\u2190 Volver al mapa" })] }));
    }
    if (errorMsg || !lesson || !lesson.contenido?.teoria) {
        return (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '80px 20px', color: '#64748B', textAlign: 'center', maxWidth: 460, margin: '0 auto', gap: 14 }, children: [_jsxs("div", { style: { background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', borderRadius: 12, padding: '16px 20px', width: '100%' }, children: [_jsx("div", { style: { fontSize: 15, fontWeight: 700, marginBottom: 4 }, children: "No se pudo preparar esta lecci\u00F3n" }), _jsx("div", { style: { fontSize: 13.5, color: '#7F1D1D' }, children: errorMsg || "El contenido teórico aún no está disponible." })] }), _jsxs("div", { style: { display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }, children: [_jsx("button", { type: "button", onClick: onGoBack, style: { padding: '9px 16px', background: '#FFFFFF', border: '1px solid #CBD5E1', color: '#334155', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }, children: "\u2190 Volver al mapa" }), _jsx("button", { type: "button", onClick: () => setRetryKey((k) => k + 1), style: { padding: '9px 18px', background: '#2563EB', border: 'none', color: '#FFFFFF', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }, children: "Reintentar generaci\u00F3n" })] })] }));
    }
    return (_jsxs("div", { className: "animate-fade-in", style: {
            maxWidth: '860px',
            width: '100%',
            margin: '0 auto',
            padding: '24px 20px 48px',
            fontFamily: "'Open Sans', system-ui, sans-serif"
        }, children: [_jsxs("button", { onClick: onGoBack, style: {
                    background: 'transparent',
                    border: 'none',
                    color: '#64748B',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    marginBottom: 24,
                    padding: 0,
                    fontSize: 14,
                    fontWeight: 500
                }, onMouseEnter: e => (e.currentTarget.style.color = '#0F172A'), onMouseLeave: e => (e.currentTarget.style.color = '#64748B'), children: [_jsx("span", { children: "\u2190" }), " Volver al mapa de la ruta"] }), _jsxs("div", { style: {
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 14,
                    padding: '28px 32px',
                    marginBottom: 24,
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                }, children: [_jsxs("div", { style: { display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12 }, children: [_jsx("span", { style: {
                                    fontSize: 11, fontWeight: 600, color: '#1D4ED8',
                                    background: '#EFF6FF', border: '1px solid #DBEAFE', padding: '3px 10px',
                                    borderRadius: 6, textTransform: 'uppercase', letterSpacing: '0.04em'
                                }, children: "Lecci\u00F3n te\u00F3rica" }), _jsxs("span", { style: { fontSize: 13, color: '#64748B', fontWeight: 500 }, children: ["M\u00F3dulo ", lesson.contenido?.modulo_numero ?? 1, " \u00B7 Nivel: ", lesson.dificultad] })] }), _jsx("h1", { style: {
                            fontSize: 26, fontWeight: 700, color: '#0F172A', margin: '0 0 12px',
                            letterSpacing: '-0.01em'
                        }, children: lesson.titulo }), _jsxs("div", { style: { display: 'flex', gap: 20, color: '#64748B', fontSize: 13 }, children: [_jsx("span", { children: "Duraci\u00F3n estimada: 15 min" }), _jsx("span", { children: "\u00B7" }), _jsx("span", { children: "Recompensa: +50 XP" })] })] }), _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: 24, marginBottom: 32 }, children: [(() => {
                        const rawVideoUrl = lesson.contenido?.video_url || "";
                        const searchQuery = lesson.contenido?.video_search_query || lesson.titulo || "";
                        const ytSearchHref = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`;
                        let embedUrl = "";
                        if (rawVideoUrl) {
                            const match = rawVideoUrl.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/);
                            if (match) {
                                embedUrl = `https://www.youtube.com/embed/${match[1]}`;
                            }
                        }
                        if (embedUrl) {
                            return (_jsxs("div", { style: {
                                    background: '#FFFFFF',
                                    borderRadius: 14,
                                    overflow: 'hidden',
                                    border: '1px solid #E2E8F0',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                                }, children: [_jsx("div", { style: { width: '100%', aspectRatio: '16/9', background: '#0F172A' }, children: _jsx("iframe", { width: "100%", height: "100%", src: embedUrl, title: lesson.contenido?.video_titulo || "Video de la lección", frameBorder: "0", allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture", allowFullScreen: true }) }), _jsxs("div", { style: {
                                            padding: '12px 18px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            gap: 12,
                                            flexWrap: 'wrap',
                                            background: '#F8FAFC',
                                            borderTop: '1px solid #E2E8F0'
                                        }, children: [_jsx("span", { style: { fontSize: 13, fontWeight: 600, color: '#0F172A', flex: 1, minWidth: 180 }, children: lesson.contenido?.video_titulo || "Video recomendado para esta lección" }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }, children: [_jsx("button", { type: "button", onClick: handleCambiarVideo, disabled: cambiandoVideo, style: {
                                                            background: '#FFFFFF',
                                                            border: '1px solid #CBD5E1',
                                                            color: cambiandoVideo ? '#94A3B8' : '#334155',
                                                            borderRadius: 7,
                                                            padding: '5px 11px',
                                                            fontSize: 12,
                                                            fontWeight: 600,
                                                            cursor: cambiandoVideo ? 'wait' : 'pointer',
                                                            whiteSpace: 'nowrap'
                                                        }, children: cambiandoVideo ? 'Buscando otro video...' : '↻ Buscar otro video' }), _jsx("a", { href: ytSearchHref, target: "_blank", rel: "noreferrer", style: {
                                                            fontSize: 12,
                                                            fontWeight: 600,
                                                            color: '#2563EB',
                                                            textDecoration: 'none',
                                                            whiteSpace: 'nowrap'
                                                        }, children: "Ver m\u00E1s en YouTube \u2197" })] })] }), videoNotice && (_jsx("div", { style: { padding: '8px 18px', background: '#FFFBEB', borderTop: '1px solid #FDE68A', color: '#92400E', fontSize: 12.5 }, children: videoNotice }))] }));
                        }
                        return (_jsxs("div", { style: {
                                background: '#FFFFFF',
                                borderRadius: 14,
                                padding: '18px 22px',
                                border: '1px solid #E2E8F0',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 16,
                                flexWrap: 'wrap',
                                boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                            }, children: [_jsxs("div", { children: [_jsx("div", { style: { fontSize: 14, fontWeight: 700, color: '#0F172A', marginBottom: 2 }, children: "Video de apoyo en YouTube" }), _jsxs("div", { style: { fontSize: 12.5, color: '#64748B' }, children: ["Explora tutoriales espec\u00EDficos para ", _jsx("strong", { children: searchQuery }), "."] })] }), _jsx("a", { href: ytSearchHref, target: "_blank", rel: "noreferrer", style: {
                                        background: '#EFF6FF',
                                        color: '#1D4ED8',
                                        border: '1px solid #BFDBFE',
                                        borderRadius: 8,
                                        padding: '8px 14px',
                                        fontSize: 13,
                                        fontWeight: 600,
                                        textDecoration: 'none'
                                    }, children: "Buscar explicaci\u00F3n en YouTube \u2197" })] }));
                    })(), _jsxs("div", { style: {
                            background: '#FFFFFF', borderRadius: 14, padding: '32px',
                            border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                        }, children: [_jsx("h3", { style: { margin: '0 0 20px', fontSize: 18, color: '#0F172A', fontWeight: 700 }, children: "Contenido de estudio" }), _jsx("div", { className: "markdown-content", style: { color: '#334155', fontSize: 15, lineHeight: 1.8 }, children: lesson.contenido?.teoria ? (_jsx(ReactMarkdown, { remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [rehypeKatex], components: {
                                        table: ({ children }) => (_jsx("div", { style: {
                                                overflowX: 'auto',
                                                margin: '24px 0',
                                                borderRadius: 10,
                                                border: '1px solid #E2E8F0',
                                                boxShadow: '0 1px 4px rgba(0,0,0,0.04)'
                                            }, children: _jsx("table", { style: {
                                                    width: '100%',
                                                    borderCollapse: 'collapse',
                                                    textAlign: 'left',
                                                    fontSize: 14,
                                                    lineHeight: 1.6
                                                }, children: children }) })),
                                        thead: ({ children }) => (_jsx("thead", { style: { background: '#F8FAFC', borderBottom: '2px solid #E2E8F0' }, children: children })),
                                        th: ({ children }) => (_jsx("th", { style: {
                                                padding: '12px 16px',
                                                fontWeight: 700,
                                                color: '#0F172A',
                                                borderRight: '1px solid #E2E8F0',
                                                fontSize: 13,
                                                letterSpacing: '0.02em',
                                                whiteSpace: 'nowrap'
                                            }, children: children })),
                                        td: ({ children }) => (_jsx("td", { style: {
                                                padding: '12px 16px',
                                                color: '#334155',
                                                borderBottom: '1px solid #F1F5F9',
                                                borderRight: '1px solid #F1F5F9',
                                                background: '#FFFFFF'
                                            }, children: children })),
                                        tr: ({ children }) => (_jsx("tr", { style: { transition: 'background-color 0.15s ease' }, onMouseEnter: e => (e.currentTarget.style.backgroundColor = '#F8FAFC'), onMouseLeave: e => (e.currentTarget.style.backgroundColor = '#FFFFFF'), children: children }))
                                    }, children: (() => {
                                        let text = lesson.contenido.teoria || "";
                                        // 1. Quitar líneas en blanco accidentales entre filas de una tabla
                                        text = text.replace(/(\|\s*)\n\s*\n+(\s*\|)/g, '$1\n$2');
                                        // 2. Asegurar salto de línea antes del inicio de una tabla
                                        text = text.replace(/([^\n|])\n(\|)/g, '$1\n\n$2');
                                        // 3. Asegurar salto de línea después del final de una tabla
                                        text = text.replace(/(\|\s*)\n([^\n|])/g, '$1\n\n$2');
                                        return text;
                                    })() })) : ("No hay teoría disponible para esta lección.") })] }), lesson.contenido?.recursos_extra && lesson.contenido.recursos_extra.length > 0 && (_jsxs("div", { style: {
                            background: '#FFFFFF', borderRadius: 14, padding: 28,
                            border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                        }, children: [_jsx("h3", { style: { margin: '0 0 16px', fontSize: 16, color: '#0F172A', fontWeight: 700 }, children: "Recursos de lectura recomendados" }), _jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: 10 }, children: lesson.contenido.recursos_extra
                                    .filter((rec) => typeof rec?.url === 'string' && /^https?:\/\//i.test(rec.url.trim()))
                                    .map((rec, idx) => (_jsxs("a", { href: rec.url.trim(), target: "_blank", rel: "noopener noreferrer", style: {
                                        display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px',
                                        background: '#F8FAFC', borderRadius: 8, textDecoration: 'none',
                                        border: '1px solid #E2E8F0', transition: 'all 0.15s ease'
                                    }, onMouseEnter: e => {
                                        e.currentTarget.style.background = '#EFF6FF';
                                        e.currentTarget.style.borderColor = '#DBEAFE';
                                    }, onMouseLeave: e => {
                                        e.currentTarget.style.background = '#F8FAFC';
                                        e.currentTarget.style.borderColor = '#E2E8F0';
                                    }, children: [_jsxs("div", { style: { flex: 1 }, children: [_jsx("h4", { style: { margin: '0 0 2px', color: '#1D4ED8', fontSize: 14, fontWeight: 600 }, children: rec.titulo }), _jsx("p", { style: { margin: 0, color: '#64748B', fontSize: 12 }, children: rec.descripcion })] }), _jsx("span", { style: { color: '#94A3B8', fontSize: 16 }, children: "\u2197" })] }, idx))) })] }))] }), completeError && (_jsx("div", { style: { background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', padding: '10px 14px', borderRadius: 10, fontSize: 13, marginBottom: 14 }, children: completeError })), _jsxs("div", { style: {
                    display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14,
                    paddingTop: 24, borderTop: '1px solid #E2E8F0'
                }, children: [_jsx("button", { style: {
                            background: '#FFFFFF',
                            color: '#0F172A',
                            border: '1px solid #CBD5E1',
                            borderRadius: 8,
                            padding: '12px 20px',
                            fontSize: 14,
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 8,
                            transition: 'all 0.15s ease'
                        }, onMouseEnter: e => {
                            e.currentTarget.style.background = '#F8FAFC';
                            e.currentTarget.style.borderColor = '#94A3B8';
                        }, onMouseLeave: e => {
                            e.currentTarget.style.background = '#FFFFFF';
                            e.currentTarget.style.borderColor = '#CBD5E1';
                        }, onClick: onOpenTutor, children: "Consultar dudas con Tutor IA" }), _jsx("button", { disabled: completing, style: {
                            background: completing ? '#94A3B8' : '#0F172A',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: 8,
                            padding: '12px 20px',
                            fontSize: 14,
                            fontWeight: 600,
                            cursor: completing ? 'wait' : 'pointer',
                            transition: 'all 0.15s ease'
                        }, onMouseEnter: e => { if (!completing)
                            e.currentTarget.style.background = '#1E293B'; }, onMouseLeave: e => { if (!completing)
                            e.currentTarget.style.background = '#0F172A'; }, onClick: async () => {
                            if (!leccionId || completing)
                                return;
                            const token = localStorage.getItem('token');
                            if (!token)
                                return;
                            setCompleting(true);
                            setCompleteError(null);
                            try {
                                await progresoClient.completarLeccion(leccionId, token);
                                onComplete();
                            }
                            catch (error) {
                                console.error("Error completando la lección:", error);
                                setCompleteError(error?.message || "No se pudo guardar tu progreso. Intenta de nuevo.");
                                setCompleting(false);
                            }
                        }, children: completing ? 'Guardando progreso...' : 'Marcar lección como completada' })] })] }));
}
