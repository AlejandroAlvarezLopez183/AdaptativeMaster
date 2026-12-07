import React, { useEffect, useState } from "react";
import { iaClient, RutaDetalle } from "@adaptativemaster/shared";

interface RutaDetalleViewProps {
  setActive?: (v: string) => void;
  rutaId?: string | null;
  onSelectLeccion?: (id: string) => void;
}

export function RutaDetalleView({ setActive, rutaId, onSelectLeccion }: RutaDetalleViewProps) {
  const [ruta, setRuta] = useState<RutaDetalle | null>(null);
  const [loading, setLoading] = useState(true);

  // Estados para eliminar la ruta
  const [mostrarModalEliminar, setMostrarModalEliminar] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminando, setErrorEliminando] = useState<string | null>(null);

  // Estados para expandir la ruta (+ nuevo módulo con IA)
  const [mostrarModalExpandir, setMostrarModalExpandir] = useState(false);
  const [enfoqueExpandir, setEnfoqueExpandir] = useState("");
  const [expandiendo, setExpandiendo] = useState(false);
  const [errorExpandiendo, setErrorExpandiendo] = useState<string | null>(null);
  const [mensajeExpansion, setMensajeExpansion] = useState<string | null>(null);

  const cargarDetalle = async () => {
    const token = localStorage.getItem("token");
    if (token && rutaId) {
      try {
        const data = await iaClient.getRutaDetalle(rutaId, token);
        setRuta(data);
      } catch (error) {
        console.error("Error al obtener detalle de la ruta", error);
      } finally {
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDetalle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rutaId]);

  const handleExpandirRuta = async () => {
    if (!rutaId || expandiendo) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    setExpandiendo(true);
    setErrorExpandiendo(null);
    try {
      const res = await iaClient.expandirRuta(rutaId, enfoqueExpandir, token);
      await cargarDetalle();
      setMostrarModalExpandir(false);
      setEnfoqueExpandir("");
      setMensajeExpansion(`Se agregó "${res.modulo_titulo}" (+${res.lecciones_agregadas} actividades).`);
      setTimeout(() => setMensajeExpansion(null), 5000);
    } catch (err: any) {
      setErrorExpandiendo(err?.message || "No se pudo generar el nuevo módulo. Inténtalo de nuevo.");
    } finally {
      setExpandiendo(false);
    }
  };

  const handleEliminarRuta = async () => {
    if (!ruta || !rutaId) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    setEliminando(true);
    setErrorEliminando(null);
    try {
      await iaClient.eliminarRuta(rutaId, token);
      if (setActive) {
        setActive('aprendizaje');
      }
    } catch (err: any) {
      console.error("Error al eliminar la ruta:", err);
      setErrorEliminando(err?.message || "No se pudo eliminar la ruta. Inténtalo de nuevo.");
      setEliminando(false);
    }
  };

  if (loading) {
    return (
      <div style={{ maxWidth: '800px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="skeleton-box" style={{ height: 22, width: 150 }} />
        <div className="skeleton-box" style={{ height: 150, width: '100%' }} />
        <div className="skeleton-box" style={{ height: 74, width: '100%' }} />
        <div className="skeleton-box" style={{ height: 74, width: '100%' }} />
        <div className="skeleton-box" style={{ height: 74, width: '100%' }} />
      </div>
    );
  }

  if (!ruta) {
    return (
      <div style={{ textAlign: "center", padding: "60px 0" }}>
        <p style={{ color: "#DC2626", margin: "0 0 12px", fontSize: 15 }}>No se encontró la ruta solicitada.</p>
        <button onClick={() => setActive?.('aprendizaje')} style={{ background: '#0F172A', color: '#FFFFFF', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
          Volver a mis rutas
        </button>
      </div>
    );
  }

  const renderStatusIcon = (estado: string) => {
    if (estado === 'completado') {
      return (
        <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#ECFDF5', border: '1px solid #A7F3D0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
      );
    }
    if (estado === 'actual') {
      return (
        <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#EFF6FF', border: '1px solid #BFDBFE', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563EB' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
        </div>
      );
    }
    return (
      <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94A3B8' }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      </div>
    );
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '800px', width: '100%', margin: '0 auto', fontFamily: "'Open Sans', system-ui, sans-serif" }}>
      
      <button 
        onClick={() => setActive?.('aprendizaje')}
        style={{
          background: 'transparent', border: 'none', color: '#64748B', cursor: 'pointer',
          display: 'flex', alignItems: 'center', gap: 6, marginBottom: 20, padding: 0,
          fontSize: 14, fontWeight: 500
        }}
        onMouseEnter={e => (e.currentTarget.style.color = '#0F172A')}
        onMouseLeave={e => (e.currentTarget.style.color = '#64748B')}
      >
        <span>←</span> Volver a mis rutas
      </button>

      {/* Header Ruta */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: 14,
        padding: '28px 32px',
        marginBottom: 20,
        boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
          <span style={{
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
          }}>
            Ruta personalizada
          </span>

          <button
            type="button"
            onClick={() => setMostrarModalEliminar(true)}
            style={{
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
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = '#FEE2E2';
              e.currentTarget.style.borderColor = '#FCA5A5';
              e.currentTarget.style.color = '#BE123C';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = '#FFF1F2';
              e.currentTarget.style.borderColor = '#FECDD3';
              e.currentTarget.style.color = '#E11D48';
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              <line x1="10" y1="11" x2="10" y2="17" />
              <line x1="14" y1="11" x2="14" y2="17" />
            </svg>
            Eliminar ruta
          </button>
        </div>

        <h1 style={{ fontSize: 24, fontWeight: 700, color: "#0F172A", margin: "0 0 8px", letterSpacing: "-0.01em" }}>
          {ruta.titulo}
        </h1>
        <p style={{ color: "#64748B", margin: 0, fontSize: 14 }}>
          {ruta.objetivo}
        </p>
      </div>

      {/* Meta Cards: Objetivo y Nivel */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginBottom: 24 }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <span style={{ display: 'block', fontSize: 12, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600, marginBottom: 6 }}>
            Nivel asignado
          </span>
          <span style={{ fontSize: 16, color: '#0F172A', fontWeight: 700 }}>
            {ruta.nivel}
          </span>
        </div>
        
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <span style={{ display: 'block', fontSize: 12, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600, marginBottom: 6 }}>
            Total de lecciones
          </span>
          <span style={{ fontSize: 16, color: '#0F172A', fontWeight: 700 }}>
            {ruta.temario?.length || 0} actividades en el plan
          </span>
        </div>
      </div>

      {/* Lista de Temario */}
      <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 14, padding: 28, marginBottom: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
        <h3 style={{ margin: '0 0 16px', fontSize: 16, color: '#0F172A', fontWeight: 700 }}>
          Módulos y lecciones
        </h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {ruta.temario?.map((tema, idx) => (
            <div
              key={tema.id}
              onClick={() => {
                if (tema.estado !== 'bloqueado' && onSelectLeccion) {
                  onSelectLeccion(tema.id);
                  if (setActive) setActive('leccion_duolingo');
                }
              }}
              style={{ 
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
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                {renderStatusIcon(tema.estado)}
                <div>
                  <span style={{ 
                    fontSize: 14, 
                    fontWeight: tema.estado === 'actual' ? 700 : 500, 
                    color: tema.estado === 'actual' ? '#1D4ED8' : '#0F172A',
                    display: 'block'
                  }}>
                    {idx + 1}. {tema.nombre}
                  </span>
                  {tema.modulo_titulo && (
                    <span style={{ fontSize: 11, color: '#64748B', display: 'block', marginTop: 2 }}>
                      {tema.modulo_titulo}{" "}
                      {tema.tipo === 'minijuego'
                        ? '· Minijuego'
                        : tema.tipo === 'quiz'
                        ? '· Quiz del módulo'
                        : tema.tipo === 'boss'
                        ? '· Examen Final'
                        : ''}
                    </span>
                  )}
                </div>
              </div>
              
              {tema.estado === 'actual' && (
                <span style={{ fontSize: 11, fontWeight: 700, color: '#1D4ED8', background: '#DBEAFE', padding: '3px 8px', borderRadius: 12 }}>
                  En curso
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {mensajeExpansion && (
        <div style={{
          background: '#ECFDF5',
          border: '1px solid #A7F3D0',
          color: '#065F46',
          padding: '12px 16px',
          borderRadius: 10,
          marginBottom: 16,
          fontSize: 13.5,
          fontWeight: 600
        }}>
          {mensajeExpansion}
        </div>
      )}

      {/* Acciones principales */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button
          style={{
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
          }}
          onClick={() => {
            const actual = ruta.temario?.find(t => t.estado === 'actual');
            if (actual && onSelectLeccion) {
              onSelectLeccion(actual.id);
              if (setActive) setActive('leccion_duolingo');
            } else {
              if (setActive) setActive('leccion_duolingo');
            }
          }}
          onMouseEnter={e => (e.currentTarget.style.background = '#1E293B')}
          onMouseLeave={e => (e.currentTarget.style.background = '#0F172A')}
        >
          {ruta.progreso_porcentaje === 100 ? 'Repasar mapa de la ruta' : 'Continuar con la lección actual'}
        </button>

        <button
          style={{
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
          }}
          onClick={() => { setErrorExpandiendo(null); setMostrarModalExpandir(true); }}
          onMouseEnter={e => { e.currentTarget.style.background = '#DBEAFE'; }}
          onMouseLeave={e => { e.currentTarget.style.background = '#EFF6FF'; }}
        >
          <span>+</span> Profundizar / Agregar módulo
        </button>
      </div>

      {/* Modal Expandir Ruta con IA */}
      {mostrarModalExpandir && (
        <div
          onClick={() => !expandiendo && setMostrarModalExpandir(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 16
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#FFFFFF',
              borderRadius: 16,
              maxWidth: 480,
              width: '100%',
              padding: '28px 24px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid #E2E8F0'
            }}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 700, color: '#0F172A' }}>
              Agregar nuevo módulo con IA
            </h3>
            <p style={{ margin: '0 0 18px', fontSize: 13.5, color: '#64748B', lineHeight: 1.5 }}>
              La IA analizará tu temario actual de <strong>{ruta.titulo}</strong> y añadirá un nuevo módulo de 4–5 actividades sin repetir temas.
            </p>

            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
              Subtema o enfoque específico (opcional)
            </label>
            <input
              type="text"
              placeholder="Ej. Seguridad y autenticación, Despliegue en producción..."
              value={enfoqueExpandir}
              onChange={(e) => setEnfoqueExpandir(e.target.value)}
              disabled={expandiendo}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: 8,
                border: '1px solid #CBD5E1',
                fontSize: 14,
                color: '#0F172A',
                outline: 'none',
                boxSizing: 'border-box',
                marginBottom: 8
              }}
            />
            <p style={{ margin: '0 0 16px', fontSize: 12, color: '#94A3B8' }}>
              Si lo dejas vacío, la IA diseñará automáticamente el siguiente nivel lógico.
            </p>

            {errorExpandiendo && (
              <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', padding: 10, borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
                {errorExpandiendo}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                onClick={() => setMostrarModalExpandir(false)}
                disabled={expandiendo}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  color: '#475569',
                  borderRadius: 8,
                  padding: '9px 16px',
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: expandiendo ? 'not-allowed' : 'pointer'
                }}
              >
                Cancelar
              </button>
              <button
                onClick={handleExpandirRuta}
                disabled={expandiendo}
                style={{
                  background: expandiendo ? '#94A3B8' : '#2563EB',
                  border: 'none',
                  color: '#FFFFFF',
                  borderRadius: 8,
                  padding: '9px 18px',
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: expandiendo ? 'wait' : 'pointer'
                }}
              >
                {expandiendo ? 'Generando módulo...' : 'Generar módulo'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Confirmación de Eliminación */}
      {mostrarModalEliminar && (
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
              Estás a punto de eliminar <strong style={{ color: '#0F172A' }}>"{ruta.titulo}"</strong>. 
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
                  setMostrarModalEliminar(false);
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
