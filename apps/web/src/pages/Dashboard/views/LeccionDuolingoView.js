import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useRef, useEffect } from "react";
import { iaClient } from "@adaptativemaster/shared";
// (Los capítulos se cargarán dinámicamente)
// ── Icons ─────────────────────────────────────────────────────────────────────
function IconLesson({ color }) {
    return (_jsx("svg", { width: "22", height: "22", viewBox: "0 0 22 22", fill: "none", children: _jsx("path", { d: "M4 5H18M4 9H14M4 13H16M4 17H11", stroke: color, strokeWidth: "1.8", strokeLinecap: "round" }) }));
}
function IconQuiz({ color }) {
    return (_jsxs("svg", { width: "22", height: "22", viewBox: "0 0 22 22", fill: "none", children: [_jsx("circle", { cx: "11", cy: "8", r: "3", stroke: color, strokeWidth: "1.8", fill: "none" }), _jsx("path", { d: "M11 11V13M11 15V15.5", stroke: color, strokeWidth: "1.8", strokeLinecap: "round" }), _jsx("circle", { cx: "11", cy: "11", r: "9", stroke: color, strokeWidth: "1.5", fill: "none" })] }));
}
function IconBoss({ color }) {
    return (_jsx("svg", { width: "22", height: "22", viewBox: "0 0 22 22", fill: "none", children: _jsx("polygon", { points: "11,2 13.5,8 20,8.5 15,13 17,19.5 11,16 5,19.5 7,13 2,8.5 8.5,8", stroke: color, strokeWidth: "1.8", strokeLinejoin: "round", fill: "none" }) }));
}
function IconCheckpoint({ color }) {
    return (_jsxs("svg", { width: "22", height: "22", viewBox: "0 0 22 22", fill: "none", children: [_jsx("path", { d: "M5 11L9 15L17 7", stroke: color, strokeWidth: "2.2", strokeLinecap: "round", strokeLinejoin: "round" }), _jsx("circle", { cx: "11", cy: "11", r: "9", stroke: color, strokeWidth: "1.5", fill: "none" })] }));
}
function NodeIcon({ type, color }) {
    if (type === "quiz")
        return _jsx(IconQuiz, { color: color });
    if (type === "boss")
        return _jsx(IconBoss, { color: color });
    if (type === "checkpoint")
        return _jsx(IconCheckpoint, { color: color });
    return _jsx(IconLesson, { color: color });
}
// ── Node positions ────────────────────────────────────────────────────────────
// Offsets are now on the Y axis
const OFFSETS = [0, 72, 0, -72, 0, 72, 0, -72, 0, 72, 0, -72, 0];
// ── Lesson Node ───────────────────────────────────────────────────────────────
function LessonNode({ lesson, chapterColor, offset, isLast, onActivate, }) {
    const [tooltip, setTooltip] = useState(false);
    const { status, type } = lesson;
    const isDone = status === "done";
    const isActive = status === "active";
    const isLocked = status === "locked";
    const isBoss = type === "boss";
    const isCheckpoint = type === "checkpoint";
    const isFinalNode = isBoss || isCheckpoint;
    const size = isFinalNode ? 90 : 64; // Aún más grande para jefes
    const bg = isDone ? chapterColor : isActive ? chapterColor : "#F1F5F9";
    const borderColor = isDone ? chapterColor : isActive ? chapterColor : "#E2E8F0";
    const iconColor = isDone || isActive ? "#FFFFFF" : "#94A3B8";
    return (_jsxs("div", { style: { display: "flex", flexDirection: "row", alignItems: "center", position: "relative" }, children: [!isLast && (_jsx("div", { style: {
                    position: "absolute",
                    top: "50%",
                    left: size,
                    transform: "translateY(-50%)",
                    height: 3,
                    width: 48,
                    background: isDone
                        ? `linear-gradient(to right, ${chapterColor}, ${chapterColor}88)`
                        : "#E2E8F0",
                    borderRadius: 4,
                    zIndex: 0,
                } })), _jsxs("div", { style: { transform: `translateY(${offset}px)`, position: "relative", zIndex: 1 }, onMouseEnter: () => setTooltip(true), onMouseLeave: () => setTooltip(false), children: [isActive && (_jsxs(_Fragment, { children: [_jsx("div", { style: { position: "absolute", inset: -14, borderRadius: "50%", background: `${chapterColor}10` } }), _jsx("div", { style: { position: "absolute", inset: -7, borderRadius: "50%", background: `${chapterColor}18` } })] })), isFinalNode ? (
                    // RENDER ESPECIAL PARA EXAMEN / JEFE
                    _jsx("button", { onClick: () => !isLocked && onActivate(lesson.id), style: {
                            width: size,
                            height: size,
                            borderRadius: "20%",
                            background: isLocked ? "#F1F5F9" : `linear-gradient(135deg, ${chapterColor}, ${chapterColor}aa)`,
                            border: `4px solid ${borderColor}`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: isLocked ? "default" : "pointer",
                            transition: "transform 0.18s, box-shadow 0.18s",
                            boxShadow: isActive
                                ? `0 0 0 6px ${chapterColor}30, 0 12px 32px rgba(0,0,0,0.12)`
                                : isDone
                                    ? `0 4px 12px rgba(0,0,0,0.08)`
                                    : "none",
                            outline: "none",
                            position: "relative",
                            transform: isLocked ? "rotate(45deg)" : "rotate(0deg)"
                        }, className: isActive ? "node-active-pulse" : "", onMouseEnter: e => { if (!isLocked)
                            e.currentTarget.style.transform = isLocked ? "rotate(45deg) scale(1.07)" : "scale(1.07)"; }, onMouseLeave: e => { e.currentTarget.style.transform = isLocked ? "rotate(45deg) scale(1)" : "scale(1)"; }, children: _jsx("div", { style: { transform: isLocked ? "rotate(-45deg)" : "rotate(0deg)" }, children: isDone ? (_jsx("svg", { width: "32", height: "32", viewBox: "0 0 24 24", fill: "none", children: _jsx("path", { d: "M5 12L10 17L19 7", stroke: "#FFFFFF", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round" }) })) : isLocked ? (_jsxs("svg", { width: "28", height: "28", viewBox: "0 0 20 20", fill: "none", children: [_jsx("rect", { x: "4", y: "9", width: "12", height: "9", rx: "2", stroke: "#94A3B8", strokeWidth: "1.8", fill: "none" }), _jsx("path", { d: "M7 9V6C7 4.3 8.3 3 10 3C11.7 3 13 4.3 13 6V9", stroke: "#94A3B8", strokeWidth: "1.8", strokeLinecap: "round" })] })) : (isBoss ? _jsx(IconBoss, { color: "#FFFFFF" }) : _jsx(IconCheckpoint, { color: "#FFFFFF" })) }) })) : (
                    // RENDER NORMAL (CIRCULO)
                    _jsx("button", { onClick: () => !isLocked && onActivate(lesson.id), style: {
                            width: size,
                            height: size,
                            borderRadius: "50%",
                            background: bg,
                            border: `3px solid ${borderColor}`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: isLocked ? "default" : "pointer",
                            transition: "transform 0.18s, box-shadow 0.18s",
                            boxShadow: isActive
                                ? `0 0 0 4px ${chapterColor}30, 0 8px 20px rgba(0,0,0,0.1)`
                                : isDone
                                    ? `0 2px 8px rgba(0,0,0,0.06)`
                                    : "none",
                            outline: "none",
                            position: "relative",
                        }, className: isActive ? "node-active-pulse" : "", onMouseEnter: e => { if (!isLocked)
                            e.currentTarget.style.transform = "scale(1.07)"; }, onMouseLeave: e => { e.currentTarget.style.transform = "scale(1)"; }, children: isDone ? (_jsx("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", children: _jsx("path", { d: "M5 12L10 17L19 7", stroke: "#FFFFFF", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round" }) })) : isLocked ? (_jsxs("svg", { width: "20", height: "20", viewBox: "0 0 20 20", fill: "none", children: [_jsx("rect", { x: "4", y: "9", width: "12", height: "9", rx: "2", stroke: "#94A3B8", strokeWidth: "1.5", fill: "none" }), _jsx("path", { d: "M7 9V6C7 4.3 8.3 3 10 3C11.7 3 13 4.3 13 6V9", stroke: "#94A3B8", strokeWidth: "1.5", strokeLinecap: "round" })] })) : (_jsx(NodeIcon, { type: type, color: iconColor })) })), tooltip && (_jsxs("div", { style: {
                            position: "absolute",
                            ...(offset < 0 ? { top: size + 12 } : { bottom: size + 10 }),
                            left: "50%",
                            transform: "translateX(-50%)",
                            background: "#FFFFFF",
                            border: `1px solid ${isLocked ? "#E2E8F0" : chapterColor + "50"}`,
                            borderRadius: 12,
                            padding: "10px 14px",
                            minWidth: 170,
                            zIndex: 20,
                            pointerEvents: "none",
                            boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                        }, children: [_jsxs("p", { style: {
                                    fontFamily: "'Open Sans', system-ui, sans-serif", fontSize: 10, color: isLocked ? "#64748B" : chapterColor,
                                    letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 4px",
                                }, children: [type === "boss"
                                        ? "Examen Final"
                                        : type === "checkpoint"
                                            ? "Punto de control"
                                            : type === "quiz"
                                                ? "Evaluación del Módulo"
                                                : type === "minijuego"
                                                    ? "Práctica Interactiva"
                                                    : "Lección", isLocked && " · Bloqueado"] }), _jsx("p", { style: {
                                    fontFamily: "'Open Sans', system-ui, sans-serif", fontSize: 13, fontWeight: 700,
                                    color: "#0F172A", margin: "0 0 4px", lineHeight: 1.3,
                                }, children: lesson.title }), _jsxs("p", { style: { fontFamily: "'Open Sans', system-ui, sans-serif", fontSize: 11, color: "#64748B", margin: 0 }, children: ["+", lesson.xp, " XP"] }), _jsx("div", { style: {
                                    position: "absolute", bottom: -6, left: "50%", transform: "translateX(-50%) rotate(45deg)",
                                    width: 10, height: 10, background: "#FFFFFF",
                                    borderRight: `1px solid ${isLocked ? "#E2E8F0" : chapterColor + "50"}`,
                                    borderBottom: `1px solid ${isLocked ? "#E2E8F0" : chapterColor + "50"}`,
                                } })] })), isActive && (_jsx("div", { style: {
                            position: "absolute", top: size + 14, left: "50%",
                            transform: "translateX(-50%)", zIndex: 10, whiteSpace: "nowrap",
                        }, children: _jsx("button", { style: {
                                background: chapterColor, color: "#FFFFFF", border: "none",
                                borderRadius: 10, padding: "9px 16px", fontFamily: "Inter, sans-serif",
                                fontSize: 13, fontWeight: 700, cursor: "pointer",
                                boxShadow: `0 4px 20px ${chapterColor}40`, letterSpacing: "0.01em", transition: "opacity 0.15s",
                            }, onMouseEnter: e => (e.currentTarget.style.opacity = "0.85"), onMouseLeave: e => (e.currentTarget.style.opacity = "1"), onClick: () => onActivate(lesson.id), children: "Continuar lecci\u00F3n \u2192" }) }))] }), !isLast && _jsx("div", { style: { width: 48 } })] }));
}
// ── Chapter Header ─────────────────────────────────────────────────────────────
function ChapterHeader({ chapter, isFirst }) {
    return (_jsxs("div", { style: { display: "flex", flexDirection: "row", alignItems: "center", marginRight: 32, marginLeft: isFirst ? 0 : 48, position: "relative" }, children: [_jsxs("div", { style: {
                    background: "#FFFFFF", border: `1px solid #E2E8F0`,
                    borderRadius: 14, padding: "14px 24px", textAlign: "left", position: "relative", overflow: "hidden",
                    whiteSpace: "nowrap", boxShadow: "0 1px 3px rgba(0,0,0,0.03)", maxWidth: 320
                }, children: [_jsx("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }, children: _jsxs("span", { style: {
                                fontFamily: "'Open Sans', system-ui, sans-serif", fontSize: 10, color: chapter.color,
                                background: `${chapter.color}18`, padding: "2px 8px", borderRadius: 6,
                                letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 700
                            }, children: ["M\u00F3dulo ", chapter.id] }) }), _jsx("h3", { style: {
                            fontFamily: "'Open Sans', system-ui, sans-serif", fontSize: 15, fontWeight: 700,
                            color: "#0F172A", margin: "0 0 3px", letterSpacing: "-0.01em", overflow: "hidden", textOverflow: "ellipsis"
                        }, children: chapter.title }), _jsx("p", { style: {
                            fontFamily: "'Open Sans', system-ui, sans-serif", fontSize: 12, color: "#64748B",
                            margin: 0, overflow: "hidden", textOverflow: "ellipsis"
                        }, children: chapter.subtitle })] }), _jsx("div", { style: { height: 3, width: 28, background: "#E2E8F0", borderRadius: 4, marginLeft: 0 } })] }));
}
export function LeccionDuolingoView({ rutaId, leccionId, onGoBack, onOpenLesson, onOpenQuiz, onOpenBoss, onOpenMinijuego }) {
    let globalIndex = 0;
    const scrollContainerRef = useRef(null);
    const [chapters, setChapters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);
    const [showExpandModal, setShowExpandModal] = useState(false);
    const [expandEnfoque, setExpandEnfoque] = useState("");
    const [expanding, setExpanding] = useState(false);
    const [expandError, setExpandError] = useState(null);
    const handleExpandFromMap = async () => {
        if (!rutaId || expanding)
            return;
        const token = localStorage.getItem("token");
        if (!token)
            return;
        setExpanding(true);
        setExpandError(null);
        try {
            await iaClient.expandirRuta(rutaId, expandEnfoque, token);
            setShowExpandModal(false);
            setExpandEnfoque("");
            setReloadKey((k) => k + 1);
        }
        catch (err) {
            setExpandError(err?.message || "No se pudo generar el nuevo módulo. Intenta de nuevo.");
        }
        finally {
            setExpanding(false);
        }
    };
    useEffect(() => {
        const fetchRuta = async () => {
            const token = localStorage.getItem("token");
            if (!token || !rutaId) {
                setLoading(false);
                return;
            }
            try {
                const data = await iaClient.getRutaDetalle(rutaId, token);
                // Mapear los datos reales a la estructura visual de "Chapters"
                const leccionesList = data.lecciones || [];
                // Ordenamos por orden numérico
                leccionesList.sort((a, b) => a.orden - b.orden);
                const colors = ["#059669", "#2563EB", "#7C3AED", "#D97706", "#0D9488", "#DC2626"];
                const newChapters = [];
                // Comprobar si las lecciones contienen módulo asignado
                const tieneModulos = leccionesList.some(l => l.contenido?.modulo_titulo || l.contenido?.modulo_numero);
                if (tieneModulos) {
                    // Agrupación por Módulo real
                    const modulosMap = new Map();
                    for (const lec of leccionesList) {
                        const modNum = lec.contenido?.modulo_numero || 1;
                        const modTit = lec.contenido?.modulo_titulo || `Módulo ${modNum}`;
                        const modDesc = lec.contenido?.modulo_descripcion || data.nivel || "Bloque de aprendizaje";
                        if (!modulosMap.has(modNum)) {
                            modulosMap.set(modNum, {
                                id: modNum,
                                title: modTit,
                                subtitle: modDesc,
                                lessons: []
                            });
                        }
                        modulosMap.get(modNum).lessons.push(lec);
                    }
                    let colorIdx = 0;
                    for (const modData of Array.from(modulosMap.values()).sort((a, b) => a.id - b.id)) {
                        const color = colors[colorIdx % colors.length];
                        const chapterLessons = modData.lessons.map((lec, idx) => {
                            const isLastLessonOverall = (lec.id === leccionesList[leccionesList.length - 1].id);
                            const isBoss = (lec.contenido?.tipo === 'boss') || isLastLessonOverall;
                            const temarioRef = data.temario?.find(t => t.id === lec.id);
                            let status = 'locked';
                            if (temarioRef) {
                                if (temarioRef.estado === 'completado')
                                    status = 'done';
                                if (temarioRef.estado === 'actual')
                                    status = 'active';
                            }
                            else {
                                if (colorIdx === 0 && idx === 0)
                                    status = 'active';
                            }
                            return {
                                id: lec.id,
                                title: lec.titulo,
                                status: status,
                                xp: isBoss ? 100 : lec.contenido?.tipo === 'quiz' ? 60 : lec.contenido?.tipo === 'minijuego' ? 50 : 20,
                                type: (isBoss ? "boss" : lec.contenido?.tipo || "lesson"),
                                tipoMinijuego: lec.contenido?.tipo_minijuego,
                                datosMinijuego: lec.contenido?.datos_minijuego,
                            };
                        });
                        newChapters.push({
                            id: modData.id,
                            title: modData.title,
                            subtitle: modData.subtitle,
                            color: color,
                            lessons: chapterLessons
                        });
                        colorIdx++;
                    }
                }
                else {
                    // Fallback para rutas anteriores sin módulos explícitos (agrupar de 4 en 4)
                    const groupSize = 4;
                    for (let i = 0; i < leccionesList.length; i += groupSize) {
                        const slice = leccionesList.slice(i, i + groupSize);
                        const color = colors[(i / groupSize) % colors.length];
                        const modId = Math.floor(i / groupSize) + 1;
                        const chapterLessons = slice.map((lec, idx) => {
                            const isBoss = (i + idx === leccionesList.length - 1);
                            const temarioRef = data.temario?.find(t => t.id === lec.id);
                            let status = 'locked';
                            if (temarioRef) {
                                if (temarioRef.estado === 'completado')
                                    status = 'done';
                                if (temarioRef.estado === 'actual')
                                    status = 'active';
                            }
                            else {
                                if (i === 0 && idx === 0)
                                    status = 'active';
                            }
                            return {
                                id: lec.id,
                                title: lec.titulo,
                                status: status,
                                xp: isBoss ? 100 : lec.contenido?.tipo === 'quiz' ? 60 : lec.contenido?.tipo === 'minijuego' ? 50 : 20,
                                type: isBoss ? "boss" : lec.contenido?.tipo || "lesson",
                                tipoMinijuego: lec.contenido?.tipo_minijuego,
                                datosMinijuego: lec.contenido?.datos_minijuego,
                            };
                        });
                        newChapters.push({
                            id: modId,
                            title: `Módulo ${modId}`,
                            subtitle: data.nivel || "Tema clave",
                            color: color,
                            lessons: chapterLessons
                        });
                    }
                }
                setChapters(newChapters);
            }
            catch (e) {
                console.error(e);
            }
            finally {
                setLoading(false);
            }
        };
        fetchRuta();
    }, [rutaId, reloadKey]);
    useEffect(() => {
        const container = scrollContainerRef.current;
        if (!container)
            return;
        const handleWheel = (e) => {
            // Solo interceptar si hay scroll vertical
            if (e.deltaY !== 0) {
                e.preventDefault();
                container.scrollLeft += e.deltaY;
            }
        };
        container.addEventListener("wheel", handleWheel, { passive: false });
        return () => container.removeEventListener("wheel", handleWheel);
    }, [loading, chapters]);
    if (loading) {
        return (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '100px 0', color: '#64748B', gap: 12 }, children: [_jsx("div", { style: { width: 36, height: 36, border: '3px solid #E2E8F0', borderTopColor: '#2563EB', borderRadius: '50%', animation: 'spin 0.8s linear infinite' } }), _jsx("p", { style: { margin: 0, fontSize: 14, fontWeight: 500 }, children: "Cargando mapa de lecciones..." })] }));
    }
    if (chapters.length === 0) {
        return (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '100px 0', color: '#64748B' }, children: [_jsx("p", { style: { margin: 0 }, children: "No se encontraron lecciones en esta ruta." }), onGoBack && (_jsx("button", { onClick: onGoBack, style: {
                        background: '#0F172A',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: 8,
                        padding: '9px 16px',
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: 'pointer',
                    }, children: "\u2190 Volver al detalle de la ruta" }))] }));
    }
    return (_jsxs("div", { className: "animate-fade-in", style: {
            width: '100%',
            height: '100%',
            display: "flex",
            flexDirection: "column",
            padding: "20px 40px",
        }, children: [_jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, width: "100%", flexShrink: 0, flexWrap: "wrap", gap: 12 }, children: [onGoBack ? (_jsx("button", { onClick: onGoBack, style: {
                            background: "#FFFFFF",
                            border: "1px solid #CBD5E1",
                            color: "#334155",
                            borderRadius: 8,
                            padding: "7px 14px",
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                        }, onMouseEnter: (e) => {
                            e.currentTarget.style.borderColor = "#94A3B8";
                            e.currentTarget.style.color = "#0F172A";
                        }, onMouseLeave: (e) => {
                            e.currentTarget.style.borderColor = "#CBD5E1";
                            e.currentTarget.style.color = "#334155";
                        }, children: "\u2190 Volver al detalle de la ruta" })) : (_jsx("div", {})), _jsxs("div", { style: { textAlign: "center", flex: 1 }, children: [_jsx("h1", { style: {
                                    fontFamily: "'Open Sans', system-ui, sans-serif", fontSize: 24, fontWeight: 700,
                                    color: "#0F172A", margin: "0 0 4px", letterSpacing: "-0.01em",
                                }, children: "Mapa interactivo de lecciones" }), _jsx("p", { style: { fontFamily: "'Open Sans', system-ui, sans-serif", fontSize: 13, color: "#64748B", margin: 0 }, children: "Sigue el camino horizontal para completar tus m\u00F3dulos paso a paso" })] }), _jsx("div", { style: { width: onGoBack ? 180 : 0 } })] }), _jsx("div", { ref: scrollContainerRef, style: {
                    width: "100%",
                    overflowX: "auto",
                    overflowY: "hidden",
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    paddingBottom: 20, /* Espacio para barra de scroll en SO que la muestran */
                }, children: _jsxs("div", { style: {
                        display: "flex",
                        flexDirection: "row",
                        alignItems: "center",
                        width: "max-content",
                        padding: "80px 40px"
                    }, children: [chapters.map((chapter, ci) => {
                            const nodes = chapter.lessons.map((lesson, li) => {
                                const idx = globalIndex++;
                                const offset = OFFSETS[idx % OFFSETS.length];
                                const isLast = li === chapter.lessons.length - 1;
                                return (_jsx(LessonNode, { lesson: lesson, chapterColor: chapter.color, offset: offset, isLast: isLast, onActivate: () => {
                                        const idStr = lesson.id;
                                        if (lesson.type === 'boss' && onOpenBoss)
                                            onOpenBoss(idStr);
                                        else if (lesson.type === 'minijuego' && onOpenMinijuego)
                                            onOpenMinijuego(idStr, lesson.tipoMinijuego, lesson.datosMinijuego, lesson.title);
                                        else if (lesson.type === 'quiz' && onOpenQuiz)
                                            onOpenQuiz(idStr);
                                        else
                                            onOpenLesson(idStr);
                                    } }, lesson.id));
                            });
                            return (_jsxs("div", { style: { display: "flex", flexDirection: "row", alignItems: "center" }, children: [_jsx(ChapterHeader, { chapter: chapter, isFirst: ci === 0 }), _jsx("div", { style: { display: "flex", flexDirection: "row", alignItems: "center" }, children: nodes }), ci < chapters.length - 1 && (_jsx("div", { style: { height: 3, width: 40, background: "#E2E8F0", borderRadius: 4, margin: "0" } }))] }, chapter.id));
                        }), _jsxs("div", { style: {
                                display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
                                marginLeft: 48, padding: "24px 22px", background: "#FFFFFF", borderRadius: 14,
                                border: "1px solid #E2E8F0", minWidth: 230, boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                                gap: 10
                            }, children: [_jsxs("div", { children: [_jsx("p", { style: { fontFamily: "'Open Sans', system-ui, sans-serif", fontSize: 16, fontWeight: 700, color: "#0F172A", margin: "0 0 4px" }, children: "Meta del curso" }), _jsx("p", { style: { fontFamily: "'Open Sans', system-ui, sans-serif", fontSize: 12, color: "#64748B", margin: 0 }, children: "\u00BFQuieres profundizar a\u00FAn m\u00E1s?" })] }), _jsx("button", { onClick: () => { setExpandError(null); setShowExpandModal(true); }, style: {
                                        background: "#EFF6FF",
                                        color: "#1D4ED8",
                                        border: "1px solid #BFDBFE",
                                        borderRadius: 8,
                                        padding: "8px 14px",
                                        fontSize: 12.5,
                                        fontWeight: 600,
                                        cursor: "pointer"
                                    }, children: "+ Agregar m\u00F3dulo con IA" })] })] }) }), showExpandModal && (_jsx("div", { onClick: () => !expanding && setShowExpandModal(false), style: {
                    position: "fixed",
                    inset: 0,
                    backgroundColor: "rgba(15, 23, 42, 0.6)",
                    backdropFilter: "blur(4px)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 9999,
                    padding: 16
                }, children: _jsxs("div", { onClick: (e) => e.stopPropagation(), style: {
                        background: "#FFFFFF",
                        borderRadius: 16,
                        maxWidth: 460,
                        width: "100%",
                        padding: "26px 24px",
                        boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
                        border: "1px solid #E2E8F0",
                        fontFamily: "'Open Sans', system-ui, sans-serif"
                    }, children: [_jsx("h3", { style: { margin: "0 0 8px", fontSize: 18, fontWeight: 700, color: "#0F172A" }, children: "Expandir mapa con un nuevo m\u00F3dulo" }), _jsx("p", { style: { margin: "0 0 16px", fontSize: 13.5, color: "#64748B", lineHeight: 1.5 }, children: "A\u00F1ade 4\u20135 nuevas actividades (teor\u00EDa, minijuego y quiz) al final de este mapa sin repetir lo que ya tienes." }), _jsx("input", { type: "text", placeholder: "Subtema opcional (ej. Patrones avanzados, Testing...)", value: expandEnfoque, onChange: (e) => setExpandEnfoque(e.target.value), disabled: expanding, style: {
                                width: "100%",
                                padding: "10px 14px",
                                borderRadius: 8,
                                border: "1px solid #CBD5E1",
                                fontSize: 14,
                                color: "#0F172A",
                                outline: "none",
                                boxSizing: "border-box",
                                marginBottom: 14
                            } }), expandError && (_jsx("div", { style: { background: "#FEF2F2", border: "1px solid #FECACA", color: "#DC2626", padding: 10, borderRadius: 8, fontSize: 13, marginBottom: 14 }, children: expandError })), _jsxs("div", { style: { display: "flex", justifyContent: "flex-end", gap: 10 }, children: [_jsx("button", { onClick: () => setShowExpandModal(false), disabled: expanding, style: {
                                        background: "#FFFFFF",
                                        border: "1px solid #CBD5E1",
                                        color: "#475569",
                                        borderRadius: 8,
                                        padding: "8px 16px",
                                        fontSize: 13,
                                        fontWeight: 600,
                                        cursor: expanding ? "not-allowed" : "pointer"
                                    }, children: "Cancelar" }), _jsx("button", { onClick: handleExpandFromMap, disabled: expanding, style: {
                                        background: expanding ? "#94A3B8" : "#2563EB",
                                        border: "none",
                                        color: "#FFFFFF",
                                        borderRadius: 8,
                                        padding: "8px 18px",
                                        fontSize: 13,
                                        fontWeight: 600,
                                        cursor: expanding ? "wait" : "pointer"
                                    }, children: expanding ? "Generando..." : "Agregar módulo" })] })] }) }))] }));
}
