import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { auth } from '@adaptativemaster/shared';
function Toggle({ label, desc, checked, onChange }) {
    return (_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, padding: '16px 0', borderBottom: '1px solid #F1F5F9' }, children: [_jsxs("div", { children: [_jsx("div", { style: { color: '#0F172A', fontSize: '14px', fontWeight: 600 }, children: label }), _jsx("div", { style: { color: '#64748B', fontSize: '13px', marginTop: '2px' }, children: desc })] }), _jsx("button", { type: "button", role: "switch", "aria-checked": checked, onClick: () => onChange(!checked), style: {
                    width: '44px', height: '24px', borderRadius: '12px', border: 'none', padding: 0,
                    background: checked ? '#2563EB' : '#CBD5E1',
                    cursor: 'pointer', position: 'relative', transition: 'background 0.2s ease',
                    flexShrink: 0
                }, children: _jsx("span", { style: {
                        width: '20px', height: '20px', borderRadius: '50%', background: '#FFFFFF',
                        position: 'absolute', top: '2px', left: checked ? '22px' : '2px',
                        transition: 'left 0.2s ease', boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
                        display: 'block'
                    } }) })] }));
}
export function ConfigNotificaciones({ user, onBack, onUpdateUser }) {
    const prefs = user?.preferencias || {};
    const [emailAlerts, setEmailAlerts] = useState(prefs.emailAlerts ?? true);
    const [pushAlerts, setPushAlerts] = useState(prefs.pushAlerts ?? true);
    const [weeklyReport, setWeeklyReport] = useState(prefs.weeklyReport ?? false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const handleSave = async () => {
        setLoading(true);
        setError('');
        setSuccess(false);
        try {
            const token = localStorage.getItem('token');
            if (!token)
                throw new Error("No autenticado");
            const newPreferencias = {
                ...prefs,
                emailAlerts,
                pushAlerts,
                weeklyReport
            };
            const updatedUser = await auth.updatePerfil({ preferencias: newPreferencias }, token);
            if (onUpdateUser)
                onUpdateUser(updatedUser);
            setSuccess(true);
            setTimeout(() => setSuccess(false), 3000);
        }
        catch (err) {
            setError(err.message || 'Error al actualizar');
        }
        finally {
            setLoading(false);
        }
    };
    return (_jsxs("div", { className: "animate-fade-in", style: { display: 'flex', flexDirection: 'column', gap: '20px' }, children: [_jsx("button", { onClick: onBack, style: {
                    background: 'transparent', border: 'none', color: '#64748B', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', padding: 0,
                    width: 'fit-content', fontWeight: 500
                }, children: "\u2190 Volver a Configuraci\u00F3n" }), _jsxs("div", { style: {
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '12px',
                    padding: '32px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '24px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                }, children: [_jsxs("div", { children: [_jsx("h2", { style: { margin: '0 0 4px', color: '#0F172A', fontSize: '18px', fontWeight: 700 }, children: "Notificaciones" }), _jsx("p", { style: { margin: 0, color: '#64748B', fontSize: '14px' }, children: "Elige qu\u00E9 recordatorios y avisos deseas recibir." })] }), _jsxs("div", { style: { display: 'flex', flexDirection: 'column' }, children: [_jsx(Toggle, { label: "Recordatorios de racha por correo", desc: "Avisos diarios si est\u00E1s por perder tu racha de estudio.", checked: emailAlerts, onChange: setEmailAlerts }), _jsx(Toggle, { label: "Notificaciones de nuevas actividades", desc: "Avisos sobre retos y nuevas lecciones recomendadas.", checked: pushAlerts, onChange: setPushAlerts }), _jsx(Toggle, { label: "Reporte de progreso semanal", desc: "Un resumen de tus avances y habilidades dominadas los domingos.", checked: weeklyReport, onChange: setWeeklyReport })] }), error && _jsx("div", { style: { color: '#DC2626', fontSize: '13px', background: '#FEF2F2', padding: 10, borderRadius: 6 }, children: error }), success && _jsx("div", { style: { color: '#047857', fontSize: '13px', background: '#ECFDF5', padding: 10, borderRadius: 6 }, children: "\u00A1Preferencias guardadas!" }), _jsx("button", { onClick: handleSave, disabled: loading, style: {
                            background: '#0F172A',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '8px',
                            padding: '10px 20px',
                            fontSize: '14px',
                            fontWeight: 600,
                            cursor: loading ? 'wait' : 'pointer',
                            alignSelf: 'flex-start',
                            opacity: loading ? 0.7 : 1,
                            transition: 'all 0.15s ease'
                        }, onMouseEnter: e => (e.currentTarget.style.background = '#1E293B'), onMouseLeave: e => (e.currentTarget.style.background = '#0F172A'), children: loading ? 'Guardando...' : 'Guardar cambios' })] })] }));
}
