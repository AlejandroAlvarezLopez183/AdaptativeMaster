import React, { useState } from "react";

interface HelpTopic {
  id: string;
  label: string;
  desc: string;
  items: { q: string; a: string }[];
  icon: React.ReactNode;
}

export function AyudaView() {
  const [selectedId, setSelectedId] = useState<string>("faq");
  const [reporteEnviado, setReporteEnviado] = useState(false);
  const [reporteAsunto, setReporteAsunto] = useState("");
  const [reporteDetalle, setReporteDetalle] = useState("");

  const opciones: HelpTopic[] = [
    {
      id: "faq",
      label: "Preguntas frecuentes",
      desc: "Respuestas a dudas comunes sobre rutas, lecciones y progreso.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      ),
      items: [
        {
          q: "¿Cómo creo una ruta adaptada a mi nivel?",
          a: "Ve a Mi aprendizaje y haz clic en 'Nueva ruta personalizada'. El asistente de 6 pasos te pedirá tema, nivel, tiempo disponible, objetivo y estilo; después podrás editar el temario antes de confirmarlo.",
        },
        {
          q: "¿Cómo funciona @tutor dentro de una sala colaborativa?",
          a: "Escribe @tutor seguido de tu pregunta en el chat de la sala o usa el botón @tutor. La IA responderá para todo el equipo tomando en cuenta el tema, el chat reciente y la pizarra.",
        },
        {
          q: "¿Cómo gano XP y mantengo mi racha?",
          a: "Al completar lecciones, exámenes, minijuegos y sesiones colaborativas finalizadas (+35 XP), tu experiencia y racha diaria se actualizan automáticamente en Mi progreso.",
        },
      ],
    },
    {
      id: "reporte",
      label: "Reportar un problema",
      desc: "Envíanos detalles si encontraste un error en una lección o evaluación.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
          <line x1="4" y1="22" x2="4" y2="15" />
        </svg>
      ),
      items: [],
    },
    {
      id: "seguridad",
      label: "Seguridad y accesos",
      desc: "Información sobre cómo protegemos tu cuenta y credenciales.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      ),
      items: [
        {
          q: "¿Cómo cambio mi contraseña?",
          a: "Ingresa a Configuración desde el menú lateral y abre la pestaña Seguridad para actualizar tu contraseña con verificación de tu clave actual.",
        },
        {
          q: "¿Cómo se protege mi sesión?",
          a: "Todas las rutas privadas requieren autenticación mediante token JWT y las contraseñas se almacenan cifradas con hash seguro en el servidor.",
        },
      ],
    },
    {
      id: "privacidad",
      label: "Privacidad de datos",
      desc: "Conoce el tratamiento de tus datos y preferencias de privacidad.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4F46E5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      ),
      items: [
        {
          q: "¿Quién puede ver mis rutas y chats con el Tutor IA?",
          a: "Tus rutas, progreso y conversaciones privadas con el Tutor IA son estrictamente personales. Solo las salas colaborativas a las que te unas o crees son visibles para otros estudiantes.",
        },
        {
          q: "¿Puedo eliminar mi historial de chats o rutas?",
          a: "Sí. Puedes borrar cualquier conversación desde el panel 'Mis chats' en Tutor IA o eliminar rutas completas desde Mi aprendizaje.",
        },
      ],
    },
    {
      id: "contacto",
      label: "Contacto y soporte",
      desc: "Habla con nuestro equipo de asistencia técnica o sugerencias.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
          <polyline points="22,6 12,13 2,6" />
        </svg>
      ),
      items: [
        {
          q: "Correo de soporte técnico",
          a: "Escríbenos a soporte@adaptativemaster.com indicando el módulo y los pasos para reproducir tu consulta.",
        },
        {
          q: "Horario de atención",
          a: "Lunes a viernes de 9:00 a 18:00 (hora local). Tiempo estimado de respuesta: menor a 24 horas hábiles.",
        },
      ],
    },
  ];

  const activeTopic = opciones.find((o) => o.id === selectedId) || opciones[0];

  const handleSubmitReporte = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reporteAsunto.trim() || !reporteDetalle.trim()) return;
    const subject = encodeURIComponent(`[Adaptative Master] ${reporteAsunto.trim()}`);
    const body = encodeURIComponent(reporteDetalle.trim());
    window.location.href = `mailto:soporte@adaptativemaster.com?subject=${subject}&body=${body}`;
    setReporteEnviado(true);
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '900px', width: '100%', margin: '0 auto', fontFamily: "'Open Sans', system-ui, sans-serif" }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: "#0F172A", margin: "0 0 6px", letterSpacing: "-0.01em" }}>
          Centro de ayuda
        </h1>
        <p style={{ color: "#64748B", margin: 0, fontSize: 14 }}>
          Selecciona una categoría para consultar guías rápidas o enviar un reporte.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 24 }}>
        {opciones.map((opc) => {
          const isSelected = opc.id === selectedId;
          return (
            <button
              key={opc.id}
              type="button"
              onClick={() => {
                setSelectedId(opc.id);
                setReporteEnviado(false);
              }}
              style={{
                background: isSelected ? '#EFF6FF' : '#FFFFFF',
                border: `1.5px solid ${isSelected ? '#2563EB' : '#E2E8F0'}`,
                borderRadius: 12,
                padding: 18,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                textAlign: 'left',
                boxShadow: isSelected ? '0 2px 8px rgba(37,99,235,0.1)' : '0 1px 3px rgba(0,0,0,0.03)',
              }}
            >
              <div style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: isSelected ? '#FFFFFF' : '#F8FAFC',
                border: '1px solid #E2E8F0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {opc.icon}
              </div>
              <div>
                <h3 style={{ fontSize: 14.5, fontWeight: 700, color: '#0F172A', margin: '0 0 4px' }}>
                  {opc.label}
                </h3>
                <p style={{ fontSize: 12.5, color: '#64748B', margin: 0, lineHeight: 1.45 }}>
                  {opc.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Panel de contenido real de la categoría seleccionada */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: 14,
        padding: '24px 26px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
      }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: '#0F172A', margin: '0 0 16px' }}>
          {activeTopic.label}
        </h2>

        {activeTopic.id === "reporte" ? (
          reporteEnviado ? (
            <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#065F46', borderRadius: 10, padding: '14px 16px', fontSize: 13.5, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div>
                <strong>Borrador de correo preparado.</strong> Si tu cliente de correo no se abrió automáticamente, escríbenos a <strong>soporte@adaptativemaster.com</strong> con los detalles del problema.
              </div>
              <button
                type="button"
                onClick={() => {
                  setReporteEnviado(false);
                  setReporteAsunto("");
                  setReporteDetalle("");
                }}
                style={{ alignSelf: 'flex-start', background: '#FFFFFF', border: '1px solid #A7F3D0', color: '#065F46', borderRadius: 6, padding: '6px 12px', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
              >
                Redactar otro reporte
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitReporte} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                  Módulo o asunto
                </label>
                <input
                  type="text"
                  required
                  value={reporteAsunto}
                  onChange={(e) => setReporteAsunto(e.target.value)}
                  placeholder="Ej. Error al cargar evaluación o video de lección"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 13.5, outline: 'none', boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                  Describe lo ocurrido
                </label>
                <textarea
                  required
                  rows={4}
                  value={reporteDetalle}
                  onChange={(e) => setReporteDetalle(e.target.value)}
                  placeholder="Indica qué estabas haciendo y qué resultado esperabas..."
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 13.5, outline: 'none', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' }}
                />
              </div>
              <button
                type="submit"
                style={{ alignSelf: 'flex-start', background: '#2563EB', color: '#FFFFFF', border: 'none', borderRadius: 8, padding: '10px 18px', fontSize: 13.5, fontWeight: 600, cursor: 'pointer' }}
              >
                Enviar reporte
              </button>
            </form>
          )
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {activeTopic.items.map((item, i) => (
              <div key={i} style={{ padding: '14px 16px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A', marginBottom: 5 }}>
                  {item.q}
                </div>
                <div style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.55 }}>
                  {item.a}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
