import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { iaClient } from "@adaptativemaster/shared";
export function AprendizajeView({ setActive, onSelectRuta }) {
    const [tab, setTab] = useState("en_curso");
    const [rutas, setRutas] = useState(null);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState(null);
    // Estados para eliminación de ruta
    const [rutaAEliminar, setRutaAEliminar] = useState(null);
    const [eliminando, setEliminando] = useState(false);
    const [errorEliminando, setErrorEliminando] = useState(null);
    const [toastMsg, setToastMsg] = useState(null);
    useEffect(() => {
        const fetchRutas = async () => {
            const token = localStorage.getItem('token');
            if (!token) {
                setLoading(false);
                return;
            }
            try {
                setFetchError(null);
                const data = await iaClient.getRutas(token);
                setRutas(data);
            }
            catch (error) {
                console.error("Error fetching rutas", error);
                setFetchError(error?.message || "No se pudieron cargar tus rutas de aprendizaje.");
            }
            finally {
                setLoading(false);
            }
        };
        fetchRutas();
    }, []);
    const handleEliminarRuta = async () => {
        if (!rutaAEliminar)
            return;
        const token = localStorage.getItem('token');
        if (!token)
            return;
        setEliminando(true);
        setErrorEliminando(null);
        try {
            await iaClient.eliminarRuta(rutaAEliminar.id, token);
            setRutas(prev => {
                if (!prev)
                    return prev;
                return {
                    ...prev,
                    en_curso: prev.en_curso.filter(r => r.id !== rutaAEliminar.id),
                    completado: prev.completado.filter(r => r.id !== rutaAEliminar.id),
                    guardado: prev.guardado.filter(r => r.id !== rutaAEliminar.id),
                };
            });
            setToastMsg(`Ruta "${rutaAEliminar.titulo}" eliminada correctamente.`);
            setTimeout(() => setToastMsg(null), 4000);
            setRutaAEliminar(null);
        }
        catch (err) {
            console.error("Error al eliminar la ruta:", err);
            setErrorEliminando(err?.message || "No se pudo eliminar la ruta. Inténtalo de nuevo.");
        }
        finally {
            setEliminando(false);
        }
    };
    const tabs = [
        { id: "en_curso", label: "En curso" },
        { id: "completado", label: "Completadas" },
    ];
    const rutasA_Mostrar = rutas?.[tab] || [];
    return (_jsxs("div", { className: "animate-fade-in", style: { maxWidth: '960px', width: '100%', margin: '0 auto', fontFamily: "'Open Sans', system-ui, sans-serif" }, children: [_jsxs("div", { style: { marginBottom: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }, children: [_jsxs("div", { children: [_jsx("h1", { style: { fontSize: 26, fontWeight: 700, color: "#0F172A", margin: "0 0 6px", letterSpacing: "-0.01em" }, children: "Mi aprendizaje" }), _jsx("p", { style: { margin: 0, color: "#64748B", fontSize: 14 }, children: "Organiza y retoma tus rutas de estudio activas, finalizadas o archivadas." })] }), _jsxs("button", { onClick: () => { if (setActive)
                            setActive('nueva_ruta_wizard'); }, style: {
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 8,
                            background: '#0F172A',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: 8,
                            padding: '9px 16px',
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                        }, onMouseEnter: e => (e.currentTarget.style.background = '#1E293B'), onMouseLeave: e => (e.currentTarget.style.background = '#0F172A'), children: [_jsxs("svg", { width: "15", height: "15", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("line", { x1: "12", y1: "5", x2: "12", y2: "19" }), _jsx("line", { x1: "5", y1: "12", x2: "19", y2: "12" })] }), "Nueva ruta personalizada"] })] }), _jsx("div", { style: {
                    display: 'inline-flex',
                    background: '#F1F5F9',
                    padding: 4,
                    borderRadius: 8,
                    gap: 4,
                    marginBottom: 24,
                    border: '1px solid #E2E8F0'
                }, children: tabs.map(t => (_jsx("button", { onClick: () => setTab(t.id), style: {
                        background: tab === t.id ? '#FFFFFF' : 'transparent',
                        color: tab === t.id ? '#0F172A' : '#64748B',
                        border: 'none',
                        padding: '7px 18px',
                        borderRadius: 6,
                        fontSize: 13,
                        fontWeight: tab === t.id ? 600 : 500,
                        cursor: 'pointer',
                        boxShadow: tab === t.id ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                        transition: 'all 0.15s ease',
                    }, children: t.label }, t.id))) }), fetchError && (_jsx("div", { style: { background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', padding: '12px 16px', borderRadius: 10, marginBottom: 16, fontSize: 13.5 }, children: fetchError })), loading ? (_jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }, children: [_jsx("div", { className: "skeleton-box", style: { height: 210 } }), _jsx("div", { className: "skeleton-box", style: { height: 210 } }), _jsx("div", { className: "skeleton-box", style: { height: 210 } })] })) : (_jsxs("div", { className: "tab-fade-in", style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }, children: [rutasA_Mostrar.map((curso, idx) => (_jsxs("div", { className: "view-enter", style: {
                            background: '#FFFFFF',
                            border: '1px solid #E2E8F0',
                            borderRadius: 12,
                            padding: 24,
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                            transition: 'all 0.2s ease',
                            animationDelay: `${Math.min(idx * 30, 150)}ms`,
                        }, onMouseEnter: e => {
                            e.currentTarget.style.borderColor = '#CBD5E1';
                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)';
                        }, onMouseLeave: e => {
                            e.currentTarget.style.borderColor = '#E2E8F0';
                            e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.03)';
                        }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 16 }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }, children: [_jsx("div", { style: {
                                                    width: 40,
                                                    height: 40,
                                                    borderRadius: 8,
                                                    background: '#EFF6FF',
                                                    border: '1px solid #DBEAFE',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    fontSize: 18,
                                                    color: '#2563EB',
                                                    flexShrink: 0
                                                }, children: curso.icono || (_jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20" }), _jsx("path", { d: "M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" })] })) }), _jsx("h3", { style: { margin: 0, fontSize: 16, fontWeight: 700, color: '#0F172A', lineHeight: 1.3 }, children: curso.titulo })] }), _jsx("button", { type: "button", title: "Eliminar ruta", onClick: (e) => {
                                            e.stopPropagation();
                                            setRutaAEliminar(curso);
                                        }, style: {
                                            background: 'transparent',
                                            border: 'none',
                                            color: '#94A3B8',
                                            cursor: 'pointer',
                                            padding: '6px',
                                            borderRadius: 6,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            transition: 'all 0.15s ease',
                                            flexShrink: 0
                                        }, onMouseEnter: e => {
                                            e.currentTarget.style.color = '#DC2626';
                                            e.currentTarget.style.background = '#FEE2E2';
                                        }, onMouseLeave: e => {
                                            e.currentTarget.style.color = '#94A3B8';
                                            e.currentTarget.style.background = 'transparent';
                                        }, children: _jsxs("svg", { width: "17", height: "17", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("polyline", { points: "3 6 5 6 21 6" }), _jsx("path", { d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" }), _jsx("line", { x1: "10", y1: "11", x2: "10", y2: "17" }), _jsx("line", { x1: "14", y1: "11", x2: "14", y2: "17" })] }) })] }), _jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8, marginTop: 'auto' }, children: [_jsxs("span", { style: { fontSize: 13, color: '#64748B' }, children: [curso.lecciones_completadas, "/", curso.lecciones_totales, " lecciones"] }), _jsxs("span", { style: { fontSize: 14, fontWeight: 700, color: '#0F172A' }, children: [curso.progreso_porcentaje, "%"] })] }), _jsx("div", { style: { width: '100%', height: 6, background: '#F1F5F9', borderRadius: 3, overflow: 'hidden', marginBottom: 20 }, children: _jsx("div", { style: { width: `${curso.progreso_porcentaje}%`, height: '100%', background: '#2563EB', borderRadius: 3 } }) }), _jsx("button", { style: {
                                    background: '#F8FAFC',
                                    color: '#0F172A',
                                    border: '1px solid #E2E8F0',
                                    borderRadius: 8,
                                    padding: '10px',
                                    fontSize: 13,
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    transition: 'all 0.15s ease',
                                    width: '100%',
                                    textAlign: 'center'
                                }, onClick: () => {
                                    if (onSelectRuta)
                                        onSelectRuta(curso.id);
                                    if (setActive)
                                        setActive('ruta_detalle');
                                }, onMouseEnter: e => {
                                    e.currentTarget.style.background = '#0F172A';
                                    e.currentTarget.style.color = '#FFFFFF';
                                    e.currentTarget.style.borderColor = '#0F172A';
                                }, onMouseLeave: e => {
                                    e.currentTarget.style.background = '#F8FAFC';
                                    e.currentTarget.style.color = '#0F172A';
                                    e.currentTarget.style.borderColor = '#E2E8F0';
                                }, children: "Continuar ruta" })] }, curso.id))), _jsxs("div", { style: {
                            background: '#FFFFFF',
                            border: '2px dashed #CBD5E1',
                            borderRadius: 12,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: 28,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            minHeight: 200,
                        }, onClick: () => { if (setActive)
                            setActive('nueva_ruta_wizard'); }, onMouseEnter: e => {
                            e.currentTarget.style.borderColor = '#2563EB';
                            e.currentTarget.style.background = '#F8FAFC';
                        }, onMouseLeave: e => {
                            e.currentTarget.style.borderColor = '#CBD5E1';
                            e.currentTarget.style.background = '#FFFFFF';
                        }, children: [_jsx("div", { style: {
                                    width: 44,
                                    height: 44,
                                    borderRadius: '50%',
                                    background: '#EFF6FF',
                                    color: '#2563EB',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    marginBottom: 12
                                }, children: _jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("line", { x1: "12", y1: "5", x2: "12", y2: "19" }), _jsx("line", { x1: "5", y1: "12", x2: "19", y2: "12" })] }) }), _jsx("h3", { style: { margin: 0, fontSize: 15, fontWeight: 600, color: '#0F172A' }, children: "Crear nueva ruta" }), _jsx("p", { style: { margin: '4px 0 0', fontSize: 12, color: '#64748B', textAlign: 'center' }, children: "Personalizada con Tutor IA" })] })] }, tab)), !loading && rutasA_Mostrar.length === 0 && (_jsxs("div", { style: {
                    padding: '48px 24px',
                    textAlign: 'center',
                    color: '#64748B',
                    background: '#FFFFFF',
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    marginTop: 16
                }, children: [_jsx("p", { style: { margin: '0 0 8px', fontSize: 15, fontWeight: 600, color: '#0F172A' }, children: "No tienes rutas en esta pesta\u00F1a" }), _jsx("p", { style: { margin: 0, fontSize: 13 }, children: "Crea una nueva ruta o explora tus cursos en las otras categor\u00EDas." })] })), toastMsg && (_jsxs("div", { style: {
                    position: 'fixed',
                    bottom: 28,
                    right: 28,
                    background: '#0F172A',
                    color: '#FFFFFF',
                    padding: '12px 20px',
                    borderRadius: 10,
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.2), 0 4px 6px -2px rgba(0, 0, 0, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    zIndex: 10000,
                    fontSize: 14,
                    fontWeight: 500,
                    animation: 'fadeIn 0.2s ease-in-out'
                }, children: [_jsx("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", stroke: "#10B981", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: _jsx("polyline", { points: "20 6 9 17 4 12" }) }), toastMsg] })), rutaAEliminar && (_jsx("div", { style: {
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
                            }, children: _jsxs("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("polyline", { points: "3 6 5 6 21 6" }), _jsx("path", { d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" }), _jsx("line", { x1: "10", y1: "11", x2: "10", y2: "17" }), _jsx("line", { x1: "14", y1: "11", x2: "14", y2: "17" })] }) }), _jsx("h3", { style: { fontSize: 18, fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }, children: "\u00BFEliminar esta ruta de aprendizaje?" }), _jsxs("p", { style: { fontSize: 14, color: '#64748B', lineHeight: 1.5, margin: '0 0 20px' }, children: ["Est\u00E1s a punto de eliminar ", _jsxs("strong", { style: { color: '#0F172A' }, children: ["\"", rutaAEliminar.titulo, "\""] }), ". Se borrar\u00E1n todas sus lecciones y el progreso que llevas en ella. Esta acci\u00F3n no se puede deshacer."] }), errorEliminando && (_jsx("div", { style: {
                                background: '#FEF2F2',
                                border: '1px solid #FCA5A5',
                                borderRadius: 8,
                                color: '#B91C1C',
                                padding: '10px 14px',
                                fontSize: 13,
                                marginBottom: 16,
                                textAlign: 'left'
                            }, children: errorEliminando })), _jsxs("div", { style: { display: 'flex', gap: 12, justifyContent: 'flex-end' }, children: [_jsx("button", { disabled: eliminando, onClick: () => {
                                        setRutaAEliminar(null);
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
