import React, { useState, useEffect } from "react";
import { iaClient, LeccionPreviewItem, RutaPreviewResponse } from "@adaptativemaster/shared";

interface NuevaRutaWizardProps {
  onComplete: () => void;
  onCancel: () => void;
}

const WIZARD_DRAFT_KEY = "adaptativemaster_nueva_ruta_draft";

function loadWizardDraft() {
  try {
    const raw = sessionStorage.getItem(WIZARD_DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function NuevaRutaWizard({ onComplete, onCancel }: NuevaRutaWizardProps) {
  const initialDraft = loadWizardDraft();
  const [step, setStep] = useState<number>(
    initialDraft && typeof initialDraft.step === "number" && initialDraft.step >= 1 && initialDraft.step <= 6
      ? initialDraft.step
      : 1
  );
  const [tema, setTema] = useState<string>(initialDraft?.tema || "");
  const [nivel, setNivel] = useState<string>(initialDraft?.nivel || "");
  const [tiempo, setTiempo] = useState<string>(initialDraft?.tiempo || "");
  const [objetivo, setObjetivo] = useState<string>(initialDraft?.objetivo || "");
  const [estiloAprendizaje, setEstiloAprendizaje] = useState<string>(initialDraft?.estiloAprendizaje || "");
  const [tonoTutor, setTonoTutor] = useState<string>(initialDraft?.tonoTutor || "");
  const [errorMsg, setErrorMsg] = useState("");

  // Guardar borrador del wizard en sessionStorage para no perder avance al recargar
  useEffect(() => {
    if (step >= 1 && step <= 6) {
      try {
        sessionStorage.setItem(
          WIZARD_DRAFT_KEY,
          JSON.stringify({ step, tema, nivel, tiempo, objetivo, estiloAprendizaje, tonoTutor })
        );
      } catch {
        // Ignorar errores de almacenamiento
      }
    }
  }, [step, tema, nivel, tiempo, objetivo, estiloAprendizaje, tonoTutor]);

  const clearDraft = () => {
    try {
      sessionStorage.removeItem(WIZARD_DRAFT_KEY);
    } catch {
      // Ignorar
    }
  };

  const handleCancelWizard = () => {
    clearDraft();
    onCancel();
  };

  // Estado de la vista previa editable (Step 8)
  const [previewData, setPreviewData] = useState<RutaPreviewResponse | null>(null);
  const [previewLecciones, setPreviewLecciones] = useState<LeccionPreviewItem[]>([]);
  const [nuevoSubtemaPorModulo, setNuevoSubtemaPorModulo] = useState<Record<number, string>>({});
  const [confirmando, setConfirmando] = useState(false);
  const [previewTrigger, setPreviewTrigger] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [stepDir, setStepDir] = useState<"forward" | "backward">("forward");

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
        if (!token) { onComplete(); return; }
        setErrorMsg("");
        try {
          const data = await iaClient.previsualizarRuta(
            {
              tema,
              nivel_objetivo: nivel,
              tiempo,
              objetivo,
              estilo_aprendizaje: estiloAprendizaje,
              tono_tutor: tonoTutor,
            },
            token
          );
          if (cancelled) return;
          setPreviewData(data);
          setPreviewLecciones(data.lecciones || []);
          setStep(8);
        } catch (err: any) {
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

  const handleQuitarLeccionPreview = (indexToRemove: number) => {
    if (previewLecciones.length <= 1) return;
    setPreviewLecciones((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleAgregarSubtemaModulo = (modNum: number, modTitulo: string, modDesc: string) => {
    const tituloNuevo = (nuevoSubtemaPorModulo[modNum] || "").trim();
    if (!tituloNuevo) return;

    const nuevaLeccion: LeccionPreviewItem = {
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
      if (indicesModulo.length === 0) return [...prev, nuevaLeccion];
      const ultimo = indicesModulo[indicesModulo.length - 1];
      const insertPos =
        ultimo.l.tipo === "quiz" || ultimo.l.tipo === "boss"
          ? ultimo.i
          : ultimo.i + 1;
      const copia = [...prev];
      copia.splice(insertPos, 0, nuevaLeccion);
      return copia;
    });

    setNuevoSubtemaPorModulo((prev) => ({ ...prev, [modNum]: "" }));
  };

  const handleConfirmarRuta = async () => {
    if (!previewData || previewLecciones.length === 0 || confirmando) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    setConfirmando(true);
    setErrorMsg("");
    try {
      await iaClient.confirmarRuta(
        {
          tema: previewData.tema || tema,
          nivel_objetivo: previewData.nivel_objetivo || nivel,
          lecciones: previewLecciones.map((l, idx) => ({ ...l, orden: idx + 1 })),
        },
        token
      );
      clearDraft();
      onComplete();
    } catch (err: any) {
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

  return (
    <div className="animate-fade-in" style={{ 
      maxWidth: step === 8 ? '840px' : '680px', 
      width: '100%', 
      margin: '0 auto', 
      fontFamily: "'Open Sans', system-ui, sans-serif",
      display: 'flex',
      flexDirection: 'column',
      minHeight: '60vh',
      justifyContent: step === 8 ? 'flex-start' : 'center',
      padding: '20px 0'
    }}>
      
      {step < 7 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {step > 1 && (
              <button
                type="button"
                onClick={prevStep}
                style={{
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
                }}
              >
                ← Paso anterior
              </button>
            )}
            <button 
              type="button"
              onClick={handleCancelWizard}
              style={{
                background: 'transparent', border: 'none', color: '#64748B', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 6, padding: 0, fontSize: 13.5, fontWeight: 500
              }}
              onMouseEnter={e => (e.currentTarget.style.color = '#0F172A')}
              onMouseLeave={e => (e.currentTarget.style.color = '#64748B')}
            >
              {step === 1 ? '← Cancelar y volver' : 'Cancelar'}
            </button>
          </div>

          <span style={{ fontSize: 13, color: '#64748B', fontWeight: 600 }}>
            Paso {step} de 6
          </span>
        </div>
      )}

      {/* STEP 1: TEMA */}
      {step === 1 && (
        <div key="step-1" className={stepAnimClass} style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 14,
          padding: '40px 32px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
          textAlign: 'center'
        }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0F172A', margin: '0 0 8px', letterSpacing: '-0.01em' }}>
              ¿Qué tema quieres dominar hoy?
            </h1>
            <p style={{ color: '#64748B', fontSize: 14, margin: 0 }}>
              Escribe cualquier materia, tecnología o habilidad que desees aprender paso a paso.
            </p>
          </div>
          
          <input 
            type="text" 
            placeholder="Ej. Análisis de Datos, Fundamentos de IA, Python..."
            value={tema}
            onChange={e => setTema(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && tema.trim() && nextStep()}
            style={{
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
            }}
            autoFocus
          />

          <button 
            onClick={nextStep}
            disabled={!tema.trim()}
            style={{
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
            }}
          >
            Continuar
          </button>
        </div>
      )}

      {/* STEP 2: NIVEL */}
      {step === 2 && (
        <div key="step-2" className={stepAnimClass} style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 14,
          padding: '40px 32px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          display: 'flex',
          flexDirection: 'column',
          gap: 24
        }}>
          <div style={{ textAlign: 'center' }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }}>
              ¿Cuál es tu nivel en este tema?
            </h1>
            <p style={{ color: '#64748B', fontSize: 14, margin: 0 }}>
              Adaptaremos la dificultad inicial para <strong>{tema}</strong>.
            </p>
          </div>
          
          <div style={{ display: 'grid', gap: 12 }}>
            {[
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
            ].map(lvl => (
              <button 
                key={lvl.id}
                onClick={() => { setNivel(lvl.id); nextStep(); }}
                style={{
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
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = '#2563EB';
                  e.currentTarget.style.background = '#EFF6FF';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = '#E2E8F0';
                  e.currentTarget.style.background = '#F8FAFC';
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                    <h3 style={{ margin: 0, fontSize: 15, color: '#0F172A', fontWeight: 600 }}>{lvl.title}</h3>
                    <span style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 10,
                      background: lvl.scopeBg,
                      color: lvl.scopeColor,
                      border: `1px solid ${lvl.scopeBorder}`
                    }}>
                      {lvl.scope}
                    </span>
                  </div>
                  <p style={{ margin: 0, color: '#64748B', fontSize: 13 }}>{lvl.desc}</p>
                </div>
                <span style={{ fontSize: 18, color: '#2563EB', fontWeight: 600 }}>→</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STEP 3: TIEMPO */}
      {step === 3 && (
        <div key="step-3" className={stepAnimClass} style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 14,
          padding: '40px 32px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          display: 'flex',
          flexDirection: 'column',
          gap: 24
        }}>
          <div style={{ textAlign: 'center' }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }}>
              ¿Cuánto tiempo tienes al día?
            </h1>
            <p style={{ color: '#64748B', fontSize: 14, margin: 0 }}>
              Ajustaremos la longitud de las sesiones de estudio.
            </p>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14 }}>
            {[
              { id: '15m', title: '15 minutos', desc: 'Rápido y diario' },
              { id: '30m', title: '30 minutos', desc: 'Ritmo recomendado' },
              { id: '1h', title: '1 hora', desc: 'Sesión intensiva' }
            ].map(t => (
              <button 
                key={t.id}
                onClick={() => { setTiempo(t.id); nextStep(); }}
                style={{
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
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = '#2563EB';
                  e.currentTarget.style.background = '#EFF6FF';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = '#E2E8F0';
                  e.currentTarget.style.background = '#F8FAFC';
                }}
              >
                <h3 style={{ margin: '0 0 6px', fontSize: 18, color: '#0F172A', fontWeight: 700 }}>{t.title}</h3>
                <p style={{ margin: 0, color: '#64748B', fontSize: 12 }}>{t.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STEP 4: OBJETIVO */}
      {step === 4 && (
        <div key="step-4" className={stepAnimClass} style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 14,
          padding: '40px 32px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          display: 'flex',
          flexDirection: 'column',
          gap: 24
        }}>
          <div style={{ textAlign: 'center' }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }}>
              ¿Cuál es tu propósito principal?
            </h1>
            <p style={{ color: '#64748B', fontSize: 14, margin: 0 }}>
              Daremos a la ruta un enfoque más práctico o teórico según tu meta.
            </p>
          </div>
          
          <div style={{ display: 'grid', gap: 12 }}>
            {[
              { id: 'profesional', title: 'Crecimiento laboral', desc: 'Para buscar empleo, ascender o certificarte.' },
              { id: 'proyecto', title: 'Proyecto concreto', desc: 'Necesito aplicarlo en un proyecto de trabajo o estudio.' },
              { id: 'hobby', title: 'Curiosidad e interés personal', desc: 'Aprender por motivación personal y cultura general.' }
            ].map(obj => (
              <button 
                key={obj.id}
                onClick={() => { setObjetivo(obj.id); nextStep(); }}
                style={{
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
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = '#2563EB';
                  e.currentTarget.style.background = '#EFF6FF';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = '#E2E8F0';
                  e.currentTarget.style.background = '#F8FAFC';
                }}
              >
                <div>
                  <h3 style={{ margin: '0 0 2px', fontSize: 15, color: '#0F172A', fontWeight: 600 }}>{obj.title}</h3>
                  <p style={{ margin: 0, color: '#64748B', fontSize: 13 }}>{obj.desc}</p>
                </div>
                <span style={{ fontSize: 18, color: '#2563EB', fontWeight: 600 }}>→</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STEP 5: ESTILO */}
      {step === 5 && (
        <div key="step-5" className={stepAnimClass} style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 14,
          padding: '40px 32px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          display: 'flex',
          flexDirection: 'column',
          gap: 24
        }}>
          <div style={{ textAlign: 'center' }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }}>
              ¿Cómo prefieres aprender?
            </h1>
            <p style={{ color: '#64748B', fontSize: 14, margin: 0 }}>
              La IA adaptará el formato de explicaciones y ejemplos.
            </p>
          </div>
          
          <div style={{ display: 'grid', gap: 12 }}>
            {[
              { id: 'practico', title: 'Práctico y con retos', desc: 'Ejercicios interactivos, código y resolución de problemas.' },
              { id: 'visual', title: 'Visual y esquemático', desc: 'Resúmenes claros, listas y diagramas estructurados.' },
              { id: 'teorico', title: 'Profundo y detallado', desc: 'Explicaciones conceptuales y fundamentos teóricos.' }
            ].map(est => (
              <button 
                key={est.id}
                onClick={() => { setEstiloAprendizaje(est.id); nextStep(); }}
                style={{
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
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = '#2563EB';
                  e.currentTarget.style.background = '#EFF6FF';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = '#E2E8F0';
                  e.currentTarget.style.background = '#F8FAFC';
                }}
              >
                <div>
                  <h3 style={{ margin: '0 0 2px', fontSize: 15, color: '#0F172A', fontWeight: 600 }}>{est.title}</h3>
                  <p style={{ margin: 0, color: '#64748B', fontSize: 13 }}>{est.desc}</p>
                </div>
                <span style={{ fontSize: 18, color: '#2563EB', fontWeight: 600 }}>→</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STEP 6: TONO */}
      {step === 6 && (
        <div key="step-6" className={stepAnimClass} style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 14,
          padding: '40px 32px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          display: 'flex',
          flexDirection: 'column',
          gap: 24
        }}>
          <div style={{ textAlign: 'center' }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }}>
              ¿Qué estilo de comunicación prefieres en el Tutor IA?
            </h1>
            <p style={{ color: '#64748B', fontSize: 14, margin: 0 }}>
              Define cómo responderá el asistente cuando tengas dudas.
            </p>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14 }}>
            {[
              { id: 'amigable', title: 'Cercano', desc: 'Tono amigable y motivador' },
              { id: 'directo', title: 'Directo', desc: 'Respuestas claras y al grano' },
              { id: 'academico', title: 'Académico', desc: 'Formal y riguroso' }
            ].map(tono => (
              <button 
                key={tono.id}
                onClick={() => { setTonoTutor(tono.id); nextStep(); }}
                style={{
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
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = '#2563EB';
                  e.currentTarget.style.background = '#EFF6FF';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = '#E2E8F0';
                  e.currentTarget.style.background = '#F8FAFC';
                }}
              >
                <h3 style={{ margin: '0 0 6px', fontSize: 16, color: '#0F172A', fontWeight: 700 }}>{tono.title}</h3>
                <p style={{ margin: 0, color: '#64748B', fontSize: 12 }}>{tono.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STEP 7: CREANDO RUTA */}
      {step === 7 && (
        <div key="step-7" className="view-enter" style={{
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
        }}>
          {!errorMsg ? (
            <>
              <div style={{
                width: 48,
                height: 48,
                border: '3px solid #E2E8F0',
                borderTopColor: '#2563EB',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
              }} />
              <div style={{ width: '100%', maxWidth: 420 }}>
                <h2 style={{ fontSize: 20, color: '#0F172A', fontWeight: 700, margin: '0 0 6px' }}>
                  Diseñando vista previa de tu temario...
                </h2>
                <p style={{ color: '#64748B', fontSize: 13.5, margin: '0 0 14px' }}>
                  {elapsedSec < 7
                    ? `Analizando "${tema}" y ajustando la profundidad del curso...`
                    : elapsedSec < 16
                    ? 'Estructurando los módulos y secuenciando las lecciones...'
                    : elapsedSec < 28
                    ? 'Integrando minijuegos, quizzes y evaluación final...'
                    : 'Finalizando los últimos detalles de tu temario. Gracias por tu paciencia...'}
                </p>
                <div style={{ width: '100%', height: 6, background: '#E2E8F0', borderRadius: 4, overflow: 'hidden', marginBottom: 8 }}>
                  <div
                    style={{
                      width: `${Math.min(92, 18 + elapsedSec * 2.5)}%`,
                      height: '100%',
                      background: '#2563EB',
                      transition: 'width 0.8s ease',
                    }}
                  />
                </div>
                <div style={{ fontSize: 12, color: '#94A3B8', marginBottom: 16 }}>
                  Tiempo transcurrido: {elapsedSec}s
                </div>
                <button
                  type="button"
                  onClick={() => setStep(6)}
                  style={{
                    background: '#FFFFFF',
                    color: '#475569',
                    border: '1px solid #CBD5E1',
                    padding: '8px 16px',
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  ← Cancelar y volver al paso 6
                </button>
              </div>
            </>
          ) : (
            <>
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#FEF2F2', color: '#DC2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                  <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
              </div>
              <div>
                <h2 style={{ fontSize: 18, color: '#DC2626', fontWeight: 700, margin: '0 0 6px' }}>
                  No se pudo generar la ruta
                </h2>
                <p style={{ color: '#64748B', fontSize: 14, margin: '0 0 20px' }}>{errorMsg}</p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => { setErrorMsg(""); setStep(6); }}
                    style={{
                      background: '#FFFFFF', color: '#334155', border: '1px solid #CBD5E1', padding: '10px 18px',
                      borderRadius: 8, fontSize: 13.5, fontWeight: 600, cursor: 'pointer'
                    }}
                  >
                    ← Modificar opciones
                  </button>
                  <button
                    type="button"
                    onClick={() => { setErrorMsg(""); setPreviewTrigger((t) => t + 1); }}
                    style={{
                      background: '#2563EB', color: '#FFFFFF', border: 'none', padding: '10px 20px',
                      borderRadius: 8, fontSize: 13.5, fontWeight: 600, cursor: 'pointer'
                    }}
                  >
                    Reintentar generación
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* STEP 8: VISTA PREVIA EDITABLE DEL TEMARIO */}
      {step === 8 && previewData && (
        <div key="step-8" className="view-enter" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Cabecera */}
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 14,
            padding: '24px 28px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 8 }}>
              <span style={{
                background: '#EFF6FF',
                color: '#1D4ED8',
                border: '1px solid #DBEAFE',
                fontSize: 11.5,
                fontWeight: 700,
                padding: '3px 10px',
                borderRadius: 12,
                textTransform: 'uppercase'
              }}>
                Vista previa editable · Nivel {previewData.nivel_objetivo}
              </span>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#64748B' }}>
                {new Set(previewLecciones.map(l => l.modulo_numero)).size} módulos · {previewLecciones.length} actividades
              </span>
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', margin: '0 0 6px' }}>
              {previewData.titulo}
            </h1>
            <p style={{ fontSize: 13.5, color: '#64748B', margin: 0, lineHeight: 1.5 }}>
              Revisa tu temario propuesto. Puedes <strong>quitar</strong> temas que ya dominas (×) o <strong>añadir</strong> subtemas personalizados antes de crear tu ruta definitiva.
            </p>
          </div>

          {errorMsg && (
            <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', padding: '12px 16px', borderRadius: 10, fontSize: 13.5 }}>
              {errorMsg}
            </div>
          )}

          {/* Lista agrupada por módulo */}
          {(() => {
            const modulosMap = new Map<number, { titulo: string; desc: string; items: { lec: LeccionPreviewItem; globalIdx: number }[] }>();
            previewLecciones.forEach((lec, globalIdx) => {
              if (!modulosMap.has(lec.modulo_numero)) {
                modulosMap.set(lec.modulo_numero, {
                  titulo: lec.modulo_titulo || `Módulo ${lec.modulo_numero}`,
                  desc: lec.modulo_descripcion || "",
                  items: [],
                });
              }
              modulosMap.get(lec.modulo_numero)!.items.push({ lec, globalIdx });
            });

            return Array.from(modulosMap.entries())
              .sort((a, b) => a[0] - b[0])
              .map(([modNum, mod]) => (
                <div
                  key={modNum}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 14,
                    padding: '20px 24px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12
                  }}
                >
                  <div>
                    <h3 style={{ margin: '0 0 2px', fontSize: 15.5, fontWeight: 700, color: '#0F172A' }}>
                      {mod.titulo}
                    </h3>
                    {mod.desc && (
                      <p style={{ margin: 0, fontSize: 12.5, color: '#64748B' }}>{mod.desc}</p>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {mod.items.map(({ lec, globalIdx }) => {
                      const badge =
                        lec.tipo === 'minijuego'
                          ? { text: 'Minijuego', bg: '#F5F3FF', color: '#6D28D9' }
                          : lec.tipo === 'quiz'
                          ? { text: 'Quiz', bg: '#EFF6FF', color: '#1D4ED8' }
                          : lec.tipo === 'boss'
                          ? { text: 'Examen Final', bg: '#FEF3C7', color: '#B45309' }
                          : { text: 'Lección', bg: '#F1F5F9', color: '#475569' };

                      return (
                        <div
                          key={`${modNum}-${globalIdx}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 12,
                            background: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                            borderRadius: 8,
                            padding: '10px 14px'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                            <span style={{
                              fontSize: 11,
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: 8,
                              background: badge.bg,
                              color: badge.color,
                              flexShrink: 0
                            }}>
                              {badge.text}
                            </span>
                            <span style={{ fontSize: 13.5, fontWeight: 600, color: '#0F172A' }}>
                              {lec.titulo}
                            </span>
                          </div>

                          <button
                            onClick={() => handleQuitarLeccionPreview(globalIdx)}
                            disabled={previewLecciones.length <= 1 || confirmando}
                            title="Quitar este tema del temario"
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#94A3B8',
                              fontSize: 16,
                              fontWeight: 700,
                              cursor: previewLecciones.length <= 1 ? 'not-allowed' : 'pointer',
                              padding: '2px 6px',
                              borderRadius: 6
                            }}
                            onMouseEnter={e => (e.currentTarget.style.color = '#DC2626')}
                            onMouseLeave={e => (e.currentTarget.style.color = '#94A3B8')}
                          >
                            ×
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Añadir subtema personalizado al módulo */}
                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <input
                      type="text"
                      placeholder="+ Añadir un subtema específico a este módulo..."
                      value={nuevoSubtemaPorModulo[modNum] || ""}
                      onChange={(e) =>
                        setNuevoSubtemaPorModulo((prev) => ({ ...prev, [modNum]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAgregarSubtemaModulo(modNum, mod.titulo, mod.desc);
                        }
                      }}
                      disabled={confirmando}
                      style={{
                        flex: 1,
                        background: '#FFFFFF',
                        border: '1px dashed #CBD5E1',
                        borderRadius: 8,
                        padding: '8px 12px',
                        fontSize: 13,
                        color: '#0F172A',
                        outline: 'none'
                      }}
                    />
                    <button
                      onClick={() => handleAgregarSubtemaModulo(modNum, mod.titulo, mod.desc)}
                      disabled={!(nuevoSubtemaPorModulo[modNum] || "").trim() || confirmando}
                      style={{
                        background: (nuevoSubtemaPorModulo[modNum] || "").trim() ? '#EFF6FF' : '#F8FAFC',
                        color: (nuevoSubtemaPorModulo[modNum] || "").trim() ? '#1D4ED8' : '#94A3B8',
                        border: '1px solid #CBD5E1',
                        borderRadius: 8,
                        padding: '8px 14px',
                        fontSize: 12.5,
                        fontWeight: 600,
                        cursor: (nuevoSubtemaPorModulo[modNum] || "").trim() ? 'pointer' : 'not-allowed'
                      }}
                    >
                      Añadir
                    </button>
                  </div>
                </div>
              ));
          })()}

          {/* Barra inferior de acciones */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            paddingTop: 8,
            paddingBottom: 24
          }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={handleCancelWizard}
                disabled={confirmando}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  color: '#475569',
                  borderRadius: 8,
                  padding: '10px 18px',
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: confirmando ? 'not-allowed' : 'pointer'
                }}
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  setPreviewData(null);
                  setStep(7);
                  setPreviewTrigger((t) => t + 1);
                }}
                disabled={confirmando}
                style={{
                  background: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                  color: '#334155',
                  borderRadius: 8,
                  padding: '10px 18px',
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: confirmando ? 'not-allowed' : 'pointer'
                }}
              >
                ↻ Regenerar propuesta
              </button>
            </div>

            <button
              onClick={handleConfirmarRuta}
              disabled={confirmando || previewLecciones.length === 0}
              style={{
                background: confirmando ? '#94A3B8' : '#2563EB',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: 8,
                padding: '11px 24px',
                fontSize: 14,
                fontWeight: 700,
                cursor: confirmando ? 'wait' : 'pointer',
                boxShadow: '0 2px 6px rgba(37,99,235,0.22)'
              }}
            >
              {confirmando
                ? 'Guardando tu ruta...'
                : `Confirmar y crear ruta (${previewLecciones.length} actividades) →`}
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
