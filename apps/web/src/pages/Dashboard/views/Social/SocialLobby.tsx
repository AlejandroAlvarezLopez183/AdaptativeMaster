import React, { useState } from "react";
import {
  BusquedaSesionesResponse,
  CompaneroSugerido,
  SesionListItem,
} from "@adaptativemaster/shared";

interface SocialLobbyProps {
  user?: any;
  loading: boolean;
  errorMsg: string;
  noticeMsg: string;
  matchmaking: BusquedaSesionesResponse | null;
  salasPublicas: SesionListItem[];
  misSesiones: SesionListItem[];
  creandoSala: boolean;
  uniendoseSala: boolean;
  onRefresh: () => void;
  onCrearSala: (tema: string) => Promise<boolean | void>;
  onUnirsePorCodigo: (codigo: string) => Promise<boolean | void>;
  onEntrarASala: (codigo: string) => Promise<void>;
  onFinalizarSalaDesdeLobby: (sesionId: string) => Promise<void>;
  onVerResumenSesion: (sesionId: string) => Promise<void>;
  onInvitarCompanero: (companero: CompaneroSugerido) => Promise<void>;
}

export function SocialLobby({
  user,
  loading,
  errorMsg,
  noticeMsg,
  matchmaking,
  salasPublicas,
  misSesiones,
  creandoSala,
  uniendoseSala,
  onRefresh,
  onCrearSala,
  onUnirsePorCodigo,
  onEntrarASala,
  onFinalizarSalaDesdeLobby,
  onVerResumenSesion,
  onInvitarCompanero,
}: SocialLobbyProps) {
  const [lobbyTab, setLobbyTab] = useState<"salas" | "mis_sesiones" | "companeros">("salas");
  const [searchSalas, setSearchSalas] = useState("");
  const [filtroMisSesiones, setFiltroMisSesiones] = useState<"todas" | "activa" | "finalizada">("todas");
  const [codigoUnirse, setCodigoUnirse] = useState("");
  const [showCrearModal, setShowCrearModal] = useState(false);
  const [temaNuevo, setTemaNuevo] = useState("");
  const [finalizandoId, setFinalizandoId] = useState<string | null>(null);
  const [confirmFinalizarId, setConfirmFinalizarId] = useState<string | null>(null);

  const sesionActivaPropia = misSesiones.find((s) => s.estado === "activa");
  const companeros = matchmaking?.companeros_sugeridos || [];

  const salasFiltradas = salasPublicas.filter((s) => {
    if (!searchSalas.trim()) return true;
    const q = searchSalas.toLowerCase();
    return (
      s.tema.toLowerCase().includes(q) ||
      s.creador_nombre.toLowerCase().includes(q) ||
      s.codigo_invitacion.toLowerCase().includes(q)
    );
  });

  const misSesionesFiltradas = misSesiones.filter((s) => {
    if (filtroMisSesiones === "todas") return true;
    return s.estado === filtroMisSesiones;
  });

  const handleSubmitCrear = async (e: React.FormEvent) => {
    e.preventDefault();
    const tema = temaNuevo.trim() || "Estudio Colaborativo";
    const ok = await onCrearSala(tema);
    if (ok !== false) {
      setTemaNuevo("");
      setShowCrearModal(false);
    }
  };

  const handleSubmitUnirse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codigoUnirse.trim()) return;
    const ok = await onUnirsePorCodigo(codigoUnirse.trim());
    if (ok !== false) {
      setCodigoUnirse("");
    }
  };

  const handleFinalizarClick = (sesionId: string) => {
    setConfirmFinalizarId(sesionId);
  };

  const ejecutarFinalizarSala = async () => {
    if (!confirmFinalizarId) return;
    const sesionId = confirmFinalizarId;
    setConfirmFinalizarId(null);
    setFinalizandoId(sesionId);
    try {
      await onFinalizarSalaDesdeLobby(sesionId);
    } finally {
      setFinalizandoId(null);
    }
  };

  return (
    <div
      className="animate-fade-in"
      style={{
        maxWidth: 1120,
        margin: "0 auto",
        paddingBottom: 40,
        fontFamily: "'Open Sans', system-ui, sans-serif",
      }}
    >
      {/* Cabecera compacta y accionable */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: 16,
          padding: "24px 28px",
          marginBottom: 20,
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div>
            <h1
              style={{
                fontSize: 24,
                fontWeight: 800,
                color: "#0F172A",
                margin: "0 0 4px",
                letterSpacing: "-0.02em",
              }}
            >
              Estudio Colaborativo
            </h1>
            <p style={{ fontSize: 13.5, color: "#64748B", margin: 0 }}>
              Aprende en tiempo real con chat en vivo, pizarra compartida, Pomodoro grupal y retos generados con IA.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {/* Formulario rápido: Unirse por código */}
            <form
              onSubmit={handleSubmitUnirse}
              style={{
                display: "flex",
                alignItems: "center",
                background: "#F8FAFC",
                border: "1px solid #CBD5E1",
                borderRadius: 9,
                padding: "3px 4px 3px 12px",
                gap: 6,
              }}
            >
              <input
                type="text"
                placeholder="Código (ej. ABC-123)"
                value={codigoUnirse}
                onChange={(e) => setCodigoUnirse(e.target.value.toUpperCase())}
                style={{
                  border: "none",
                  background: "transparent",
                  outline: "none",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#0F172A",
                  width: 145,
                  letterSpacing: "0.04em",
                }}
              />
              <button
                type="submit"
                disabled={uniendoseSala || !codigoUnirse.trim()}
                style={{
                  background: codigoUnirse.trim() ? "#0F172A" : "#E2E8F0",
                  color: codigoUnirse.trim() ? "#FFFFFF" : "#94A3B8",
                  border: "none",
                  borderRadius: 7,
                  padding: "7px 12px",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: uniendoseSala || !codigoUnirse.trim() ? "not-allowed" : "pointer",
                }}
              >
                {uniendoseSala ? "..." : "Unirse"}
              </button>
            </form>

            {/* Botón principal: Crear sala */}
            <button
              onClick={() => setShowCrearModal(true)}
              style={{
                background: "#2563EB",
                color: "#FFFFFF",
                border: "none",
                borderRadius: 9,
                padding: "10px 18px",
                fontSize: 13.5,
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                boxShadow: "0 2px 6px rgba(37,99,235,0.22)",
              }}
            >
              <span style={{ fontSize: 16, lineHeight: 1 }}>+</span> Crear sala
            </button>
          </div>
        </div>
      </div>

      {/* Banner de sesión activa para reingreso rápido */}
      {sesionActivaPropia && (
        <div
          style={{
            background: "#EFF6FF",
            border: "1px solid #BFDBFE",
            borderRadius: 14,
            padding: "14px 20px",
            marginBottom: 18,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: "#10B981",
                flexShrink: 0,
              }}
            />
            <div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#1D4ED8",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Tu última sesión activa
              </div>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: "#0F172A" }}>
                {sesionActivaPropia.tema}{" "}
                <span style={{ fontSize: 12, fontFamily: "monospace", color: "#475569" }}>
                  ({sesionActivaPropia.codigo_invitacion})
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {user && sesionActivaPropia.creador_id === user.id && (
              <button
                onClick={() => handleFinalizarClick(sesionActivaPropia.id)}
                disabled={finalizandoId === sesionActivaPropia.id}
                style={{
                  background: "#FFFFFF",
                  color: "#DC2626",
                  border: "1px solid #FECACA",
                  borderRadius: 8,
                  padding: "8px 13px",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {finalizandoId === sesionActivaPropia.id ? "Cerrando..." : "Finalizar"}
              </button>
            )}
            <button
              onClick={() => onEntrarASala(sesionActivaPropia.codigo_invitacion)}
              style={{
                background: "#2563EB",
                color: "#FFFFFF",
                border: "none",
                borderRadius: 8,
                padding: "8px 16px",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Volver a la sala →
            </button>
          </div>
        </div>
      )}

      {/* Avisos y errores */}
      {noticeMsg && (
        <div
          style={{
            background: "#ECFDF5",
            border: "1px solid #A7F3D0",
            color: "#065F46",
            padding: "11px 16px",
            borderRadius: 10,
            marginBottom: 16,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          ✓ {noticeMsg}
        </div>
      )}
      {errorMsg && (
        <div
          style={{
            background: "#FEF2F2",
            border: "1px solid #FECACA",
            color: "#DC2626",
            padding: "11px 16px",
            borderRadius: 10,
            marginBottom: 16,
            fontSize: 13,
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Navegación por Pestañas del Lobby */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          borderBottom: "1px solid #E2E8F0",
          marginBottom: 20,
        }}
      >
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[
            { id: "salas", label: "Salas activas", count: salasPublicas.length },
            { id: "mis_sesiones", label: "Mis sesiones", count: misSesiones.length },
            { id: "companeros", label: "Compañeros", count: companeros.length },
          ].map((tab) => {
            const active = lobbyTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setLobbyTab(tab.id as any)}
                style={{
                  background: "transparent",
                  border: "none",
                  borderBottom: active ? "2.5px solid #2563EB" : "2.5px solid transparent",
                  color: active ? "#1D4ED8" : "#64748B",
                  padding: "10px 14px",
                  fontSize: 13.5,
                  fontWeight: active ? 700 : 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 7,
                  marginBottom: -1,
                }}
              >
                <span>{tab.label}</span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "1px 7px",
                    borderRadius: 10,
                    background: active ? "#EFF6FF" : "#F1F5F9",
                    color: active ? "#2563EB" : "#64748B",
                  }}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          style={{
            background: "#FFFFFF",
            border: "1px solid #E2E8F0",
            color: "#475569",
            borderRadius: 8,
            padding: "6px 12px",
            fontSize: 12,
            fontWeight: 600,
            cursor: loading ? "wait" : "pointer",
            marginBottom: 8,
          }}
        >
          {loading ? "Actualizando..." : "↻ Actualizar"}
        </button>
      </div>

      {/* ── PESTAÑA 1: SALAS PÚBLICAS ACTIVAS ── */}
      {lobbyTab === "salas" && (
        <div>
          <div style={{ marginBottom: 16, maxWidth: 360 }}>
            <input
              type="text"
              placeholder="Buscar sala por tema, creador o código..."
              value={searchSalas}
              onChange={(e) => setSearchSalas(e.target.value)}
              style={{
                width: "100%",
                padding: "9px 14px",
                borderRadius: 9,
                border: "1px solid #CBD5E1",
                background: "#FFFFFF",
                fontSize: 13,
                color: "#0F172A",
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>

          {salasFiltradas.length === 0 ? (
            <div
              style={{
                background: "#FFFFFF",
                border: "1px dashed #CBD5E1",
                borderRadius: 14,
                padding: "40px 24px",
                textAlign: "center",
              }}
            >
              <p style={{ color: "#64748B", fontSize: 14, margin: "0 0 14px" }}>
                {searchSalas
                  ? `No se encontraron salas activas para "${searchSalas}".`
                  : "No hay salas públicas abiertas en este momento."}
              </p>
              <button
                onClick={() => setShowCrearModal(true)}
                style={{
                  background: "#2563EB",
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: 8,
                  padding: "9px 18px",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                + Abrir la primera sala
              </button>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))",
                gap: 16,
              }}
            >
              {salasFiltradas.map((sala) => (
                <div
                  key={sala.id}
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #E2E8F0",
                    borderRadius: 12,
                    padding: "18px 20px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 14,
                    boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: 8,
                      }}
                    >
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          fontSize: 11,
                          fontWeight: 700,
                          color: "#059669",
                          background: "#ECFDF5",
                          border: "1px solid #A7F3D0",
                          padding: "2px 8px",
                          borderRadius: 10,
                        }}
                      >
                        ● En vivo · {sala.participantes_count} conectados
                      </span>
                      <span
                        style={{
                          fontSize: 11.5,
                          fontFamily: "monospace",
                          fontWeight: 700,
                          color: "#64748B",
                        }}
                      >
                        {sala.codigo_invitacion}
                      </span>
                    </div>
                    <h3 style={{ margin: "0 0 4px", fontSize: 15.5, fontWeight: 700, color: "#0F172A" }}>
                      {sala.tema}
                    </h3>
                    <p style={{ margin: 0, fontSize: 12.5, color: "#64748B" }}>
                      Creada por <strong>{sala.creador_nombre}</strong>
                    </p>
                  </div>

                  <button
                    onClick={() => onEntrarASala(sala.codigo_invitacion)}
                    style={{
                      background: "#0F172A",
                      color: "#FFFFFF",
                      border: "none",
                      borderRadius: 8,
                      padding: "9px 14px",
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Entrar a la sala →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── PESTAÑA 2: MIS SESIONES ── */}
      {lobbyTab === "mis_sesiones" && (
        <div>
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            {[
              { id: "todas", label: "Todas" },
              { id: "activa", label: "Activas" },
              { id: "finalizada", label: "Finalizadas" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFiltroMisSesiones(f.id as any)}
                style={{
                  background: filtroMisSesiones === f.id ? "#0F172A" : "#FFFFFF",
                  color: filtroMisSesiones === f.id ? "#FFFFFF" : "#475569",
                  border: "1px solid #CBD5E1",
                  borderRadius: 16,
                  padding: "5px 14px",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          {misSesionesFiltradas.length === 0 ? (
            <div
              style={{
                background: "#FFFFFF",
                border: "1px dashed #CBD5E1",
                borderRadius: 14,
                padding: "36px 24px",
                textAlign: "center",
                color: "#64748B",
                fontSize: 14,
              }}
            >
              Aún no tienes sesiones en esta categoría.
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                gap: 14,
              }}
            >
              {misSesionesFiltradas.map((s) => {
                const estaActiva = s.estado === "activa";
                const esCreador = user && s.creador_id === user.id;
                return (
                  <div
                    key={s.id}
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #E2E8F0",
                      borderRadius: 12,
                      padding: "16px 18px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          marginBottom: 6,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 10,
                            background: estaActiva ? "#ECFDF5" : "#F1F5F9",
                            color: estaActiva ? "#059669" : "#64748B",
                            border: `1px solid ${estaActiva ? "#A7F3D0" : "#E2E8F0"}`,
                          }}
                        >
                          {estaActiva ? "● Activa" : "Finalizada"}
                        </span>
                        <span style={{ fontSize: 11.5, fontFamily: "monospace", fontWeight: 700, color: "#64748B" }}>
                          {s.codigo_invitacion}
                        </span>
                      </div>

                      <div style={{ fontSize: 14.5, fontWeight: 700, color: "#0F172A", marginBottom: 4 }}>
                        {s.tema}
                      </div>
                      <div style={{ fontSize: 12, color: "#64748B" }}>
                        {esCreador ? "Creada por ti" : `Creada por ${s.creador_nombre}`} ·{" "}
                        {new Date(s.creada_en).toLocaleDateString("es-MX", { day: "numeric", month: "short" })}
                      </div>
                    </div>

                    {estaActiva ? (
                      <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                        <button
                          onClick={() => onEntrarASala(s.codigo_invitacion)}
                          style={{
                            flex: 1,
                            background: "#0F172A",
                            color: "#FFFFFF",
                            border: "none",
                            borderRadius: 7,
                            padding: "8px 12px",
                            fontSize: 12.5,
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          Reingresar →
                        </button>
                        {esCreador && (
                          <button
                            onClick={() => handleFinalizarClick(s.id)}
                            disabled={finalizandoId === s.id}
                            style={{
                              background: "#FEF2F2",
                              color: "#DC2626",
                              border: "1px solid #FECACA",
                              borderRadius: 7,
                              padding: "8px 12px",
                              fontSize: 12.5,
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            {finalizandoId === s.id ? "..." : "Finalizar"}
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        onClick={() => onVerResumenSesion(s.id)}
                        style={{
                          marginTop: 4,
                          background: "#EFF6FF",
                          color: "#1D4ED8",
                          border: "1px solid #BFDBFE",
                          borderRadius: 7,
                          padding: "8px 12px",
                          fontSize: 12.5,
                          fontWeight: 600,
                          cursor: "pointer",
                          alignSelf: "flex-start",
                        }}
                      >
                        Ver resumen
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── PESTAÑA 3: COMPAÑEROS SUGERIDOS ── */}
      {lobbyTab === "companeros" && (
        <div>
          {companeros.length === 0 ? (
            <div
              style={{
                background: "#FFFFFF",
                border: "1px dashed #CBD5E1",
                borderRadius: 14,
                padding: "40px 24px",
                textAlign: "center",
              }}
            >
              <p style={{ color: "#334155", fontSize: 15, fontWeight: 600, margin: "0 0 6px" }}>
                Aún no hay otros estudiantes disponibles en tu área
              </p>
              <p style={{ color: "#64748B", fontSize: 13.5, margin: "0 0 16px" }}>
                Crea una sala y comparte tu código de invitación con tus compañeros de clase.
              </p>
              <button
                onClick={() => setShowCrearModal(true)}
                style={{
                  background: "#2563EB",
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: 8,
                  padding: "9px 18px",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                + Crear sala y obtener código
              </button>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))",
                gap: 16,
              }}
            >
              {companeros.map((comp) => (
                <div
                  key={comp.id}
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #E2E8F0",
                    borderRadius: 12,
                    padding: "18px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 14,
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                      <div
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: "50%",
                          background: "#EFF6FF",
                          border: "1px solid #DBEAFE",
                          color: "#2563EB",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 13,
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {comp.nombre.slice(0, 2).toUpperCase()}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>
                          {comp.nombre}
                        </div>
                        <div style={{ fontSize: 12, color: "#64748B" }}>Nivel {comp.nivel}</div>
                      </div>
                    </div>
                    <span
                      style={{
                        display: "inline-block",
                        background: "#F1F5F9",
                        color: "#475569",
                        padding: "3px 9px",
                        borderRadius: 6,
                        fontSize: 11.5,
                        fontWeight: 600,
                      }}
                    >
                      {comp.tag_interes}
                    </span>
                  </div>

                  <button
                    onClick={() => onInvitarCompanero(comp)}
                    style={{
                      background: "#F8FAFC",
                      border: "1px solid #CBD5E1",
                      color: "#1D4ED8",
                      borderRadius: 8,
                      padding: "8px 12px",
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Crear sala y copiar código →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal: Crear nueva sala */}
      {showCrearModal && (
        <div
          className="modal-backdrop-in"
          onClick={() => !creandoSala && setShowCrearModal(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            className="modal-card-in"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#FFFFFF",
              borderRadius: 16,
              border: "1px solid #E2E8F0",
              padding: "26px 24px",
              width: "100%",
              maxWidth: 440,
              boxShadow: "0 20px 40px rgba(15,23,42,0.18)",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 700, color: "#0F172A" }}>
              Crear nueva sala de estudio
            </h3>
            <p style={{ margin: "0 0 18px", fontSize: 13.5, color: "#64748B", lineHeight: 1.5 }}>
              Define el tema principal. La IA podrá generar retos colaborativos basados en este tema.
            </p>
            <form onSubmit={handleSubmitCrear}>
              <label
                style={{
                  display: "block",
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: "#334155",
                  marginBottom: 6,
                }}
              >
                Tema o materia
              </label>
              <input
                type="text"
                autoFocus
                placeholder="Ej. Python desde cero, Cálculo integral, FastAPI..."
                value={temaNuevo}
                onChange={(e) => setTemaNuevo(e.target.value)}
                disabled={creandoSala}
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: "1px solid #CBD5E1",
                  fontSize: 14,
                  color: "#0F172A",
                  outline: "none",
                  boxSizing: "border-box",
                  marginBottom: 18,
                }}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowCrearModal(false)}
                  disabled={creandoSala}
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #CBD5E1",
                    color: "#475569",
                    borderRadius: 8,
                    padding: "9px 16px",
                    fontSize: 13.5,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creandoSala}
                  style={{
                    background: "#2563EB",
                    border: "none",
                    color: "#FFFFFF",
                    borderRadius: 8,
                    padding: "9px 18px",
                    fontSize: 13.5,
                    fontWeight: 600,
                    cursor: creandoSala ? "wait" : "pointer",
                  }}
                >
                  {creandoSala ? "Creando..." : "Crear sala →"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmación antes de finalizar sala desde el lobby */}
      {confirmFinalizarId && (
        <div
          className="modal-backdrop-in"
          onClick={() => setConfirmFinalizarId(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            className="modal-card-in"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#FFFFFF",
              borderRadius: 14,
              border: "1px solid #E2E8F0",
              maxWidth: 420,
              width: "100%",
              padding: "22px 24px",
              boxShadow: "0 20px 40px rgba(15, 23, 42, 0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 8px", fontSize: 17, fontWeight: 700, color: "#0F172A" }}>
              ¿Finalizar esta sala de estudio?
            </h3>
            <p style={{ margin: "0 0 18px", fontSize: 13.5, color: "#475569", lineHeight: 1.55 }}>
              Se cerrará la sala para todos los participantes conectados, se generará el resumen automático con IA y se otorgará +35 XP al equipo.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setConfirmFinalizarId(null)}
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #CBD5E1",
                  color: "#475569",
                  borderRadius: 8,
                  padding: "8px 16px",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={ejecutarFinalizarSala}
                style={{
                  background: "#DC2626",
                  border: "none",
                  color: "#FFFFFF",
                  borderRadius: 8,
                  padding: "8px 16px",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Sí, finalizar sala
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

