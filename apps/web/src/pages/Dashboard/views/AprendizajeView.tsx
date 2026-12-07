import React, { useEffect, useState } from "react";
import { iaClient, RutasResponse } from "@adaptativemaster/shared";

interface AprendizajeViewProps {
  setActive?: (v: string) => void;
  onSelectRuta?: (id: string) => void;
}

export function AprendizajeView({ setActive, onSelectRuta }: AprendizajeViewProps) {
  const [tab, setTab] = useState<"en_curso" | "completado">("en_curso");
  const [rutas, setRutas] = useState<RutasResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Estados para eliminación de ruta
  const [rutaAEliminar, setRutaAEliminar] = useState<any | null>(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminando, setErrorEliminando] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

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
      } catch (error: any) {
        console.error("Error fetching rutas", error);
        setFetchError(error?.message || "No se pudieron cargar tus rutas de aprendizaje.");
      } finally {
        setLoading(false);
      }
    };
    fetchRutas();
  }, []);

  const handleEliminarRuta = async () => {
    if (!rutaAEliminar) return;
    const token = localStorage.getItem('token');
    if (!token) return;

    setEliminando(true);
    setErrorEliminando(null);
    try {
      await iaClient.eliminarRuta(rutaAEliminar.id, token);
      
      setRutas(prev => {
        if (!prev) return prev;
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
    } catch (err: any) {
      console.error("Error al eliminar la ruta:", err);
      setErrorEliminando(err?.message || "No se pudo eliminar la ruta. Inténtalo de nuevo.");
    } finally {
      setEliminando(false);
    }
  };

  const tabs = [
    { id: "en_curso", label: "En curso" },
    { id: "completado", label: "Completadas" },
  ] as const;

  const rutasA_Mostrar = rutas?.[tab] || [];

  return (
    <div className="animate-fade-in" style={{ maxWidth: '960px', width: '100%', margin: '0 auto', fontFamily: "'Open Sans', system-ui, sans-serif" }}>
      
      <div style={{ marginBottom: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: "#0F172A", margin: "0 0 6px", letterSpacing: "-0.01em" }}>
            Mi aprendizaje
          </h1>
          <p style={{ margin: 0, color: "#64748B", fontSize: 14 }}>
            Organiza y retoma tus rutas de estudio activas, finalizadas o archivadas.
          </p>
        </div>

        <button
          onClick={() => { if (setActive) setActive('nueva_ruta_wizard'); }}
          style={{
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
          }}
          onMouseEnter={e => (e.currentTarget.style.background = '#1E293B')}
          onMouseLeave={e => (e.currentTarget.style.background = '#0F172A')}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Nueva ruta personalizada
        </button>
      </div>

      {/* Pestañas (Segmented Tabs) */}
      <div style={{
        display: 'inline-flex',
        background: '#F1F5F9',
        padding: 4,
        borderRadius: 8,
        gap: 4,
        marginBottom: 24,
        border: '1px solid #E2E8F0'
      }}>
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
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
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {fetchError && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', padding: '12px 16px', borderRadius: 10, marginBottom: 16, fontSize: 13.5 }}>
          {fetchError}
        </div>
      )}

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
          <div className="skeleton-box" style={{ height: 210 }} />
          <div className="skeleton-box" style={{ height: 210 }} />
          <div className="skeleton-box" style={{ height: 210 }} />
        </div>
      ) : (
        <div key={tab} className="tab-fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
          
          {/* Tarjetas de cursos */}
          {rutasA_Mostrar.map((curso, idx) => (
            <div key={curso.id} className="view-enter" style={{ 
              background: '#FFFFFF', 
              border: '1px solid #E2E8F0', 
              borderRadius: 12, 
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
              transition: 'all 0.2s ease',
              animationDelay: `${Math.min(idx * 30, 150)}ms`,
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = '#CBD5E1';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = '#E2E8F0';
              e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.03)';
            }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
                  <div style={{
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
                  }}>
                    {curso.icono || (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                      </svg>
                    )}
                  </div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0F172A', lineHeight: 1.3 }}>
                    {curso.titulo}
                  </h3>
                </div>

                <button
                  type="button"
                  title="Eliminar ruta"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRutaAEliminar(curso);
                  }}
                  style={{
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
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.color = '#DC2626';
                    e.currentTarget.style.background = '#FEE2E2';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.color = '#94A3B8';
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    <line x1="10" y1="11" x2="10" y2="17" />
                    <line x1="14" y1="11" x2="14" y2="17" />
                  </svg>
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8, marginTop: 'auto' }}>
                <span style={{ fontSize: 13, color: '#64748B' }}>
                  {curso.lecciones_completadas}/{curso.lecciones_totales} lecciones
                </span>
                <span style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>
                  {curso.progreso_porcentaje}%
                </span>
              </div>
              
              <div style={{ width: '100%', height: 6, background: '#F1F5F9', borderRadius: 3, overflow: 'hidden', marginBottom: 20 }}>
                <div style={{ width: `${curso.progreso_porcentaje}%`, height: '100%', background: '#2563EB', borderRadius: 3 }} />
              </div>

              <button style={{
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
              }}
              onClick={() => {
                if (onSelectRuta) onSelectRuta(curso.id);
                if (setActive) setActive('ruta_detalle');
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = '#0F172A';
                e.currentTarget.style.color = '#FFFFFF';
                e.currentTarget.style.borderColor = '#0F172A';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = '#F8FAFC';
                e.currentTarget.style.color = '#0F172A';
                e.currentTarget.style.borderColor = '#E2E8F0';
              }}
              >
                Continuar ruta
              </button>
            </div>
          ))}

          {/* Tarjeta para crear nueva ruta */}
          <div style={{ 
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
          }}
          onClick={() => { if (setActive) setActive('nueva_ruta_wizard'); }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = '#2563EB';
            e.currentTarget.style.background = '#F8FAFC';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = '#CBD5E1';
            e.currentTarget.style.background = '#FFFFFF';
          }}
          >
            <div style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: '#EFF6FF',
              color: '#2563EB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#0F172A' }}>Crear nueva ruta</h3>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748B', textAlign: 'center' }}>
              Personalizada con Tutor IA
            </p>
          </div>

        </div>
      )}

      {!loading && rutasA_Mostrar.length === 0 && (
        <div style={{
          padding: '48px 24px',
          textAlign: 'center',
          color: '#64748B',
          background: '#FFFFFF',
          borderRadius: 12,
          border: '1px solid #E2E8F0',
          marginTop: 16
        }}>
          <p style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 600, color: '#0F172A' }}>
            No tienes rutas en esta pestaña
          </p>
          <p style={{ margin: 0, fontSize: 13 }}>
            Crea una nueva ruta o explora tus cursos en las otras categorías.
          </p>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div style={{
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
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          {toastMsg}
        </div>
      )}

      {/* Modal Confirmación de Eliminación */}
      {rutaAEliminar && (
        <div style={{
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
        }}>
          <div style={{
            background: '#FFFFFF',
            borderRadius: 16,
            maxWidth: 440,
            width: '100%',
            padding: '28px 24px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            border: '1px solid #E2E8F0',
            textAlign: 'center',
            animation: 'scaleIn 0.15s ease-out'
          }}>
            <div style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: '#FEE2E2',
              color: '#DC2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px'
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </div>

            <h3 style={{ fontSize: 18, fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }}>
              ¿Eliminar esta ruta de aprendizaje?
            </h3>
            <p style={{ fontSize: 14, color: '#64748B', lineHeight: 1.5, margin: '0 0 20px' }}>
              Estás a punto de eliminar <strong style={{ color: '#0F172A' }}>"{rutaAEliminar.titulo}"</strong>. 
              Se borrarán todas sus lecciones y el progreso que llevas en ella. Esta acción no se puede deshacer.
            </p>

            {errorEliminando && (
              <div style={{
                background: '#FEF2F2',
                border: '1px solid #FCA5A5',
                borderRadius: 8,
                color: '#B91C1C',
                padding: '10px 14px',
                fontSize: 13,
                marginBottom: 16,
                textAlign: 'left'
              }}>
                {errorEliminando}
              </div>
            )}

            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button
                disabled={eliminando}
                onClick={() => {
                  setRutaAEliminar(null);
                  setErrorEliminando(null);
                }}
                style={{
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
                }}
                onMouseEnter={e => !eliminando && (e.currentTarget.style.background = '#F8FAFC')}
                onMouseLeave={e => !eliminando && (e.currentTarget.style.background = '#FFFFFF')}
              >
                Cancelar
              </button>
              <button
                disabled={eliminando}
                onClick={handleEliminarRuta}
                style={{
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
                }}
                onMouseEnter={e => !eliminando && (e.currentTarget.style.background = '#B91C1C')}
                onMouseLeave={e => !eliminando && (e.currentTarget.style.background = '#DC2626')}
              >
                {eliminando ? (
                  <>
                    <svg style={{ animation: 'spin 1s linear infinite' }} width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" strokeDasharray="30" strokeLinecap="round" opacity="0.3" />
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" strokeDasharray="30 60" strokeLinecap="round" />
                    </svg>
                    Eliminando...
                  </>
                ) : (
                  'Sí, eliminar'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
