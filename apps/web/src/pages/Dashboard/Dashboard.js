import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { auth } from '@adaptativemaster/shared';
// Componentes modulares
import { Sidebar } from './components/Sidebar';
import { AyudaView } from './views/AyudaView';
import { InicioView } from './views/InicioView';
import { ConfigView } from './views/ConfigView';
import { PerfilView } from './views/PerfilView';
import { ProgresoView } from './views/ProgresoView';
import { AprendizajeView } from './views/AprendizajeView';
import { RutaDetalleView } from './views/RutaDetalleView';
import { SocialView } from './views/SocialView';
import { TutorView } from './views/TutorView';
import { LeccionDuolingoView } from './views/LeccionDuolingoView';
import { LeccionContenidoView } from './views/LeccionContenidoView';
import { NuevaRutaWizard } from './views/NuevaRutaWizard';
import { ExamenView } from './views/ExamenView';
import { MinijuegoView } from './views/MinijuegoView';
function parseDashboardLocation(pathname, search) {
    const params = new URLSearchParams(search);
    const queryRuta = params.get('ruta');
    const queryLeccion = params.get('leccion');
    const fromView = params.get('from');
    const sub = pathname.replace(/^\/dashboard\/?/, '').replace(/\/+$/, '');
    if (!sub || sub === 'inicio') {
        return { active: 'inicio', rutaId: queryRuta, leccionId: queryLeccion, fromView };
    }
    const parts = sub.split('/');
    if (parts[0] === 'nueva-ruta') {
        return { active: 'nueva_ruta_wizard', rutaId: null, leccionId: null, fromView };
    }
    if (parts[0] === 'rutas' && parts[1]) {
        if (parts[2] === 'mapa') {
            return { active: 'leccion_duolingo', rutaId: parts[1], leccionId: queryLeccion, fromView };
        }
        return { active: 'ruta_detalle', rutaId: parts[1], leccionId: queryLeccion, fromView };
    }
    if (parts[0] === 'lecciones' && parts[1]) {
        if (parts[2] === 'examen') {
            return { active: 'examen', rutaId: queryRuta, leccionId: parts[1], fromView };
        }
        if (parts[2] === 'minijuego') {
            return { active: 'minijuego', rutaId: queryRuta, leccionId: parts[1], fromView };
        }
        return { active: 'leccion_contenido', rutaId: queryRuta, leccionId: parts[1], fromView };
    }
    const knownSimple = new Set(['aprendizaje', 'social', 'tutor', 'progreso', 'config', 'ayuda', 'perfil']);
    if (knownSimple.has(parts[0])) {
        return { active: parts[0], rutaId: queryRuta, leccionId: queryLeccion, fromView };
    }
    return { active: 'inicio', rutaId: queryRuta, leccionId: queryLeccion, fromView };
}
function buildDashboardUrl(view, opts) {
    const rutaId = opts?.rutaId || null;
    const leccionId = opts?.leccionId || null;
    const fromView = opts?.fromView || null;
    const qs = (entries) => {
        const p = new URLSearchParams();
        Object.entries(entries).forEach(([k, v]) => {
            if (v)
                p.set(k, v);
        });
        const str = p.toString();
        return str ? `?${str}` : '';
    };
    switch (view) {
        case 'inicio':
            return '/dashboard/inicio';
        case 'aprendizaje':
            return '/dashboard/aprendizaje';
        case 'nueva_ruta_wizard':
            return '/dashboard/nueva-ruta';
        case 'ruta_detalle':
            return rutaId ? `/dashboard/rutas/${rutaId}` : '/dashboard/aprendizaje';
        case 'leccion_duolingo':
            return rutaId
                ? `/dashboard/rutas/${rutaId}/mapa${qs({ leccion: leccionId })}`
                : '/dashboard/aprendizaje';
        case 'leccion_contenido':
            return leccionId
                ? `/dashboard/lecciones/${leccionId}${qs({ ruta: rutaId })}`
                : '/dashboard/aprendizaje';
        case 'examen':
            return leccionId
                ? `/dashboard/lecciones/${leccionId}/examen${qs({ ruta: rutaId })}`
                : '/dashboard/aprendizaje';
        case 'minijuego':
            return leccionId
                ? `/dashboard/lecciones/${leccionId}/minijuego${qs({ ruta: rutaId })}`
                : '/dashboard/aprendizaje';
        case 'tutor':
            return `/dashboard/tutor${qs({ ruta: rutaId, leccion: leccionId, from: fromView })}`;
        case 'social':
        case 'progreso':
        case 'config':
        case 'ayuda':
        case 'perfil':
            return `/dashboard/${view}`;
        default:
            return '/dashboard/inicio';
    }
}
export default function Dashboard() {
    const navigate = useNavigate();
    const location = useLocation();
    const parsed = parseDashboardLocation(location.pathname, location.search);
    const active = parsed.active;
    const selectedRutaId = parsed.rutaId;
    const selectedLeccionId = parsed.leccionId;
    const fromView = parsed.fromView;
    // Refs para soportar llamadas síncronas consecutivas (ej. onSelectRuta(id); setActive('ruta_detalle'))
    const latestRutaIdRef = useRef(selectedRutaId);
    const latestLeccionIdRef = useRef(selectedLeccionId);
    latestRutaIdRef.current = selectedRutaId;
    latestLeccionIdRef.current = selectedLeccionId;
    const [selectedMinijuego, setSelectedMinijuego] = useState(null);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 900);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const mainRef = useRef(null);
    // Reiniciar scroll del contenedor principal suavemente al cambiar de vista
    useEffect(() => {
        if (mainRef.current) {
            mainRef.current.scrollTo({ top: 0, behavior: 'auto' });
        }
    }, [location.pathname]);
    const deepViews = new Set([
        'ruta_detalle',
        'nueva_ruta_wizard',
        'leccion_duolingo',
        'leccion_contenido',
        'examen',
        'minijuego',
    ]);
    const viewAnimClass = deepViews.has(active) ? 'slide-in-right' : 'view-enter';
    useEffect(() => {
        const onResize = () => {
            const mobile = window.innerWidth < 900;
            setIsMobile(mobile);
            if (!mobile)
                setMobileMenuOpen(false);
        };
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);
    const handleSelectRuta = (id) => {
        latestRutaIdRef.current = id;
    };
    const handleSelectLeccion = (id) => {
        latestLeccionIdRef.current = id;
    };
    const goToView = (nextView, override) => {
        const nextRuta = override && 'rutaId' in override ? override.rutaId : latestRutaIdRef.current;
        const nextLeccion = override && 'leccionId' in override ? override.leccionId : latestLeccionIdRef.current;
        const nextFrom = override?.fromView ?? null;
        const url = buildDashboardUrl(nextView, { rutaId: nextRuta, leccionId: nextLeccion, fromView: nextFrom });
        navigate(url, { replace: Boolean(override?.replace) });
    };
    useEffect(() => {
        const fetchUser = async () => {
            const token = localStorage.getItem('token');
            if (!token) {
                navigate('/login');
                return;
            }
            try {
                const userData = await auth.getMe(token);
                setUser(userData);
            }
            catch (error) {
                console.error("Error fetching user data:", error);
                localStorage.removeItem('token');
                navigate('/login');
            }
            finally {
                setLoading(false);
            }
        };
        fetchUser();
        // Sincronizar usuario si otra pestaña del mismo navegador cambia de sesión
        const handleStorageChange = (e) => {
            if (e.key === 'token') {
                if (!e.newValue) {
                    navigate('/login');
                }
                else {
                    auth.getMe(e.newValue)
                        .then((newUser) => setUser(newUser))
                        .catch(() => navigate('/login'));
                }
            }
        };
        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
        // Ejecutar solo al montar Dashboard para evitar re-fetches de /usuarios/me al cambiar de vista interna
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const handleLogout = () => {
        localStorage.removeItem('token');
        navigate('/');
    };
    if (loading) {
        return (_jsxs("div", { className: "dashboard-root", style: {
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#F8FAFC',
                color: '#0F172A',
                fontFamily: "'Open Sans', system-ui, sans-serif"
            }, children: [_jsx("div", { style: {
                        width: 44,
                        height: 44,
                        border: '3px solid #E2E8F0',
                        borderTopColor: '#2563EB',
                        borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite',
                        marginBottom: 16
                    } }), _jsx("style", { children: `@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }` }), _jsx("p", { style: { margin: 0, fontSize: 15, fontWeight: 600, color: '#0F172A' }, children: "Cargando tu entorno de estudio..." }), _jsx("p", { style: { margin: '6px 0 0', fontSize: 13, color: '#64748B' }, children: "Un momento, estamos preparando tus rutas personalizadas." })] }));
    }
    // Nombre de sección para el topbar breadcrumb
    const sectionTitles = {
        inicio: 'Inicio',
        aprendizaje: 'Mi aprendizaje',
        social: 'Aprender con otros',
        tutor: 'Tutor IA',
        progreso: 'Mi progreso',
        config: 'Configuración',
        ayuda: 'Centro de ayuda',
        perfil: 'Perfil del estudiante',
        ruta_detalle: 'Detalle de la ruta',
        nueva_ruta_wizard: 'Nueva ruta adaptativa',
        leccion_duolingo: 'Mapa de lecciones',
        leccion_contenido: 'Contenido de la lección',
        examen: 'Evaluación',
        minijuego: 'Práctica interactiva'
    };
    // Construir breadcrumbs clicables según jerarquía actual
    const breadcrumbs = [
        { label: 'Panel', onClick: () => goToView('inicio') },
    ];
    if (active === 'ruta_detalle' ||
        active === 'nueva_ruta_wizard' ||
        active === 'leccion_duolingo' ||
        active === 'leccion_contenido' ||
        active === 'examen' ||
        active === 'minijuego') {
        breadcrumbs.push({ label: 'Mi aprendizaje', onClick: () => goToView('aprendizaje') });
    }
    if (selectedRutaId &&
        (active === 'leccion_duolingo' ||
            active === 'leccion_contenido' ||
            active === 'examen' ||
            active === 'minijuego')) {
        breadcrumbs.push({ label: 'Detalle de la ruta', onClick: () => goToView('ruta_detalle') });
    }
    if (selectedRutaId &&
        (active === 'leccion_contenido' || active === 'examen' || active === 'minijuego')) {
        breadcrumbs.push({ label: 'Mapa de lecciones', onClick: () => goToView('leccion_duolingo') });
    }
    breadcrumbs.push({ label: sectionTitles[active] || 'Dashboard' });
    return (_jsxs("div", { className: "dashboard-root", style: {
            height: "100vh",
            overflow: "hidden",
            background: "#F8FAFC",
            display: "flex",
            color: "#0F172A",
            fontFamily: "'Open Sans', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        }, children: [!isMobile ? (_jsx(Sidebar, { active: active, setActive: (id) => goToView(id), user: user, onLogout: handleLogout })) : mobileMenuOpen ? (_jsx("div", { className: "modal-backdrop-in", onClick: () => setMobileMenuOpen(false), style: {
                    position: "fixed",
                    inset: 0,
                    zIndex: 1000,
                    background: "rgba(15, 23, 42, 0.45)",
                    display: "flex",
                }, children: _jsx("div", { className: "drawer-in-left", onClick: (e) => e.stopPropagation(), style: { height: "100%" }, children: _jsx(Sidebar, { active: active, setActive: (id) => {
                            setMobileMenuOpen(false);
                            goToView(id);
                        }, user: user, onLogout: handleLogout }) }) })) : null, _jsxs("div", { style: { flex: 1, display: "flex", flexDirection: "column", height: "100%", overflow: "hidden", minWidth: 0 }, children: [_jsxs("header", { style: {
                            minHeight: 56,
                            background: "#FFFFFF",
                            borderBottom: "1px solid #E2E8F0",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: isMobile ? "10px 16px" : "8px 32px",
                            flexShrink: 0,
                            gap: 12,
                            flexWrap: "wrap",
                        }, children: [_jsxs("div", { style: { display: "flex", alignItems: "center", gap: 10, minWidth: 0 }, children: [isMobile && (_jsx("button", { type: "button", onClick: () => setMobileMenuOpen(true), "aria-label": "Abrir men\u00FA de navegaci\u00F3n", style: {
                                            background: "#F8FAFC",
                                            border: "1px solid #CBD5E1",
                                            borderRadius: 8,
                                            padding: "6px 8px",
                                            cursor: "pointer",
                                            display: "inline-flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            color: "#0F172A",
                                            flexShrink: 0,
                                        }, children: _jsxs("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("line", { x1: "3", y1: "6", x2: "21", y2: "6" }), _jsx("line", { x1: "3", y1: "12", x2: "21", y2: "12" }), _jsx("line", { x1: "3", y1: "18", x2: "21", y2: "18" })] }) })), _jsx("nav", { "aria-label": "Breadcrumb", style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }, children: breadcrumbs.map((crumb, idx) => {
                                            const isLast = idx === breadcrumbs.length - 1;
                                            return (_jsxs(React.Fragment, { children: [idx > 0 && _jsx("span", { style: { fontSize: 12, color: "#CBD5E1" }, children: "/" }), isLast || !crumb.onClick ? (_jsx("span", { style: { fontSize: 13, color: "#0F172A", fontWeight: 600 }, children: crumb.label })) : (_jsx("button", { type: "button", onClick: crumb.onClick, style: {
                                                            background: "transparent",
                                                            border: "none",
                                                            padding: 0,
                                                            fontSize: 13,
                                                            color: "#64748B",
                                                            fontWeight: 500,
                                                            cursor: "pointer",
                                                        }, onMouseEnter: (e) => (e.currentTarget.style.color = "#2563EB"), onMouseLeave: (e) => (e.currentTarget.style.color = "#64748B"), children: crumb.label }))] }, `${crumb.label}-${idx}`));
                                        }) })] }), _jsx("div", { style: { display: "flex", alignItems: "center", gap: 16, flexShrink: 0 }, children: _jsxs("span", { style: {
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: 6,
                                        fontSize: 12,
                                        fontWeight: 500,
                                        color: "#047857",
                                        background: "#ECFDF5",
                                        border: "1px solid #A7F3D0",
                                        padding: "4px 10px",
                                        borderRadius: 16
                                    }, children: [_jsx("span", { style: { width: 6, height: 6, borderRadius: "50%", background: "#10B981" } }), "Sesi\u00F3n activa"] }) })] }), _jsx("main", { ref: mainRef, style: { flex: 1, padding: isMobile ? "18px 16px" : "32px 40px", overflowY: "auto", overflowX: "hidden", background: "#F8FAFC" }, children: _jsx("div", { className: viewAnimClass, style: { minHeight: "100%" }, children: active === "ayuda" ? (_jsx(AyudaView, {})) : active === "config" ? (_jsx(ConfigView, { onLogout: handleLogout, user: user, onUpdateUser: setUser })) : active === "perfil" ? (_jsx(PerfilView, { user: user, onUpdateUser: setUser })) : active === "progreso" ? (_jsx(ProgresoView, {})) : active === "social" ? (_jsx(SocialView, { user: user })) : active === "leccion_duolingo" ? (_jsx(LeccionDuolingoView, { rutaId: selectedRutaId, leccionId: selectedLeccionId, onGoBack: () => goToView("ruta_detalle"), onOpenLesson: (id) => {
                                    handleSelectLeccion(id);
                                    goToView("leccion_contenido", { leccionId: id });
                                }, onOpenQuiz: (id) => {
                                    handleSelectLeccion(id);
                                    goToView("examen", { leccionId: id });
                                }, onOpenBoss: (id) => {
                                    handleSelectLeccion(id);
                                    goToView("examen", { leccionId: id });
                                }, onOpenMinijuego: (id, tipo, datos, titulo) => {
                                    handleSelectLeccion(id);
                                    setSelectedMinijuego({ tipo, datos, titulo });
                                    goToView("minijuego", { leccionId: id });
                                } })) : active === "examen" ? (_jsx(ExamenView, { leccionId: selectedLeccionId, onBack: () => goToView("leccion_duolingo"), onComplete: () => goToView("leccion_duolingo") })) : active === "minijuego" ? (_jsx(MinijuegoView, { leccionId: selectedLeccionId, onBack: () => goToView("leccion_duolingo"), onComplete: () => goToView("leccion_duolingo"), tipoMinijuego: selectedMinijuego?.tipo, datosMinijuego: selectedMinijuego?.datos, titulo: selectedMinijuego?.titulo })) : active === "leccion_contenido" ? (_jsx(LeccionContenidoView, { leccionId: selectedLeccionId, onGoBack: () => goToView("leccion_duolingo"), onOpenTutor: () => goToView("tutor", { fromView: "leccion_contenido" }), onComplete: () => goToView("leccion_duolingo") })) : active === "tutor" ? (_jsx(TutorView, { setActive: (v) => goToView(v), rutaId: selectedRutaId, leccionId: selectedLeccionId, onSelectRuta: handleSelectRuta, onSelectLeccion: handleSelectLeccion, onBackToLesson: fromView === "leccion_contenido" && selectedLeccionId
                                    ? () => goToView("leccion_contenido", { rutaId: selectedRutaId, leccionId: selectedLeccionId })
                                    : undefined })) : active === "ruta_detalle" ? (_jsx(RutaDetalleView, { setActive: (v) => goToView(v), rutaId: selectedRutaId, onSelectLeccion: handleSelectLeccion })) : active === "aprendizaje" ? (_jsx(AprendizajeView, { setActive: (v) => goToView(v), onSelectRuta: handleSelectRuta })) : active === "nueva_ruta_wizard" ? (_jsx(NuevaRutaWizard, { onCancel: () => goToView("aprendizaje"), onComplete: () => goToView("aprendizaje") })) : active === "inicio" ? (_jsx(InicioView, { user: user, setActive: (v) => goToView(v), onSelectRuta: handleSelectRuta })) : (_jsx("div", { className: "animate-fade-in", style: { flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "80px 0" }, children: _jsxs("div", { style: { textAlign: "center", maxWidth: 400, background: "#FFFFFF", padding: 32, borderRadius: 12, border: "1px solid #E2E8F0" }, children: [_jsx("p", { style: { color: "#0F172A", fontSize: 16, fontWeight: 600, margin: "0 0 6px" }, children: "Secci\u00F3n en desarrollo" }), _jsxs("p", { style: { color: "#64748B", fontSize: 14, margin: 0 }, children: ["El contenido para ", _jsx("strong", { style: { color: "#2563EB" }, children: sectionTitles[active] || active }), " estar\u00E1 disponible pr\u00F3ximamente."] })] }) })) }, location.pathname) })] })] }));
}
