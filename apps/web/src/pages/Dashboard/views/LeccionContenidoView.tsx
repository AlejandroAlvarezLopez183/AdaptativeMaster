import React, { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { iaClient, progresoClient } from "@adaptativemaster/shared";

interface LeccionContenidoViewProps {
  leccionId: string | null;
  onGoBack: () => void;
  onOpenTutor: () => void;
  onComplete: () => void;
}

export function LeccionContenidoView({ 
  leccionId, 
  onGoBack, 
  onOpenTutor,
  onComplete 
}: LeccionContenidoViewProps) {
  const [lesson, setLesson] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [cambiandoVideo, setCambiandoVideo] = useState(false);
  const [videoNotice, setVideoNotice] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);

  const handleCambiarVideo = async () => {
    if (!leccionId || cambiandoVideo) return;
    const token = localStorage.getItem("token");
    if (!token) return;
    setCambiandoVideo(true);
    setVideoNotice(null);
    try {
      const updated = await iaClient.cambiarVideoLeccion(leccionId, token);
      setLesson(updated);
    } catch (err: any) {
      setVideoNotice(err?.message || "No se encontró otro video alternativo en este momento.");
    } finally {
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
        if (cancelled) return;
        setLesson(data);

        // Si no tiene contenido teórico, llamar a generar (teoría + video en paralelo en backend)
        if (!data.contenido?.teoria) {
          setIsGenerating(true);
          try {
            const updated = await iaClient.generarContenidoLeccion(leccionId, token);
            if (!cancelled) setLesson(updated);
          } catch (genError: any) {
            console.error("Error generando contenido de lección:", genError);
            if (!cancelled) {
              setErrorMsg(
                genError?.message ||
                  "La IA tardó demasiado en generar el contenido de esta lección. Puedes intentarlo nuevamente."
              );
            }
          } finally {
            if (!cancelled) setIsGenerating(false);
          }
        }
      } catch (error: any) {
        console.error("Error al obtener la lección:", error);
        if (!cancelled) {
          setErrorMsg(error?.message || "No se pudo cargar la información de la lección.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchLeccion();
    return () => {
      cancelled = true;
    };
  }, [leccionId, retryKey]);

  if (loading || isGenerating) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '90px 20px', color: '#0F172A', gap: 14, textAlign: 'center', maxWidth: 440, margin: '0 auto' }}>
        <div style={{
          width: 44,
          height: 44,
          border: '3px solid #E2E8F0',
          borderTopColor: '#2563EB',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <p style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', margin: 0 }}>
          {isGenerating ? "Generando contenido personalizado de la lección..." : "Cargando lección..."}
        </p>
        {isGenerating && (
          <>
            <p style={{ fontSize: 13.5, color: '#64748B', margin: 0, lineHeight: 1.5 }}>
              {elapsedSec < 8
                ? "Redactando explicación teórica y ejemplos prácticos..."
                : elapsedSec < 18
                ? "Buscando un video explicativo relevante en paralelo..."
                : "Finalizando los recursos de apoyo de tu lección..."}
            </p>
            <div style={{ width: '100%', height: 6, background: '#E2E8F0', borderRadius: 4, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.min(92, 20 + elapsedSec * 3)}%`,
                  height: '100%',
                  background: '#2563EB',
                  transition: 'width 0.8s ease',
                }}
              />
            </div>
            <span style={{ fontSize: 12, color: '#94A3B8' }}>
              Tiempo transcurrido: {elapsedSec}s
            </span>
          </>
        )}
        <button
          type="button"
          onClick={onGoBack}
          style={{
            marginTop: 4,
            background: '#FFFFFF',
            border: '1px solid #CBD5E1',
            color: '#475569',
            borderRadius: 8,
            padding: '8px 16px',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          ← Volver al mapa
        </button>
      </div>
    );
  }

  if (errorMsg || !lesson || !lesson.contenido?.teoria) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '80px 20px', color: '#64748B', textAlign: 'center', maxWidth: 460, margin: '0 auto', gap: 14 }}>
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', borderRadius: 12, padding: '16px 20px', width: '100%' }}>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>No se pudo preparar esta lección</div>
          <div style={{ fontSize: 13.5, color: '#7F1D1D' }}>
            {errorMsg || "El contenido teórico aún no está disponible."}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={onGoBack}
            style={{ padding: '9px 16px', background: '#FFFFFF', border: '1px solid #CBD5E1', color: '#334155', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
          >
            ← Volver al mapa
          </button>
          <button
            type="button"
            onClick={() => setRetryKey((k) => k + 1)}
            style={{ padding: '9px 18px', background: '#2563EB', border: 'none', color: '#FFFFFF', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
          >
            Reintentar generación
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{
      maxWidth: '860px',
      width: '100%',
      margin: '0 auto',
      padding: '24px 20px 48px',
      fontFamily: "'Open Sans', system-ui, sans-serif"
    }}>
      
      {/* Botón Volver */}
      <button 
        onClick={onGoBack}
        style={{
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
        }}
        onMouseEnter={e => (e.currentTarget.style.color = '#0F172A')}
        onMouseLeave={e => (e.currentTarget.style.color = '#64748B')}
      >
        <span>←</span> Volver al mapa de la ruta
      </button>

      {/* Cabecera */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: 14,
        padding: '28px 32px',
        marginBottom: 24,
        boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
      }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12 }}>
          <span style={{ 
            fontSize: 11, fontWeight: 600, color: '#1D4ED8', 
            background: '#EFF6FF', border: '1px solid #DBEAFE', padding: '3px 10px', 
            borderRadius: 6, textTransform: 'uppercase', letterSpacing: '0.04em' 
          }}>
            Lección teórica
          </span>
          <span style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>
            Módulo {lesson.contenido?.modulo_numero ?? 1} · Nivel: {lesson.dificultad}
          </span>
        </div>
        
        <h1 style={{ 
          fontSize: 26, fontWeight: 700, color: '#0F172A', margin: '0 0 12px',
          letterSpacing: '-0.01em'
        }}>
          {lesson.titulo}
        </h1>
        
        <div style={{ display: 'flex', gap: 20, color: '#64748B', fontSize: 13 }}>
          <span>Duración estimada: 15 min</span>
          <span>·</span>
          <span>Recompensa: +50 XP</span>
        </div>
      </div>

      {/* Área principal (Video + Texto) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24, marginBottom: 32 }}>
        
        {/* Video real de YouTube o enlace fallback */}
        {(() => {
          const rawVideoUrl: string = lesson.contenido?.video_url || "";
          const searchQuery: string = lesson.contenido?.video_search_query || lesson.titulo || "";
          const ytSearchHref = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`;

          let embedUrl = "";
          if (rawVideoUrl) {
            const match = rawVideoUrl.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/);
            if (match) {
              embedUrl = `https://www.youtube.com/embed/${match[1]}`;
            }
          }

          if (embedUrl) {
            return (
              <div style={{
                background: '#FFFFFF',
                borderRadius: 14,
                overflow: 'hidden',
                border: '1px solid #E2E8F0',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
              }}>
                <div style={{ width: '100%', aspectRatio: '16/9', background: '#0F172A' }}>
                  <iframe
                    width="100%"
                    height="100%"
                    src={embedUrl}
                    title={lesson.contenido?.video_titulo || "Video de la lección"}
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <div style={{
                  padding: '12px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                  background: '#F8FAFC',
                  borderTop: '1px solid #E2E8F0'
                }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#0F172A', flex: 1, minWidth: 180 }}>
                    {lesson.contenido?.video_titulo || "Video recomendado para esta lección"}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={handleCambiarVideo}
                      disabled={cambiandoVideo}
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        color: cambiandoVideo ? '#94A3B8' : '#334155',
                        borderRadius: 7,
                        padding: '5px 11px',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: cambiandoVideo ? 'wait' : 'pointer',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {cambiandoVideo ? 'Buscando otro video...' : '↻ Buscar otro video'}
                    </button>
                    <a
                      href={ytSearchHref}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: '#2563EB',
                        textDecoration: 'none',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      Ver más en YouTube ↗
                    </a>
                  </div>
                </div>
                {videoNotice && (
                  <div style={{ padding: '8px 18px', background: '#FFFBEB', borderTop: '1px solid #FDE68A', color: '#92400E', fontSize: 12.5 }}>
                    {videoNotice}
                  </div>
                )}
              </div>
            );
          }

          return (
            <div style={{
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
            }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A', marginBottom: 2 }}>
                  Video de apoyo en YouTube
                </div>
                <div style={{ fontSize: 12.5, color: '#64748B' }}>
                  Explora tutoriales específicos para <strong>{searchQuery}</strong>.
                </div>
              </div>
              <a
                href={ytSearchHref}
                target="_blank"
                rel="noreferrer"
                style={{
                  background: '#EFF6FF',
                  color: '#1D4ED8',
                  border: '1px solid #BFDBFE',
                  borderRadius: 8,
                  padding: '8px 14px',
                  fontSize: 13,
                  fontWeight: 600,
                  textDecoration: 'none'
                }}
              >
                Buscar explicación en YouTube ↗
              </a>
            </div>
          );
        })()}

        {/* Teoría y contenido */}
        <div style={{ 
          background: '#FFFFFF', borderRadius: 14, padding: '32px',
          border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}>
          <h3 style={{ margin: '0 0 20px', fontSize: 18, color: '#0F172A', fontWeight: 700 }}>
            Contenido de estudio
          </h3>
          <div className="markdown-content" style={{ color: '#334155', fontSize: 15, lineHeight: 1.8 }}>
            {lesson.contenido?.teoria ? (
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkMath]}
                rehypePlugins={[rehypeKatex]}
                components={{
                  table: ({ children }) => (
                    <div style={{
                      overflowX: 'auto',
                      margin: '24px 0',
                      borderRadius: 10,
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.04)'
                    }}>
                      <table style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        textAlign: 'left',
                        fontSize: 14,
                        lineHeight: 1.6
                      }}>
                        {children}
                      </table>
                    </div>
                  ),
                  thead: ({ children }) => (
                    <thead style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0' }}>
                      {children}
                    </thead>
                  ),
                  th: ({ children }) => (
                    <th style={{
                      padding: '12px 16px',
                      fontWeight: 700,
                      color: '#0F172A',
                      borderRight: '1px solid #E2E8F0',
                      fontSize: 13,
                      letterSpacing: '0.02em',
                      whiteSpace: 'nowrap'
                    }}>
                      {children}
                    </th>
                  ),
                  td: ({ children }) => (
                    <td style={{
                      padding: '12px 16px',
                      color: '#334155',
                      borderBottom: '1px solid #F1F5F9',
                      borderRight: '1px solid #F1F5F9',
                      background: '#FFFFFF'
                    }}>
                      {children}
                    </td>
                  ),
                  tr: ({ children }) => (
                    <tr style={{ transition: 'background-color 0.15s ease' }}
                        onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                        onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#FFFFFF')}>
                      {children}
                    </tr>
                  )
                }}
              >
                {(() => {
                  let text = lesson.contenido.teoria || "";
                  // 1. Quitar líneas en blanco accidentales entre filas de una tabla
                  text = text.replace(/(\|\s*)\n\s*\n+(\s*\|)/g, '$1\n$2');
                  // 2. Asegurar salto de línea antes del inicio de una tabla
                  text = text.replace(/([^\n|])\n(\|)/g, '$1\n\n$2');
                  // 3. Asegurar salto de línea después del final de una tabla
                  text = text.replace(/(\|\s*)\n([^\n|])/g, '$1\n\n$2');
                  return text;
                })()}
              </ReactMarkdown>
            ) : (
              "No hay teoría disponible para esta lección."
            )}
          </div>
        </div>

        {/* Recursos adicionales */}
        {lesson.contenido?.recursos_extra && lesson.contenido.recursos_extra.length > 0 && (
          <div style={{ 
            background: '#FFFFFF', borderRadius: 14, padding: 28,
            border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 16, color: '#0F172A', fontWeight: 700 }}>
              Recursos de lectura recomendados
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {lesson.contenido.recursos_extra
                .filter((rec: any) => typeof rec?.url === 'string' && /^https?:\/\//i.test(rec.url.trim()))
                .map((rec: any, idx: number) => (
                <a key={idx} href={rec.url.trim()} target="_blank" rel="noopener noreferrer" style={{
                  display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px',
                  background: '#F8FAFC', borderRadius: 8, textDecoration: 'none',
                  border: '1px solid #E2E8F0', transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = '#EFF6FF';
                  e.currentTarget.style.borderColor = '#DBEAFE';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = '#F8FAFC';
                  e.currentTarget.style.borderColor = '#E2E8F0';
                }}
                >
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: '0 0 2px', color: '#1D4ED8', fontSize: 14, fontWeight: 600 }}>{rec.titulo}</h4>
                    <p style={{ margin: 0, color: '#64748B', fontSize: 12 }}>{rec.descripcion}</p>
                  </div>
                  <span style={{ color: '#94A3B8', fontSize: 16 }}>↗</span>
                </a>
              ))}
            </div>
          </div>
        )}

      </div>

      {completeError && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', padding: '10px 14px', borderRadius: 10, fontSize: 13, marginBottom: 14 }}>
          {completeError}
        </div>
      )}

      {/* Botones de acción */}
      <div style={{ 
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, 
        paddingTop: 24, borderTop: '1px solid #E2E8F0' 
      }}>
        <button style={{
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
        }}
        onMouseEnter={e => {
          e.currentTarget.style.background = '#F8FAFC';
          e.currentTarget.style.borderColor = '#94A3B8';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.background = '#FFFFFF';
          e.currentTarget.style.borderColor = '#CBD5E1';
        }}
        onClick={onOpenTutor}
        >
          Consultar dudas con Tutor IA
        </button>

        <button
        disabled={completing}
        style={{
          background: completing ? '#94A3B8' : '#0F172A',
          color: '#FFFFFF',
          border: 'none',
          borderRadius: 8,
          padding: '12px 20px',
          fontSize: 14,
          fontWeight: 600,
          cursor: completing ? 'wait' : 'pointer',
          transition: 'all 0.15s ease'
        }}
        onMouseEnter={e => { if (!completing) e.currentTarget.style.background = '#1E293B'; }}
        onMouseLeave={e => { if (!completing) e.currentTarget.style.background = '#0F172A'; }}
        onClick={async () => {
          if (!leccionId || completing) return;
          const token = localStorage.getItem('token');
          if (!token) return;
          setCompleting(true);
          setCompleteError(null);
          try {
            await progresoClient.completarLeccion(leccionId, token);
            onComplete();
          } catch (error: any) {
            console.error("Error completando la lección:", error);
            setCompleteError(error?.message || "No se pudo guardar tu progreso. Intenta de nuevo.");
            setCompleting(false);
          }
        }}
        >
          {completing ? 'Guardando progreso...' : 'Marcar lección como completada'}
        </button>
      </div>

    </div>
  );
}
