import React, { useEffect, useState } from "react";
import { UserResponse, auth, progresoClient } from "@adaptativemaster/shared";

interface PerfilViewProps {
  user: UserResponse | null;
  onUpdateUser?: (user: UserResponse) => void;
}

export function PerfilView({ user: initialUser, onUpdateUser }: PerfilViewProps) {
  const [user, setUser] = useState<UserResponse | null>(initialUser);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [rachaActual, setRachaActual] = useState<number>(0);
  const [mejorRacha, setMejorRacha] = useState<number>(0);

  // Estados del form
  const [nivel, setNivel] = useState(user?.nivel || "Intermedio");
  const [interesesText, setInteresesText] = useState(user?.intereses?.join(", ") || "");
  const [objetivos, setObjetivos] = useState(user?.objetivos || "");

  useEffect(() => {
    setUser(initialUser);
    if (initialUser) {
      setNivel(initialUser.nivel || "Intermedio");
      setInteresesText(initialUser.intereses?.join(", ") || "");
      setObjetivos(initialUser.objetivos || "");
    }
  }, [initialUser]);

  useEffect(() => {
    const fetchRacha = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;
      try {
        const res = await progresoClient.getResumen(token);
        setRachaActual(res?.racha?.dias_actuales ?? 0);
        setMejorRacha(res?.racha?.mejor_racha ?? 0);
      } catch (err) {
        console.error("Error cargando racha del perfil", err);
      }
    };
    fetchRacha();
  }, []);

  const nombre = user?.nombre?.split(" ")[0] || "Usuario";

  const handleSave = async () => {
    setLoading(true);
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const interestsArray = interesesText.split(",").map(i => i.trim()).filter(i => i !== "");
      
      const payload = {
        nivel,
        intereses: interestsArray,
        objetivos,
      };

      const updatedUser = await auth.updatePerfil(payload, token);
      setUser(updatedUser);
      onUpdateUser?.(updatedUser);
      setIsEditing(false);
      setSaveError(null);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error: any) {
      console.error("Error al guardar perfil", error);
      setSaveError(error?.message || "No se pudieron guardar los cambios del perfil.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setNivel(user?.nivel || "Intermedio");
    setInteresesText(Array.isArray(user?.intereses) ? user.intereses.join(", ") : "");
    setObjetivos(user?.objetivos || "");
    setSaveError(null);
    setIsEditing(false);
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '800px', width: '100%', margin: '0 auto', fontFamily: "'Open Sans', system-ui, sans-serif" }}>
      
      {/* Header Perfil */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: 14,
        padding: '28px 32px',
        marginBottom: 24,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
        flexWrap: 'wrap',
        gap: 16
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{
            width: 64,
            height: 64,
            borderRadius: "50%",
            background: "#EFF6FF",
            border: "2px solid #DBEAFE",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
            fontWeight: 700,
            color: "#2563EB",
            textTransform: "uppercase",
            flexShrink: 0
          }}>
            {user?.nombre ? user.nombre.substring(0, 2) : "US"}
          </div>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: "#0F172A", margin: "0 0 4px" }}>
              {user?.nombre || nombre}
            </h1>
            <p style={{ margin: 0, color: "#64748B", fontSize: 13 }}>{user?.email}</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {isEditing && (
            <button
              type="button"
              onClick={handleCancelEdit}
              disabled={loading}
              style={{
                background: "#FFFFFF",
                border: "1px solid #CBD5E1",
                color: "#475569",
                padding: "9px 16px",
                borderRadius: 8,
                cursor: loading ? "not-allowed" : "pointer",
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              Cancelar
            </button>
          )}
          <button 
            style={{
              background: isEditing ? "#0F172A" : "#FFFFFF",
              border: isEditing ? "none" : "1px solid #CBD5E1",
              color: isEditing ? "#FFFFFF" : "#0F172A",
              padding: "9px 18px",
              borderRadius: 8,
              cursor: loading ? "not-allowed" : "pointer",
              fontWeight: 600,
              fontSize: 13,
              transition: "all 0.15s ease",
              display: "inline-flex",
              alignItems: "center",
              gap: 6
            }}
            onClick={() => {
              if (isEditing) {
                handleSave();
              } else {
                setSaveError(null);
                setIsEditing(true);
              }
            }}
            disabled={loading}
            onMouseEnter={e => {
              if (!isEditing) {
                e.currentTarget.style.background = '#F8FAFC';
                e.currentTarget.style.borderColor = '#94A3B8';
              }
            }}
            onMouseLeave={e => {
              if (!isEditing) {
                e.currentTarget.style.background = '#FFFFFF';
                e.currentTarget.style.borderColor = '#CBD5E1';
              }
            }}
          >
            {loading ? "Guardando..." : isEditing ? "Guardar cambios" : "Editar perfil"}
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#065F46', padding: '10px 14px', borderRadius: 10, fontSize: 13, fontWeight: 600, marginBottom: 16 }}>
          Perfil actualizado correctamente.
        </div>
      )}
      {saveError && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', padding: '10px 14px', borderRadius: 10, fontSize: 13, marginBottom: 16 }}>
          {saveError}
        </div>
      )}

      {/* Grid de contenido */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
        
        {/* Nivel General */}
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 12,
          padding: 24,
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}>
          <h3 style={{ margin: '0 0 8px', fontSize: 12, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>
            Nivel general
          </h3>
          {isEditing ? (
            <select
              value={nivel}
              onChange={e => setNivel(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: 8,
                background: '#FFFFFF',
                border: '1px solid #CBD5E1',
                color: '#0F172A',
                fontSize: 14,
                outline: 'none'
              }}
            >
              <option value="Principiante">Principiante</option>
              <option value="Intermedio">Intermedio</option>
              <option value="Avanzado">Avanzado</option>
            </select>
          ) : (
            <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0F172A' }}>
              {user?.nivel || "Intermedio"}
            </p>
          )}
        </div>

        {/* Logros / Racha */}
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 12,
          padding: 24,
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 12, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>
              Racha actual
            </h3>
            <div style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: '#FEF3C7',
              color: '#D97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 3z" />
              </svg>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 20, fontWeight: 700, color: '#0F172A' }}>
              {rachaActual} {rachaActual === 1 ? "día activo" : "días activos"}
            </span>
            {mejorRacha > 0 && (
              <span style={{ fontSize: 12, color: '#64748B' }}>
                Mejor racha: {mejorRacha} {mejorRacha === 1 ? "día" : "días"}
              </span>
            )}
          </div>
        </div>

        {/* Intereses */}
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 12,
          padding: 24,
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          gridColumn: '1 / -1'
        }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 12, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>
            Áreas de interés
          </h3>
          {isEditing ? (
            <div>
              <input
                type="text"
                value={interesesText}
                onChange={e => setInteresesText(e.target.value)}
                placeholder="Ej. Python, Machine Learning, Matemáticas, React"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: 8,
                  background: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  color: '#0F172A',
                  fontSize: 14,
                  outline: 'none'
                }}
              />
              <span style={{ display: 'block', fontSize: 12, color: '#64748B', marginTop: 6 }}>
                Separa cada interés con una coma
              </span>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {user?.intereses && user.intereses.length > 0 ? (
                user.intereses.map(interes => (
                  <span key={interes} style={{
                    background: '#EFF6FF',
                    color: '#1D4ED8',
                    border: '1px solid #DBEAFE',
                    padding: '4px 12px',
                    borderRadius: 16,
                    fontSize: 13,
                    fontWeight: 600
                  }}>
                    {interes}
                  </span>
                ))
              ) : (
                <span style={{ color: '#64748B', fontSize: 13 }}>No has configurado intereses aún.</span>
              )}
            </div>
          )}
        </div>

        {/* Objetivos */}
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 12,
          padding: 24,
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          gridColumn: '1 / -1'
        }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 12, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>
            Objetivos de aprendizaje
          </h3>
          {isEditing ? (
            <textarea
              value={objetivos}
              onChange={e => setObjetivos(e.target.value)}
              placeholder="¿Qué metas o proyectos deseas alcanzar con tus estudios?"
              rows={3}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: 8,
                background: '#FFFFFF',
                border: '1px solid #CBD5E1',
                color: '#0F172A',
                fontSize: 14,
                outline: 'none',
                resize: 'vertical'
              }}
            />
          ) : (
            <p style={{ margin: 0, fontSize: 14, color: '#334155', lineHeight: 1.6 }}>
              {user?.objetivos || <span style={{ color: '#64748B' }}>Aún no has definido tus metas de estudio.</span>}
            </p>
          )}
        </div>

      </div>
    </div>
  );
}
