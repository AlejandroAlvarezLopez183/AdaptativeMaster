import React, { useEffect, useState } from "react";
import {
  iaClient,
  progresoClient,
  PreguntaExamen,
} from "@adaptativemaster/shared";

interface ExamenViewProps {
  leccionId: string | null;
  onBack: () => void;
  onComplete: () => void;
}

export function ExamenView({ leccionId, onBack, onComplete }: ExamenViewProps) {
  const [titulo, setTitulo] = useState("Evaluación del módulo");
  const [tipo, setTipo] = useState("quiz");
  const [questions, setQuestions] = useState<PreguntaExamen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedXp, setSavedXp] = useState<number | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const fetchExamen = async () => {
    if (!leccionId) {
      setError("No se seleccionó una lección para evaluar.");
      setLoading(false);
      return;
    }
    const token = localStorage.getItem("token");
    if (!token) {
      setError("No hay sesión activa.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await iaClient.generarExamenLeccion(leccionId, token);
      setTitulo(data.titulo || "Evaluación del módulo");
      setTipo(data.tipo || "quiz");
      setQuestions(data.preguntas || []);
    } catch (err: any) {
      setError(err.message || "No se pudo generar la evaluación. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExamen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leccionId]);

  const handleSelect = (index: number) => {
    if (isAnswered) return;
    setSelectedOption(index);
    setIsAnswered(true);

    if (index === questions[currentQuestion].respuesta_correcta) {
      setScore((s) => s + 1);
    }
  };

  const guardarResultadoExamen = async (porcentaje: number) => {
    if (!leccionId) return;
    const token = localStorage.getItem("token");
    if (!token) return;
    const xpCalculado = Math.max(
      40,
      Math.round(porcentaje * (tipo === "boss" ? 1.5 : 0.8))
    );
    setSaving(true);
    setSaveError(null);
    try {
      const resp: any = await progresoClient.completarLeccion(leccionId, token, {
        puntaje: porcentaje,
        xp: xpCalculado,
      });
      setSavedXp(typeof resp?.xp_ganado === "number" ? resp.xp_ganado : xpCalculado);
    } catch (err: any) {
      console.error("Error guardando resultado del examen", err);
      setSaveError(err?.message || "No se pudo guardar el resultado en el servidor.");
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion((c) => c + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      return;
    }

    setFinished(true);
    const porcentaje =
      questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;
    const aprobado = porcentaje >= 60;

    if (aprobado && leccionId) {
      await guardarResultadoExamen(porcentaje);
    }
  };

  const handleRetry = () => {
    setCurrentQuestion(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setFinished(false);
    setSavedXp(null);
    setSaveError(null);
  };

  if (loading) {
    return (
      <div
        className="animate-fade-in"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "80px 20px",
          textAlign: "center",
          fontFamily: "'Open Sans', system-ui, sans-serif",
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            border: "3px solid #E2E8F0",
            borderTopColor: "#2563EB",
            borderRadius: "50%",
            animation: "spin 0.8s linear infinite",
            marginBottom: 16,
          }}
        />
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        <p style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 700, color: "#0F172A" }}>
          Preparando tu evaluación con IA...
        </p>
        <p style={{ margin: 0, fontSize: 13.5, color: "#64748B" }}>
          Estamos generando preguntas específicas para este módulo.
        </p>
      </div>
    );
  }

  if (error || questions.length === 0) {
    return (
      <div
        className="animate-fade-in"
        style={{
          maxWidth: 480,
          margin: "60px auto",
          background: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: 16,
          padding: "36px 28px",
          textAlign: "center",
          fontFamily: "'Open Sans', system-ui, sans-serif",
        }}
      >
        <p style={{ color: "#DC2626", fontSize: 15, fontWeight: 600, margin: "0 0 16px" }}>
          {error || "No se encontraron preguntas para esta evaluación."}
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <button
            onClick={onBack}
            style={{
              background: "#FFFFFF",
              color: "#475569",
              border: "1px solid #CBD5E1",
              padding: "9px 18px",
              borderRadius: 8,
              fontSize: 13.5,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Volver a la ruta
          </button>
          <button
            onClick={fetchExamen}
            style={{
              background: "#2563EB",
              color: "#FFFFFF",
              border: "none",
              padding: "9px 18px",
              borderRadius: 8,
              fontSize: 13.5,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  if (finished) {
    const porcentaje = Math.round((score / questions.length) * 100);
    const aprobado = porcentaje >= 60;

    return (
      <div
        className="animate-fade-in"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          height: "100%",
          padding: "60px 20px",
          textAlign: "center",
          fontFamily: "'Open Sans', system-ui, sans-serif",
        }}
      >
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid #E2E8F0",
            borderRadius: 16,
            padding: "48px 36px",
            maxWidth: 480,
            width: "100%",
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              background: aprobado ? "#ECFDF5" : "#FEF2F2",
              color: aprobado ? "#059669" : "#DC2626",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 16,
            }}
          >
            {aprobado ? (
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : (
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            )}
          </div>

          <h1 style={{ fontSize: 24, margin: "0 0 8px", color: "#0F172A", fontWeight: 700 }}>
            {aprobado ? "¡Evaluación aprobada!" : "Aún no alcanzas el mínimo"}
          </h1>
          <p style={{ fontSize: 15, color: "#64748B", margin: "0 0 12px" }}>
            Obtuviste <strong style={{ color: "#0F172A" }}>{score} de {questions.length}</strong> aciertos ({porcentaje}%).
          </p>
          {aprobado ? (
            <p style={{ fontSize: 13.5, color: saveError ? "#DC2626" : "#059669", fontWeight: 600, margin: "0 0 28px" }}>
              {saving
                ? "Guardando tu progreso..."
                : saveError
                ? saveError
                : savedXp !== null
                ? `+${savedXp} XP registrados en tu progreso`
                : "Progreso actualizado en tu ruta"}
            </p>
          ) : (
            <p style={{ fontSize: 13.5, color: "#64748B", margin: "0 0 28px" }}>
              Necesitas al menos 60% para marcar este nodo como completado.
            </p>
          )}

          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            {aprobado && saveError && (
              <button
                onClick={() => guardarResultadoExamen(porcentaje)}
                disabled={saving}
                style={{
                  background: "#2563EB",
                  color: "#FFFFFF",
                  border: "none",
                  padding: "11px 20px",
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: saving ? "wait" : "pointer",
                }}
              >
                Reintentar guardado
              </button>
            )}
            {!aprobado && (
              <button
                onClick={handleRetry}
                style={{
                  background: "#2563EB",
                  color: "#FFFFFF",
                  border: "none",
                  padding: "11px 22px",
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Reintentar
              </button>
            )}
            <button
              onClick={onComplete}
              disabled={saving}
              style={{
                background: aprobado ? "#0F172A" : "#FFFFFF",
                color: aprobado ? "#FFFFFF" : "#475569",
                border: aprobado ? "none" : "1px solid #CBD5E1",
                padding: "11px 24px",
                borderRadius: 8,
                fontSize: 14,
                fontWeight: 600,
                cursor: saving ? "wait" : "pointer",
                opacity: saving ? 0.7 : 1,
              }}
            >
              Volver a la ruta
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentQuestion];
  const progressPercent = ((currentQuestion + 1) / questions.length) * 100;

  return (
    <div
      className="animate-fade-in"
      style={{
        maxWidth: "740px",
        width: "100%",
        margin: "0 auto",
        fontFamily: "'Open Sans', system-ui, sans-serif",
        display: "flex",
        flexDirection: "column",
        minHeight: "60vh",
        padding: "20px 20px",
      }}
    >
      {/* HEADER / PROGRESS */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
        <button
          onClick={onBack}
          style={{
            background: "#F1F5F9",
            border: "none",
            color: "#475569",
            cursor: "pointer",
            width: 32,
            height: 32,
            borderRadius: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 16,
            fontWeight: 700,
          }}
          title="Salir"
        >
          ✕
        </button>
        <div style={{ flex: 1, background: "#E2E8F0", height: 8, borderRadius: 4, overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: `${progressPercent}%`,
              background: "#2563EB",
              borderRadius: 4,
              transition: "width 0.3s ease-out",
            }}
          />
        </div>
        <span style={{ color: "#0F172A", fontWeight: 600, fontSize: 13 }}>
          {currentQuestion + 1} de {questions.length}
        </span>
      </div>

      {/* Título del examen */}
      <div style={{ marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }}>
        <span
          style={{
            background: tipo === "boss" ? "#FEF3C7" : "#EFF6FF",
            color: tipo === "boss" ? "#B45309" : "#1D4ED8",
            border: `1px solid ${tipo === "boss" ? "#FDE68A" : "#DBEAFE"}`,
            fontSize: 11,
            fontWeight: 700,
            textTransform: "uppercase",
            padding: "3px 9px",
            borderRadius: 6,
          }}
        >
          {tipo === "boss" ? "Examen Final" : "Evaluación"}
        </span>
        <span style={{ fontSize: 14, fontWeight: 600, color: "#475569" }}>{titulo}</span>
      </div>

      {/* QUESTION CARD */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: 14,
          padding: "32px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
          display: "flex",
          flexDirection: "column",
          gap: 22,
        }}
      >
        <h2
          style={{
            fontSize: 19,
            fontWeight: 700,
            color: "#0F172A",
            margin: 0,
            lineHeight: 1.45,
          }}
        >
          {currentQ.pregunta}
        </h2>

        {/* OPTIONS */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {currentQ.opciones.map((opt, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrect = idx === currentQ.respuesta_correcta;

            let bg = "#FFFFFF";
            let border = "1px solid #CBD5E1";
            let color = "#0F172A";

            if (isAnswered) {
              if (isCorrect) {
                bg = "#ECFDF5";
                border = "1.5px solid #059669";
                color = "#047857";
              } else if (isSelected && !isCorrect) {
                bg = "#FEF2F2";
                border = "1.5px solid #DC2626";
                color = "#B91C1C";
              } else {
                color = "#94A3B8";
                border = "1px solid #E2E8F0";
                bg = "#F8FAFC";
              }
            }

            return (
              <button
                key={idx}
                onClick={() => handleSelect(idx)}
                style={{
                  background: bg,
                  border,
                  color,
                  borderRadius: 10,
                  padding: "15px 18px",
                  fontSize: 14,
                  fontWeight: 500,
                  textAlign: "left",
                  cursor: isAnswered ? "default" : "pointer",
                  transition: "all 0.15s ease",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
                onMouseEnter={(e) => {
                  if (!isAnswered) {
                    e.currentTarget.style.background = "#F8FAFC";
                    e.currentTarget.style.borderColor = "#2563EB";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isAnswered) {
                    e.currentTarget.style.background = "#FFFFFF";
                    e.currentTarget.style.borderColor = "#CBD5E1";
                  }
                }}
              >
                <span>{opt}</span>
                {isAnswered && isCorrect && (
                  <span style={{ color: "#059669", fontWeight: 700 }}>✓</span>
                )}
                {isAnswered && isSelected && !isCorrect && (
                  <span style={{ color: "#DC2626", fontWeight: 700 }}>✕</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Explicación y botón continuar */}
        {isAnswered && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 14,
              paddingTop: 12,
              borderTop: "1px solid #F1F5F9",
            }}
          >
            {currentQ.explicacion && (
              <div
                style={{
                  background:
                    selectedOption === currentQ.respuesta_correcta
                      ? "#ECFDF5"
                      : "#FEF2F2",
                  border: `1px solid ${
                    selectedOption === currentQ.respuesta_correcta
                      ? "#A7F3D0"
                      : "#FECACA"
                  }`,
                  color:
                    selectedOption === currentQ.respuesta_correcta
                      ? "#065F46"
                      : "#991B1B",
                  borderRadius: 10,
                  padding: "12px 14px",
                  fontSize: 13.5,
                  lineHeight: 1.5,
                }}
              >
                <strong>
                  {selectedOption === currentQ.respuesta_correcta
                    ? "¡Correcto! "
                    : "Explicación: "}
                </strong>
                {currentQ.explicacion}
              </div>
            )}

            <button
              onClick={handleNext}
              style={{
                alignSelf: "flex-end",
                background: "#0F172A",
                color: "#FFFFFF",
                border: "none",
                borderRadius: 8,
                padding: "10px 22px",
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {currentQuestion < questions.length - 1
                ? "Siguiente pregunta →"
                : "Ver resultados →"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
