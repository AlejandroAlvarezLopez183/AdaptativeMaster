import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import { iaClient } from "@adaptativemaster/shared";
const WIZARD_DRAFT_KEY = "estudilab_nueva_ruta_draft";
function loadWizardDraft() {
    try {
        const raw = sessionStorage.getItem(WIZARD_DRAFT_KEY);
        if (!raw)
            return null;
        return JSON.parse(raw);
    }
    catch {
        return null;
    }
}
export function NuevaRutaWizard({ onComplete, onCancel }) {
    const initialDraft = loadWizardDraft();
    const [step, setStep] = useState(initialDraft && typeof initialDraft.step === "number" && initialDraft.step >= 1 && initialDraft.step <= 6
        ? initialDraft.step
        : 1);
    const [tema, setTema] = useState(initialDraft?.tema || "");
    const [nivel, setNivel] = useState(initialDraft?.nivel || "");
    const [tiempo, setTiempo] = useState(initialDraft?.tiempo || "");
    const [objetivo, setObjetivo] = useState(initialDraft?.objetivo || "");
    const [estiloAprendizaje, setEstiloAprendizaje] = useState(initialDraft?.estiloAprendizaje || "");
    const [tonoTutor, setTonoTutor] = useState(initialDraft?.tonoTutor || "");
    const [errorMsg, setErrorMsg] = useState("");
    // Guardar borrador del wizard en sessionStorage para no perder avance al recargar
    useEffect(() => {
        if (step >= 1 && step <= 6) {
            try {
                sessionStorage.setItem(WIZARD_DRAFT_KEY, JSON.stringify({ step, tema, nivel, tiempo, objetivo, estiloAprendizaje, tonoTutor }));
            }
            catch {
                // Ignorar errores de almacenamiento
            }
        }
    }, [step, tema, nivel, tiempo, objetivo, estiloAprendizaje, tonoTutor]);
    const clearDraft = () => {
        try {
            sessionStorage.removeItem(WIZARD_DRAFT_KEY);
        }
        catch {
            // Ignorar
        }
    };
    const handleCancelWizard = () => {
        clearDraft();
        onCancel();
    };
    // Estado de la vista previa editable (Step 8)
    const [previewData, setPreviewData] = useState(null);
    const [previewLecciones, setPreviewLecciones] = useState([]);
    const [nuevoSubtemaPorModulo, setNuevoSubtemaPorModulo] = useState({});
    const [confirmando, setConfirmando] = useState(false);
    const [previewTrigger, setPreviewTrigger] = useState(0);
    const [elapsedSec, setElapsedSec] = useState(0);
    const [stepDir, setStepDir] = useState("forward");
    // Contador de segundos durante la generación del temario (Step 7)
    useEffect(() => {
        if (step !== 7 || errorMsg) {
            setElapsedSec(0);
            return;
        }
        const start = Date.now();
        const timer = setInterval(() => {
            setElapsedSec(Math.floor((Date.now() - start) / 1000));
        }, 1000);
        return () => clearInterval(timer);
    }, [step, errorMsg, previewTrigger]);
    useEffect(() => {
        if (step === 7) {
            let cancelled = false;
            const generarVistaPrevia = async () => {
                const token = localStorage.getItem("token");
                if (!token) {
                    onComplete();
                    return;
                }
                setErrorMsg("");
                try {
                    const data = await iaClient.previsualizarRuta({
                        tema,
                        nivel_objetivo: nivel,
                        tiempo,
                        objetivo,
                        estilo_aprendizaje: estiloAprendizaje,
                        tono_tutor: tonoTutor,
                    }, token);
                    if (cancelled)
                        return;
                    setPreviewData(data);
                    setPreviewLecciones(data.lecciones || []);
                    setStep(8);
                }
                catch (err) {
                    if (!cancelled) {
                        setErrorMsg(err.message || "Error al generar la vista previa de la ruta. Intenta de nuevo.");
                    }
                }
            };
            generarVistaPrevia();
            return () => { cancelled = true; };
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [step, previewTrigger]);
    const handleQuitarLeccionPreview = (indexToRemove) => {
        if (previewLecciones.length <= 1)
            return;
        setPreviewLecciones((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    };
    const handleAgregarSubtemaModulo = (modNum, modTitulo, modDesc) => {
        const tituloNuevo = (nuevoSubtemaPorModulo[modNum] || "").trim();
        if (!tituloNuevo)
            return;
        const nuevaLeccion = {
            orden: previewLecciones.length + 1,
            modulo_numero: modNum,
            modulo_titulo: modTitulo,
            modulo_descripcion: modDesc,
            titulo: tituloNuevo,
            dificultad: previewData?.nivel_objetivo || "Intermedio",
            resumen: `Profundización personalizada en ${tituloNuevo}.`,
            objetivos: [`Dominar ${tituloNuevo}`],
            tipo: "lesson",
            tipo_minijuego: null,
        };
        setPreviewLecciones((prev) => {
            // Insertar justo antes del quiz/boss de cierre de ese módulo si existe, o al final del módulo
            const indicesModulo = prev
                .map((l, i) => ({ l, i }))
                .filter(({ l }) => l.modulo_numero === modNum);
            if (indicesModulo.length === 0)
                return [...prev, nuevaLeccion];
            const ultimo = indicesModulo[indicesModulo.length - 1];
            const insertPos = ultimo.l.tipo === "quiz" || ultimo.l.tipo === "boss"
                ? ultimo.i
                : ultimo.i + 1;
            const copia = [...prev];
            copia.splice(insertPos, 0, nuevaLeccion);
            return copia;
        });
        setNuevoSubtemaPorModulo((prev) => ({ ...prev, [modNum]: "" }));
    };
    const handleConfirmarRuta = async () => {
        if (!previewData || previewLecciones.length === 0 || confirmando)
            return;
        const token = localStorage.getItem("token");
        if (!token)
            return;
        setConfirmando(true);
        setErrorMsg("");
        try {
            await iaClient.confirmarRuta({
                tema: previewData.tema || tema,
                nivel_objetivo: previewData.nivel_objetivo || nivel,
                lecciones: previewLecciones.map((l, idx) => ({ ...l, orden: idx + 1 })),
            }, token);
            clearDraft();
            onComplete();
        }
        catch (err) {
            setErrorMsg(err.message || "Error al guardar la ruta confirmada.");
            setConfirmando(false);
        }
    };
    const nextStep = () => {
        setStepDir("forward");
        setStep((s) => s + 1);
    };
    const prevStep = () => {
        setStepDir("backward");
        setStep((s) => Math.max(1, s - 1));
    };
    const stepAnimClass = stepDir === "backward" ? "slide-in-left" : "slide-in-right";
    return (_jsxs("div", { className: "animate-fade-in", style: {
            maxWidth: step === 8 ? '840px' : '680px',
            width: '100%',
            margin: '0 auto',
            fontFamily: "'Open Sans', system-ui, sans-serif",
            display: 'flex',
            flexDirection: 'column',
            minHeight: '60vh',
            justifyContent: step === 8 ? 'flex-start' : 'center',
            padding: '20px 0'
        }, children: [step < 7 && (_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, gap: 12 }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: 16 }, children: [step > 1 && (_jsx("button", { type: "button", onClick: prevStep, style: {
                                    background: '#FFFFFF',
                                    border: '1px solid #CBD5E1',
                                    color: '#334155',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    padding: '6px 12px',
                                    borderRadius: 8,
                                    fontSize: 13,
                                    fontWeight: 600,
                                }, children: "\u2190 Paso anterior" })), _jsx("button", { type: "button", onClick: handleCancelWizard, style: {
                                    background: 'transparent', border: 'none', color: '#64748B', cursor: 'pointer',
                                    display: 'flex', alignItems: 'center', gap: 6, padding: 0, fontSize: 13.5, fontWeight: 500
                                }, onMouseEnter: e => (e.currentTarget.style.color = '#0F172A'), onMouseLeave: e => (e.currentTarget.style.color = '#64748B'), children: step === 1 ? '← Cancelar y volver' : 'Cancelar' })] }), _jsxs("span", { style: { fontSize: 13, color: '#64748B', fontWeight: 600 }, children: ["Paso ", step, " de 6"] })] })), step === 1 && (_jsxs("div", { className: stepAnimClass, style: {
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 14,
                    padding: '40px 32px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 24,
                    textAlign: 'center'
                }, children: [_jsxs("div", { children: [_jsx("h1", { style: { fontSize: 24, fontWeight: 700, color: '#0F172A', margin: '0 0 8px', letterSpacing: '-0.01em' }, children: "\u00BFQu\u00E9 tema quieres dominar hoy?" }), _jsx("p", { style: { color: '#64748B', fontSize: 14, margin: 0 }, children: "Escribe cualquier materia, tecnolog\u00EDa o habilidad que desees aprender paso a paso." })] }), _jsx("input", { type: "text", placeholder: "Ej. An\u00E1lisis de Datos, Fundamentos de IA, Python...", value: tema, onChange: e => setTema(e.target.value), onKeyDown: e => e.key === 'Enter' && tema.trim() && nextStep(), style: {
                            width: '100%',
                            background: '#F8FAFC',
                            border: '1px solid #CBD5E1',
                            borderRadius: 10,
                            padding: '16px 20px',
                            fontSize: 16,
                            color: '#0F172A',
                            outline: 'none',
                            textAlign: 'center',
                            transition: 'border-color 0.15s ease'
                        }, autoFocus: true }), _jsx("button", { onClick: nextStep, disabled: !tema.trim(), style: {
                            background: !tema.trim() ? '#E2E8F0' : '#0F172A',
                            color: !tema.trim() ? '#94A3B8' : '#FFFFFF',
                            border: 'none',
                            borderRadius: 8,
                            padding: '12px 28px',
                            fontSize: 14,
                            fontWeight: 600,
                            cursor: !tema.trim() ? 'not-allowed' : 'pointer',
                            alignSelf: 'center',
                            transition: 'all 0.15s ease'
                        }, children: "Continuar" })] }, "step-1")), step === 2 && (_jsxs("div", { className: stepAnimClass, style: {
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 14,
                    padding: '40px 32px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 24
                }, children: [_jsxs("div", { style: { textAlign: 'center' }, children: [_jsx("h1", { style: { fontSize: 24, fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }, children: "\u00BFCu\u00E1l es tu nivel en este tema?" }), _jsxs("p", { style: { color: '#64748B', fontSize: 14, margin: 0 }, children: ["Adaptaremos la dificultad inicial para ", _jsx("strong", { children: tema }), "."] })] }), _jsx("div", { style: { display: 'grid', gap: 12 }, children: [
                            {
                                id: 'novato',
                                title: 'Principiante',
                                desc: 'No tengo experiencia previa en el tema.',
                                scope: '3–4 módulos · ~14–18 actividades',
                                scopeBg: '#ECFDF5',
                                scopeColor: '#047857',
                                scopeBorder: '#A7F3D0',
                            },
                            {
                                id: 'bases',
                                title: 'Intermedio',
                                desc: 'Conozco los conceptos básicos y fundamentales.',
                                scope: '5–6 módulos · ~22–28 actividades',
                                scopeBg: '#EFF6FF',
                                scopeColor: '#1D4ED8',
                                scopeBorder: '#BFDBFE',
                            },
                            {
                                id: 'avanzado',
                                title: 'Avanzado',
                                desc: 'Busco profundizar y dominar temas complejos.',
                                scope: '7–8 módulos · ~32–40 actividades',
                                scopeBg: '#FEF3C7',
                                scopeColor: '#B45309',
                                scopeBorder: '#FDE68A',
                            }
                        ].map(lvl => (_jsxs("button", { onClick: () => { setNivel(lvl.id); nextStep(); }, style: {
                                background: '#F8FAFC',
                                border: '1px solid #E2E8F0',
                                borderRadius: 10,
                                padding: '16px 20px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                textAlign: 'left',
                                gap: 12
                            }, onMouseEnter: e => {
                                e.currentTarget.style.borderColor = '#2563EB';
                                e.currentTarget.style.background = '#EFF6FF';
                            }, onMouseLeave: e => {
                                e.currentTarget.style.borderColor = '#E2E8F0';
                                e.currentTarget.style.background = '#F8FAFC';
                            }, children: [_jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }, children: [_jsx("h3", { style: { margin: 0, fontSize: 15, color: '#0F172A', fontWeight: 600 }, children: lvl.title }), _jsx("span", { style: {
                                                        fontSize: 11,
                                                        fontWeight: 700,
                                                        padding: '2px 8px',
                                                        borderRadius: 10,
                                                        background: lvl.scopeBg,
                                                        color: lvl.scopeColor,
                                                        border: `1px solid ${lvl.scopeBorder}`
                                                    }, children: lvl.scope })] }), _jsx("p", { style: { margin: 0, color: '#64748B', fontSize: 13 }, children: lvl.desc })] }), _jsx("span", { style: { fontSize: 18, color: '#2563EB', fontWeight: 600 }, children: "\u2192" })] }, lvl.id))) })] }, "step-2")), step === 3 && (_jsxs("div", { className: stepAnimClass, style: {
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 14,
                    padding: '40px 32px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 24
                }, children: [_jsxs("div", { style: { textAlign: 'center' }, children: [_jsx("h1", { style: { fontSize: 24, fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }, children: "\u00BFCu\u00E1nto tiempo tienes al d\u00EDa?" }), _jsx("p", { style: { color: '#64748B', fontSize: 14, margin: 0 }, children: "Ajustaremos la longitud de las sesiones de estudio." })] }), _jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14 }, children: [
                            { id: '15m', title: '15 minutos', desc: 'Rápido y diario' },
                            { id: '30m', title: '30 minutos', desc: 'Ritmo recomendado' },
                            { id: '1h', title: '1 hora', desc: 'Sesión intensiva' }
                        ].map(t => (_jsxs("button", { onClick: () => { setTiempo(t.id); nextStep(); }, style: {
                                background: '#F8FAFC',
                                border: '1px solid #E2E8F0',
                                borderRadius: 10,
                                padding: '24px 16px',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                textAlign: 'center'
                            }, onMouseEnter: e => {
                                e.currentTarget.style.borderColor = '#2563EB';
                                e.currentTarget.style.background = '#EFF6FF';
                            }, onMouseLeave: e => {
                                e.currentTarget.style.borderColor = '#E2E8F0';
                                e.currentTarget.style.background = '#F8FAFC';
                            }, children: [_jsx("h3", { style: { margin: '0 0 6px', fontSize: 18, color: '#0F172A', fontWeight: 700 }, children: t.title }), _jsx("p", { style: { margin: 0, color: '#64748B', fontSize: 12 }, children: t.desc })] }, t.id))) })] }, "step-3")), step === 4 && (_jsxs("div", { className: stepAnimClass, style: {
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 14,
                    padding: '40px 32px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 24
                }, children: [_jsxs("div", { style: { textAlign: 'center' }, children: [_jsx("h1", { style: { fontSize: 24, fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }, children: "\u00BFCu\u00E1l es tu prop\u00F3sito principal?" }), _jsx("p", { style: { color: '#64748B', fontSize: 14, margin: 0 }, children: "Daremos a la ruta un enfoque m\u00E1s pr\u00E1ctico o te\u00F3rico seg\u00FAn tu meta." })] }), _jsx("div", { style: { display: 'grid', gap: 12 }, children: [
                            { id: 'profesional', title: 'Crecimiento laboral', desc: 'Para buscar empleo, ascender o certificarte.' },
                            { id: 'proyecto', title: 'Proyecto concreto', desc: 'Necesito aplicarlo en un proyecto de trabajo o estudio.' },
                            { id: 'hobby', title: 'Curiosidad e interés personal', desc: 'Aprender por motivación personal y cultura general.' }
                        ].map(obj => (_jsxs("button", { onClick: () => { setObjetivo(obj.id); nextStep(); }, style: {
                                background: '#F8FAFC',
                                border: '1px solid #E2E8F0',
                                borderRadius: 10,
                                padding: '16px 20px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                textAlign: 'left'
                            }, onMouseEnter: e => {
                                e.currentTarget.style.borderColor = '#2563EB';
                                e.currentTarget.style.background = '#EFF6FF';
                            }, onMouseLeave: e => {
                                e.currentTarget.style.borderColor = '#E2E8F0';
                                e.currentTarget.style.background = '#F8FAFC';
                            }, children: [_jsxs("div", { children: [_jsx("h3", { style: { margin: '0 0 2px', fontSize: 15, color: '#0F172A', fontWeight: 600 }, children: obj.title }), _jsx("p", { style: { margin: 0, color: '#64748B', fontSize: 13 }, children: obj.desc })] }), _jsx("span", { style: { fontSize: 18, color: '#2563EB', fontWeight: 600 }, children: "\u2192" })] }, obj.id))) })] }, "step-4")), step === 5 && (_jsxs("div", { className: stepAnimClass, style: {
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 14,
                    padding: '40px 32px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 24
                }, children: [_jsxs("div", { style: { textAlign: 'center' }, children: [_jsx("h1", { style: { fontSize: 24, fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }, children: "\u00BFC\u00F3mo prefieres aprender?" }), _jsx("p", { style: { color: '#64748B', fontSize: 14, margin: 0 }, children: "La IA adaptar\u00E1 el formato de explicaciones y ejemplos." })] }), _jsx("div", { style: { display: 'grid', gap: 12 }, children: [
                            { id: 'practico', title: 'Práctico y con retos', desc: 'Ejercicios interactivos, código y resolución de problemas.' },
                            { id: 'visual', title: 'Visual y esquemático', desc: 'Resúmenes claros, listas y diagramas estructurados.' },
                            { id: 'teorico', title: 'Profundo y detallado', desc: 'Explicaciones conceptuales y fundamentos teóricos.' }
                        ].map(est => (_jsxs("button", { onClick: () => { setEstiloAprendizaje(est.id); nextStep(); }, style: {
                                background: '#F8FAFC',
                                border: '1px solid #E2E8F0',
                                borderRadius: 10,
                                padding: '16px 20px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                textAlign: 'left'
                            }, onMouseEnter: e => {
                                e.currentTarget.style.borderColor = '#2563EB';
                                e.currentTarget.style.background = '#EFF6FF';
                            }, onMouseLeave: e => {
                                e.currentTarget.style.borderColor = '#E2E8F0';
                                e.currentTarget.style.background = '#F8FAFC';
                            }, children: [_jsxs("div", { children: [_jsx("h3", { style: { margin: '0 0 2px', fontSize: 15, color: '#0F172A', fontWeight: 600 }, children: est.title }), _jsx("p", { style: { margin: 0, color: '#64748B', fontSize: 13 }, children: est.desc })] }), _jsx("span", { style: { fontSize: 18, color: '#2563EB', fontWeight: 600 }, children: "\u2192" })] }, est.id))) })] }, "step-5")), step === 6 && (_jsxs("div", { className: stepAnimClass, style: {
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 14,
                    padding: '40px 32px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 24
                }, children: [_jsxs("div", { style: { textAlign: 'center' }, children: [_jsx("h1", { style: { fontSize: 24, fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }, children: "\u00BFQu\u00E9 estilo de comunicaci\u00F3n prefieres en el Tutor IA?" }), _jsx("p", { style: { color: '#64748B', fontSize: 14, margin: 0 }, children: "Define c\u00F3mo responder\u00E1 el asistente cuando tengas dudas." })] }), _jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14 }, children: [
                            { id: 'amigable', title: 'Cercano', desc: 'Tono amigable y motivador' },
                            { id: 'directo', title: 'Directo', desc: 'Respuestas claras y al grano' },
                            { id: 'academico', title: 'Académico', desc: 'Formal y riguroso' }
                        ].map(tono => (_jsxs("button", { onClick: () => { setTonoTutor(tono.id); nextStep(); }, style: {
                                background: '#F8FAFC',
                                border: '1px solid #E2E8F0',
                                borderRadius: 10,
                                padding: '24px 16px',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                textAlign: 'center'
                            }, onMouseEnter: e => {
                                e.currentTarget.style.borderColor = '#2563EB';
                                e.currentTarget.style.background = '#EFF6FF';
                            }, onMouseLeave: e => {
                                e.currentTarget.style.borderColor = '#E2E8F0';
                                e.currentTarget.style.background = '#F8FAFC';
                            }, children: [_jsx("h3", { style: { margin: '0 0 6px', fontSize: 16, color: '#0F172A', fontWeight: 700 }, children: tono.title }), _jsx("p", { style: { margin: 0, color: '#64748B', fontSize: 12 }, children: tono.desc })] }, tono.id))) })] }, "step-6")), step === 7 && (_jsx("div", { className: "view-enter", style: {
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 14,
                    padding: '48px 32px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 20,
                    textAlign: 'center'
                }, children: !errorMsg ? (_jsxs(_Fragment, { children: [_jsx("div", { style: {
                                width: 48,
                                height: 48,
                                border: '3px solid #E2E8F0',
                                borderTopColor: '#2563EB',
                                borderRadius: '50%',
                                animation: 'spin 0.8s linear infinite',
                            } }), _jsxs("div", { style: { width: '100%', maxWidth: 420 }, children: [_jsx("h2", { style: { fontSize: 20, color: '#0F172A', fontWeight: 700, margin: '0 0 6px' }, children: "Dise\u00F1ando vista previa de tu temario..." }), _jsx("p", { style: { color: '#64748B', fontSize: 13.5, margin: '0 0 14px' }, children: elapsedSec < 7
                                        ? `Analizando "${tema}" y ajustando la profundidad del curso...`
                                        : elapsedSec < 16
                                            ? 'Estructurando los módulos y secuenciando las lecciones...'
                                            : elapsedSec < 28
                                                ? 'Integrando minijuegos, quizzes y evaluación final...'
                                                : 'Finalizando los últimos detalles de tu temario. Gracias por tu paciencia...' }), _jsx("div", { style: { width: '100%', height: 6, background: '#E2E8F0', borderRadius: 4, overflow: 'hidden', marginBottom: 8 }, children: _jsx("div", { style: {
                                            width: `${Math.min(92, 18 + elapsedSec * 2.5)}%`,
                                            height: '100%',
                                            background: '#2563EB',
                                            transition: 'width 0.8s ease',
                                        } }) }), _jsxs("div", { style: { fontSize: 12, color: '#94A3B8', marginBottom: 16 }, children: ["Tiempo transcurrido: ", elapsedSec, "s"] }), _jsx("button", { type: "button", onClick: () => setStep(6), style: {
                                        background: '#FFFFFF',
                                        color: '#475569',
                                        border: '1px solid #CBD5E1',
                                        padding: '8px 16px',
                                        borderRadius: 8,
                                        fontSize: 13,
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                    }, children: "\u2190 Cancelar y volver al paso 6" })] })] })) : (_jsxs(_Fragment, { children: [_jsx("div", { style: { width: 44, height: 44, borderRadius: '50%', background: '#FEF2F2', color: '#DC2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }, children: _jsxs("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("circle", { cx: "12", cy: "12", r: "10" }), _jsx("line", { x1: "15", y1: "9", x2: "9", y2: "15" }), _jsx("line", { x1: "9", y1: "9", x2: "15", y2: "15" })] }) }), _jsxs("div", { children: [_jsx("h2", { style: { fontSize: 18, color: '#DC2626', fontWeight: 700, margin: '0 0 6px' }, children: "No se pudo generar la ruta" }), _jsx("p", { style: { color: '#64748B', fontSize: 14, margin: '0 0 20px' }, children: errorMsg }), _jsxs("div", { style: { display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }, children: [_jsx("button", { type: "button", onClick: () => { setErrorMsg(""); setStep(6); }, style: {
                                                background: '#FFFFFF', color: '#334155', border: '1px solid #CBD5E1', padding: '10px 18px',
                                                borderRadius: 8, fontSize: 13.5, fontWeight: 600, cursor: 'pointer'
                                            }, children: "\u2190 Modificar opciones" }), _jsx("button", { type: "button", onClick: () => { setErrorMsg(""); setPreviewTrigger((t) => t + 1); }, style: {
                                                background: '#2563EB', color: '#FFFFFF', border: 'none', padding: '10px 20px',
                                                borderRadius: 8, fontSize: 13.5, fontWeight: 600, cursor: 'pointer'
                                            }, children: "Reintentar generaci\u00F3n" })] })] })] })) }, "step-7")), step === 8 && previewData && (_jsxs("div", { className: "view-enter", style: { display: 'flex', flexDirection: 'column', gap: 20 }, children: [_jsxs("div", { style: {
                            background: '#FFFFFF',
                            border: '1px solid #E2E8F0',
                            borderRadius: 14,
                            padding: '24px 28px',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                        }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 8 }, children: [_jsxs("span", { style: {
                                            background: '#EFF6FF',
                                            color: '#1D4ED8',
                                            border: '1px solid #DBEAFE',
                                            fontSize: 11.5,
                                            fontWeight: 700,
                                            padding: '3px 10px',
                                            borderRadius: 12,
                                            textTransform: 'uppercase'
                                        }, children: ["Vista previa editable \u00B7 Nivel ", previewData.nivel_objetivo] }), _jsxs("span", { style: { fontSize: 13, fontWeight: 600, color: '#64748B' }, children: [new Set(previewLecciones.map(l => l.modulo_numero)).size, " m\u00F3dulos \u00B7 ", previewLecciones.length, " actividades"] })] }), _jsx("h1", { style: { fontSize: 22, fontWeight: 700, color: '#0F172A', margin: '0 0 6px' }, children: previewData.titulo }), _jsxs("p", { style: { fontSize: 13.5, color: '#64748B', margin: 0, lineHeight: 1.5 }, children: ["Revisa tu temario propuesto. Puedes ", _jsx("strong", { children: "quitar" }), " temas que ya dominas (\u00D7) o ", _jsx("strong", { children: "a\u00F1adir" }), " subtemas personalizados antes de crear tu ruta definitiva."] })] }), errorMsg && (_jsx("div", { style: { background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', padding: '12px 16px', borderRadius: 10, fontSize: 13.5 }, children: errorMsg })), (() => {
                        const modulosMap = new Map();
                        previewLecciones.forEach((lec, globalIdx) => {
                            if (!modulosMap.has(lec.modulo_numero)) {
                                modulosMap.set(lec.modulo_numero, {
                                    titulo: lec.modulo_titulo || `Módulo ${lec.modulo_numero}`,
                                    desc: lec.modulo_descripcion || "",
                                    items: [],
                                });
                            }
                            modulosMap.get(lec.modulo_numero).items.push({ lec, globalIdx });
                        });
                        return Array.from(modulosMap.entries())
                            .sort((a, b) => a[0] - b[0])
                            .map(([modNum, mod]) => (_jsxs("div", { style: {
                                background: '#FFFFFF',
                                border: '1px solid #E2E8F0',
                                borderRadius: 14,
                                padding: '20px 24px',
                                boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 12
                            }, children: [_jsxs("div", { children: [_jsx("h3", { style: { margin: '0 0 2px', fontSize: 15.5, fontWeight: 700, color: '#0F172A' }, children: mod.titulo }), mod.desc && (_jsx("p", { style: { margin: 0, fontSize: 12.5, color: '#64748B' }, children: mod.desc }))] }), _jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: 8 }, children: mod.items.map(({ lec, globalIdx }) => {
                                        const badge = lec.tipo === 'minijuego'
                                            ? { text: 'Minijuego', bg: '#F5F3FF', color: '#6D28D9' }
                                            : lec.tipo === 'quiz'
                                                ? { text: 'Quiz', bg: '#EFF6FF', color: '#1D4ED8' }
                                                : lec.tipo === 'boss'
                                                    ? { text: 'Examen Final', bg: '#FEF3C7', color: '#B45309' }
                                                    : { text: 'Lección', bg: '#F1F5F9', color: '#475569' };
                                        return (_jsxs("div", { style: {
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                gap: 12,
                                                background: '#F8FAFC',
                                                border: '1px solid #E2E8F0',
                                                borderRadius: 8,
                                                padding: '10px 14px'
                                            }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }, children: [_jsx("span", { style: {
                                                                fontSize: 11,
                                                                fontWeight: 700,
                                                                padding: '2px 8px',
                                                                borderRadius: 8,
                                                                background: badge.bg,
                                                                color: badge.color,
                                                                flexShrink: 0
                                                            }, children: badge.text }), _jsx("span", { style: { fontSize: 13.5, fontWeight: 600, color: '#0F172A' }, children: lec.titulo })] }), _jsx("button", { onClick: () => handleQuitarLeccionPreview(globalIdx), disabled: previewLecciones.length <= 1 || confirmando, title: "Quitar este tema del temario", style: {
                                                        background: 'transparent',
                                                        border: 'none',
                                                        color: '#94A3B8',
                                                        fontSize: 16,
                                                        fontWeight: 700,
                                                        cursor: previewLecciones.length <= 1 ? 'not-allowed' : 'pointer',
                                                        padding: '2px 6px',
                                                        borderRadius: 6
                                                    }, onMouseEnter: e => (e.currentTarget.style.color = '#DC2626'), onMouseLeave: e => (e.currentTarget.style.color = '#94A3B8'), children: "\u00D7" })] }, `${modNum}-${globalIdx}`));
                                    }) }), _jsxs("div", { style: { display: 'flex', gap: 8, marginTop: 4 }, children: [_jsx("input", { type: "text", placeholder: "+ A\u00F1adir un subtema espec\u00EDfico a este m\u00F3dulo...", value: nuevoSubtemaPorModulo[modNum] || "", onChange: (e) => setNuevoSubtemaPorModulo((prev) => ({ ...prev, [modNum]: e.target.value })), onKeyDown: (e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleAgregarSubtemaModulo(modNum, mod.titulo, mod.desc);
                                                }
                                            }, disabled: confirmando, style: {
                                                flex: 1,
                                                background: '#FFFFFF',
                                                border: '1px dashed #CBD5E1',
                                                borderRadius: 8,
                                                padding: '8px 12px',
                                                fontSize: 13,
                                                color: '#0F172A',
                                                outline: 'none'
                                            } }), _jsx("button", { onClick: () => handleAgregarSubtemaModulo(modNum, mod.titulo, mod.desc), disabled: !(nuevoSubtemaPorModulo[modNum] || "").trim() || confirmando, style: {
                                                background: (nuevoSubtemaPorModulo[modNum] || "").trim() ? '#EFF6FF' : '#F8FAFC',
                                                color: (nuevoSubtemaPorModulo[modNum] || "").trim() ? '#1D4ED8' : '#94A3B8',
                                                border: '1px solid #CBD5E1',
                                                borderRadius: 8,
                                                padding: '8px 14px',
                                                fontSize: 12.5,
                                                fontWeight: 600,
                                                cursor: (nuevoSubtemaPorModulo[modNum] || "").trim() ? 'pointer' : 'not-allowed'
                                            }, children: "A\u00F1adir" })] })] }, modNum)));
                    })(), _jsxs("div", { style: {
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: 12,
                            paddingTop: 8,
                            paddingBottom: 24
                        }, children: [_jsxs("div", { style: { display: 'flex', gap: 10 }, children: [_jsx("button", { onClick: handleCancelWizard, disabled: confirmando, style: {
                                            background: '#FFFFFF',
                                            border: '1px solid #CBD5E1',
                                            color: '#475569',
                                            borderRadius: 8,
                                            padding: '10px 18px',
                                            fontSize: 13.5,
                                            fontWeight: 600,
                                            cursor: confirmando ? 'not-allowed' : 'pointer'
                                        }, children: "Cancelar" }), _jsx("button", { onClick: () => {
                                            setPreviewData(null);
                                            setStep(7);
                                            setPreviewTrigger((t) => t + 1);
                                        }, disabled: confirmando, style: {
                                            background: '#F8FAFC',
                                            border: '1px solid #CBD5E1',
                                            color: '#334155',
                                            borderRadius: 8,
                                            padding: '10px 18px',
                                            fontSize: 13.5,
                                            fontWeight: 600,
                                            cursor: confirmando ? 'not-allowed' : 'pointer'
                                        }, children: "\u21BB Regenerar propuesta" })] }), _jsx("button", { onClick: handleConfirmarRuta, disabled: confirmando || previewLecciones.length === 0, style: {
                                    background: confirmando ? '#94A3B8' : '#2563EB',
                                    color: '#FFFFFF',
                                    border: 'none',
                                    borderRadius: 8,
                                    padding: '11px 24px',
                                    fontSize: 14,
                                    fontWeight: 700,
                                    cursor: confirmando ? 'wait' : 'pointer',
                                    boxShadow: '0 2px 6px rgba(37,99,235,0.22)'
                                }, children: confirmando
                                    ? 'Guardando tu ruta...'
                                    : `Confirmar y crear ruta (${previewLecciones.length} actividades) →` })] })] }, "step-8"))] }));
}
