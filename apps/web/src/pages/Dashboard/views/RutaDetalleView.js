import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { iaClient } from "@adaptativemaster/shared";
export function RutaDetalleView({ setActive, rutaId, onSelectLeccion }) {
    const [ruta, setRuta] = useState(null);
    const [loading, setLoading] = useState(true);
    // Estados para eliminar la ruta
    const [mostrarModalEliminar, setMostrarModalEliminar] = useState(false);
    const [eliminando, setEliminando] = useState(false);
    const [errorEliminando, setErrorEliminando] = useState(null);
    // Estados para expandir la ruta (+ nuevo módulo con IA)
    const [mostrarModalExpandir, setMostrarModalExpandir] = useState(false);
    const [enfoqueExpandir, setEnfoqueExpandir] = useState("");
    const [expandiendo, setExpandiendo] = useState(false);
    const [errorExpandiendo, setErrorExpandiendo] = useState(null);
    const [mensajeExpansion, setMensajeExpansion] = useState(null);
    const cargarDetalle = async () => {
        const token = localStorage.getItem("token");
        if (token && rutaId) {
            try {
                const data = await iaClient.getRutaDetalle(rutaId, token);
                setRuta(data);
            }
            catch (error) {
                console.error("Error al obtener detalle de la ruta", error);
            }
            finally {
                setLoading(false);
            }
        }
        else {
            setLoading(false);
        }
    };
    useEffect(() => {
        cargarDetalle();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [rutaId]);
    const handleExpandirRuta = async () => {
        if (!rutaId || expandiendo)
            return;
        const token = localStorage.getItem("token");
        if (!token)
            return;
        setExpandiendo(true);
        setErrorExpandiendo(null);
        try {
            const res = await iaClient.expandirRuta(rutaId, enfoqueExpandir, token);
            await cargarDetalle();
            setMostrarModalExpandir(false);
            setEnfoqueExpandir("");
            setMensajeExpansion(`Se agregó "${res.modulo_titulo}" (+${res.lecciones_agregadas} actividades).`);
            setTimeout(() => setMensajeExpansion(null), 5000);
        }
        catch (err) {
            setErrorExpandiendo(err?.message || "No se pudo generar el nuevo módulo. Inténtalo de nuevo.");
        }
        finally {
            setExpandiendo(false);
        }
    };
    const handleEliminarRuta = async () => {
        if (!ruta || !rutaId)
            return;
        const token = localStorage.getItem("token");
        if (!token)
            return;
        setEliminando(true);
        setErrorEliminando(null);
        try {
            await iaClient.eliminarRuta(rutaId, token);
            if (setActive) {
                setActive('aprendizaje');
            }
        }
        catch (err) {
            console.error("Error al eliminar la ruta:", err);
            setErrorEliminando(err?.message || "No se pudo eliminar la ruta. Inténtalo de nuevo.");
            setEliminando(false);
        }
    };
    if (loading) {
        return (_jsxs("div", { style: { maxWidth: '800px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }, children: [_jsx("div", { className: "skeleton-box", style: { height: 22, width: 150 } }), _jsx("div", { className: "skeleton-box", style: { height: 150, width: '100%' } }), _jsx("div", { className: "skeleton-box", style: { height: 74, width: '100%' } }), _jsx("div", { className: "skeleton-box", style: { height: 74, width: '100%' } }), _jsx("div", { className: "skeleton-box", style: { height: 74, width: '100%' } })] }));
    }
    if (!ruta) {
        return (_jsxs("div", { style: { textAlign: "center", padding: "60px 0" }, children: [_jsx("p", { style: { color: "#DC2626", margin: "0 0 12px", fontSize: 15 }, children: "No se encontr\u00F3 la ruta solicitada." }), _jsx("button", { onClick: () => setActive?.('aprendizaje'), style: { background: '#0F172A', color: '#FFFFFF', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600 }, children: "Volver a mis rutas" })] }));
    }
    const renderStatusIcon = (estado) => {
        if (estado === 'completado') {
            return (_jsx("div", { style: { width: 28, height: 28, borderRadius: '50%', background: '#ECFDF5', border: '1px solid #A7F3D0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669' }, children: _jsx("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: _jsx("polyline", { points: "20 6 9 17 4 12" }) }) }));
        }
        if (estado === 'actual') {
            return (_jsx("div", { style: { width: 28, height: 28, borderRadius: '50%', background: '#EFF6FF', border: '1px solid #BFDBFE', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563EB' }, children: _jsx("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "currentColor", children: _jsx("polygon", { points: "5 3 19 12 5 21 5 3" }) }) }));
        }
        return (_jsx("div", { style: { width: 28, height: 28, borderRadius: '50%', background: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94A3B8' }, children: _jsxs("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("rect", { x: "3", y: "11", width: "18", height: "11", rx: "2", ry: "2" }), _jsx("path", { d: "M7 11V7a5 5 0 0 1 10 0v4" })] }) }));
    };
    return (_jsxs("div", { className: "animate-fade-in", style: { maxWidth: '800px', width: '100%', margin: '0 auto', fontFamily: "'Open Sans', system-ui, sans-serif" }, children: [_jsxs("button", { onClick: () => setActive?.('aprendizaje'), style: {
                    background: 'transparent', border: 'none', color: '#64748B', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: 6, marginBottom: 20, padding: 0,
                    fontSize: 14, fontWeight: 500
                }, onMouseEnter: e => (e.currentTarget.style.color = '#0F172A'), onMouseLeave: e => (e.currentTarget.style.color = '#64748B'), children: [_jsx("span", { children: "\u2190" }), " Volver a mis rutas"] }), _jsxs("div", { style: {
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 14,
                    padding: '28px 32px',
                    marginBottom: 20,
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }, children: [_jsx("span", { style: {
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    background: '#EFF6FF',
                                    color: '#1D4ED8',
                                    border: '1px solid #DBEAFE',
                                    borderRadius: 6,
                                    padding: '3px 10px',
                                    fontSize: 12,
                                    fontWeight: 600
                                }, children: "Ruta personalizada" }), _jsxs("button", { type: "button", onClick: () => setMostrarModalEliminar(true), style: {
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    background: '#FFF1F2',
                                    color: '#E11D48',
                                    border: '1px solid #FECDD3',
                                    borderRadius: 6,
                                    padding: '5px 12px',
                                    fontSize: 12,
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    transition: 'all 0.15s ease'
                                }, onMouseEnter: e => {
                                    e.currentTarget.style.background = '#FEE2E2';
                                    e.currentTarget.style.borderColor = '#FCA5A5';
                                    e.currentTarget.style.color = '#BE123C';
                                }, onMouseLeave: e => {
                                    e.currentTarget.style.background = '#FFF1F2';
                                    e.currentTarget.style.borderColor = '#FECDD3';
                                    e.currentTarget.style.color = '#E11D48';
                                }, children: [_jsxs("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("polyline", { points: "3 6 5 6 21 6" }), _jsx("path", { d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" }), _jsx("line", { x1: "10", y1: "11", x2: "10", y2: "17" }), _jsx("line", { x1: "14", y1: "11", x2: "14", y2: "17" })] }), "Eliminar ruta"] })] }), _jsx("h1", { style: { fontSize: 24, fontWeight: 700, color: "#0F172A", margin: "0 0 8px", letterSpacing: "-0.01em" }, children: ruta.titulo }), _jsx("p", { style: { color: "#64748B", margin: 0, fontSize: 14 }, children: ruta.objetivo })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginBottom: 24 }, children: [_jsxs("div", { style: { background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }, children: [_jsx("span", { style: { display: 'block', fontSize: 12, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600, marginBottom: 6 }, children: "Nivel asignado" }), _jsx("span", { style: { fontSize: 16, color: '#0F172A', fontWeight: 700 }, children: ruta.nivel })] }), _jsxs("div", { style: { background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }, children: [_jsx("span", { style: { display: 'block', fontSize: 12, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600, marginBottom: 6 }, children: "Total de lecciones" }), _jsxs("span", { style: { fontSize: 16, color: '#0F172A', fontWeight: 700 }, children: [ruta.temario?.length || 0, " actividades en el plan"] })] })] }), _jsxs("div", { style: { background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 14, padding: 28, marginBottom: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }, children: [_jsx("h3", { style: { margin: '0 0 16px', fontSize: 16, color: '#0F172A', fontWeight: 700 }, children: "M\u00F3dulos y lecciones" }), _jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: 10 }, children: ruta.temario?.map((tema, idx) => (_jsxs("div", { onClick: () => {
                                if (tema.estado !== 'bloqueado' && onSelectLeccion) {
                                    onSelectLeccion(tema.id);
                                    if (setActive)
                                        setActive('leccion_duolingo');
                                }
                            }, style: {
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '14px 16px',
                                borderRadius: 10,
                                background: tema.estado === 'actual' ? '#EFF6FF' : '#F8FAFC',
                                border: `1px solid ${tema.estado === 'actual' ? '#BFDBFE' : '#F1F5F9'}`,
                                cursor: tema.estado !== 'bloqueado' ? 'pointer' : 'default',
                                opacity: tema.estado === 'bloqueado' ? 0.6 : 1,
                                transition: 'all 0.15s ease'
                            }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: 14 }, children: [renderStatusIcon(tema.estado), _jsxs("div", { children: [_jsxs("span", { style: {
                                                        fontSize: 14,
                                                        fontWeight: tema.estado === 'actual' ? 700 : 500,
                                                        color: tema.estado === 'actual' ? '#1D4ED8' : '#0F172A',
                                                        display: 'block'
                                                    }, children: [idx + 1, ". ", tema.nombre] }), tema.modulo_titulo && (_jsxs("span", { style: { fontSize: 11, color: '#64748B', display: 'block', marginTop: 2 }, children: [tema.modulo_titulo, " ", tema.tipo === 'minijuego'
                                                            ? '· Minijuego'
                                                            : tema.tipo === 'quiz'
                                                                ? '· Quiz del módulo'
                                                                : tema.tipo === 'boss'
                                                                    ? '· Examen Final'
                                                                    : ''] }))] })] }), tema.estado === 'actual' && (_jsx("span", { style: { fontSize: 11, fontWeight: 700, color: '#1D4ED8', background: '#DBEAFE', padding: '3px 8px', borderRadius: 12 }, children: "En curso" }))] }, tema.id))) })] }), mensajeExpansion && (_jsx("div", { style: {
                    background: '#ECFDF5',
                    border: '1px solid #A7F3D0',
                    color: '#065F46',
                    padding: '12px 16px',
                    borderRadius: 10,
                    marginBottom: 16,
                    fontSize: 13.5,
                    fontWeight: 600
                }, children: mensajeExpansion })), _jsxs("div", { style: { display: 'flex', gap: 12, flexWrap: 'wrap' }, children: [_jsx("button", { style: {
                            background: '#0F172A',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: 8,
                            padding: '13px 20px',
                            fontSize: 15,
                            fontWeight: 600,
                            cursor: 'pointer',
                            flex: 1,
                            minWidth: 220,
                            transition: 'all 0.15s ease',
                            boxShadow: '0 1px 2px rgba(15, 23, 42, 0.08)'
                        }, onClick: () => {
                            const actual = ruta.temario?.find(t => t.estado === 'actual');
                            if (actual && onSelectLeccion) {
                                onSelectLeccion(actual.id);
                                if (setActive)
                                    setActive('leccion_duolingo');
                            }
                            else {
                                if (setActive)
                                    setActive('leccion_duolingo');
                            }
                        }, onMouseEnter: e => (e.currentTarget.style.background = '#1E293B'), onMouseLeave: e => (e.currentTarget.style.background = '#0F172A'), children: ruta.progreso_porcentaje === 100 ? 'Repasar mapa de la ruta' : 'Continuar con la lección actual' }), _jsxs("button", { style: {
                            background: '#EFF6FF',
                            color: '#1D4ED8',
                            border: '1px solid #BFDBFE',
                            borderRadius: 8,
                            padding: '13px 20px',
                            fontSize: 14,
                            fontWeight: 600,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6
                        }, onClick: () => { setErrorExpandiendo(null); setMostrarModalExpandir(true); }, onMouseEnter: e => { e.currentTarget.style.background = '#DBEAFE'; }, onMouseLeave: e => { e.currentTarget.style.background = '#EFF6FF'; }, children: [_jsx("span", { children: "+" }), " Profundizar / Agregar m\u00F3dulo"] })] }), mostrarModalExpandir && (_jsx("div", { onClick: () => !expandiendo && setMostrarModalExpandir(false), style: {
                    position: 'fixed',
                    inset: 0,
                    backgroundColor: 'rgba(15, 23, 42, 0.6)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9999,
                    padding: 16
                }, children: _jsxs("div", { onClick: (e) => e.stopPropagation(), style: {
                        background: '#FFFFFF',
                        borderRadius: 16,
                        maxWidth: 480,
                        width: '100%',
                        padding: '28px 24px',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                        border: '1px solid #E2E8F0'
                    }, children: [_jsx("h3", { style: { margin: '0 0 8px', fontSize: 18, fontWeight: 700, color: '#0F172A' }, children: "Agregar nuevo m\u00F3dulo con IA" }), _jsxs("p", { style: { margin: '0 0 18px', fontSize: 13.5, color: '#64748B', lineHeight: 1.5 }, children: ["La IA analizar\u00E1 tu temario actual de ", _jsx("strong", { children: ruta.titulo }), " y a\u00F1adir\u00E1 un nuevo m\u00F3dulo de 4\u20135 actividades sin repetir temas."] }), _jsx("label", { style: { display: 'block', fontSize: 12.5, fontWeight: 600, color: '#334155', marginBottom: 6 }, children: "Subtema o enfoque espec\u00EDfico (opcional)" }), _jsx("input", { type: "text", placeholder: "Ej. Seguridad y autenticaci\u00F3n, Despliegue en producci\u00F3n...", value: enfoqueExpandir, onChange: (e) => setEnfoqueExpandir(e.target.value), disabled: expandiendo, style: {
                                width: '100%',
                                padding: '10px 14px',
                                borderRadius: 8,
                                border: '1px solid #CBD5E1',
                                fontSize: 14,
                                color: '#0F172A',
                                outline: 'none',
                                boxSizing: 'border-box',
                                marginBottom: 8
                            } }), _jsx("p", { style: { margin: '0 0 16px', fontSize: 12, color: '#94A3B8' }, children: "Si lo dejas vac\u00EDo, la IA dise\u00F1ar\u00E1 autom\u00E1ticamente el siguiente nivel l\u00F3gico." }), errorExpandiendo && (_jsx("div", { style: { background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', padding: 10, borderRadius: 8, fontSize: 13, marginBottom: 14 }, children: errorExpandiendo })), _jsxs("div", { style: { display: 'flex', justifyContent: 'flex-end', gap: 10 }, children: [_jsx("button", { onClick: () => setMostrarModalExpandir(false), disabled: expandiendo, style: {
                                        background: '#FFFFFF',
                                        border: '1px solid #CBD5E1',
                                        color: '#475569',
                                        borderRadius: 8,
                                        padding: '9px 16px',
                                        fontSize: 13.5,
                                        fontWeight: 600,
                                        cursor: expandiendo ? 'not-allowed' : 'pointer'
                                    }, children: "Cancelar" }), _jsx("button", { onClick: handleExpandirRuta, disabled: expandiendo, style: {
                                        background: expandiendo ? '#94A3B8' : '#2563EB',
                                        border: 'none',
                                        color: '#FFFFFF',
                                        borderRadius: 8,
                                        padding: '9px 18px',
                                        fontSize: 13.5,
                                        fontWeight: 600,
                                        cursor: expandiendo ? 'wait' : 'pointer'
                                    }, children: expandiendo ? 'Generando módulo...' : 'Generar módulo' })] })] }) })), mostrarModalEliminar && (_jsx("div", { style: {
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(15, 23, 42, 0.65)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9999,
                    padding: 16
                }, children: _jsxs("div", { style: {
                        background: '#FFFFFF',
                        borderRadius: 16,
                        maxWidth: 440,
                        width: '100%',
                        padding: '28px 24px',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                        border: '1px solid #E2E8F0',
                        textAlign: 'center',
                        animation: 'scaleIn 0.15s ease-out'
                    }, children: [_jsx("div", { style: {
                                width: 52,
                                height: 52,
                                borderRadius: '50%',
                                background: '#FEE2E2',
                                color: '#DC2626',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                margin: '0 auto 16px'
                            }, children: _jsxs("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("polyline", { points: "3 6 5 6 21 6" }), _jsx("path", { d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" }), _jsx("line", { x1: "10", y1: "11", x2: "10", y2: "17" }), _jsx("line", { x1: "14", y1: "11", x2: "14", y2: "17" })] }) }), _jsx("h3", { style: { fontSize: 18, fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }, children: "\u00BFEliminar esta ruta de aprendizaje?" }), _jsxs("p", { style: { fontSize: 14, color: '#64748B', lineHeight: 1.5, margin: '0 0 20px' }, children: ["Est\u00E1s a punto de eliminar ", _jsxs("strong", { style: { color: '#0F172A' }, children: ["\"", ruta.titulo, "\""] }), ". Se borrar\u00E1n todas sus lecciones y el progreso que llevas en ella. Esta acci\u00F3n no se puede deshacer."] }), errorEliminando && (_jsx("div", { style: {
                                background: '#FEF2F2',
                                border: '1px solid #FCA5A5',
                                borderRadius: 8,
                                color: '#B91C1C',
                                padding: '10px 14px',
                                fontSize: 13,
                                marginBottom: 16,
                                textAlign: 'left'
                            }, children: errorEliminando })), _jsxs("div", { style: { display: 'flex', gap: 12, justifyContent: 'flex-end' }, children: [_jsx("button", { disabled: eliminando, onClick: () => {
                                        setMostrarModalEliminar(false);
                                        setErrorEliminando(null);
                                    }, style: {
                                        flex: 1,
                                        padding: '10px 16px',
                                        borderRadius: 8,
                                        border: '1px solid #CBD5E1',
                                        background: '#FFFFFF',
                                        color: '#334155',
                                        fontWeight: 600,
                                        fontSize: 14,
                                        cursor: eliminando ? 'not-allowed' : 'pointer',
                                        transition: 'all 0.15s ease'
                                    }, onMouseEnter: e => !eliminando && (e.currentTarget.style.background = '#F8FAFC'), onMouseLeave: e => !eliminando && (e.currentTarget.style.background = '#FFFFFF'), children: "Cancelar" }), _jsx("button", { disabled: eliminando, onClick: handleEliminarRuta, style: {
                                        flex: 1,
                                        padding: '10px 16px',
                                        borderRadius: 8,
                                        border: 'none',
                                        background: '#DC2626',
                                        color: '#FFFFFF',
                                        fontWeight: 600,
                                        fontSize: 14,
                                        cursor: eliminando ? 'not-allowed' : 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: 8,
                                        opacity: eliminando ? 0.7 : 1,
                                        transition: 'all 0.15s ease'
                                    }, onMouseEnter: e => !eliminando && (e.currentTarget.style.background = '#B91C1C'), onMouseLeave: e => !eliminando && (e.currentTarget.style.background = '#DC2626'), children: eliminando ? (_jsxs(_Fragment, { children: [_jsxs("svg", { style: { animation: 'spin 1s linear infinite' }, width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", children: [_jsx("circle", { cx: "12", cy: "12", r: "10", stroke: "currentColor", strokeWidth: "4", strokeDasharray: "30", strokeLinecap: "round", opacity: "0.3" }), _jsx("circle", { cx: "12", cy: "12", r: "10", stroke: "currentColor", strokeWidth: "4", strokeDasharray: "30 60", strokeLinecap: "round" })] }), "Eliminando..."] })) : ('Sí, eliminar') })] })] }) }))] }));
}
