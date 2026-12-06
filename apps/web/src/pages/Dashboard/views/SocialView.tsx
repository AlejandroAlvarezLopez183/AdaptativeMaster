import React, { useEffect, useState } from "react";
import {
  BusquedaSesionesResponse,
  CompaneroSugerido,
  SesionDetalleResponse,
  SesionListItem,
  sesionesClient,
} from "@adaptativemaster/shared";
import { SocialLobby } from "./Social/SocialLobby";
import { SalaEnVivo } from "./Social/SalaEnVivo";

interface SocialViewProps {
  user?: any;
}

export function SocialView({ user }: SocialViewProps) {
  const token = localStorage.getItem("token") || "";

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [noticeMsg, setNoticeMsg] = useState("");
  const [salaNotice, setSalaNotice] = useState("");

  // Estado del Lobby
  const [matchmaking, setMatchmaking] = useState<BusquedaSesionesResponse | null>(null);
  const [salasPublicas, setSalasPublicas] = useState<SesionListItem[]>([]);
  const [misSesiones, setMisSesiones] = useState<SesionListItem[]>([]);
  const [creandoSala, setCreandoSala] = useState(false);
  const [uniendoseSala, setUniendoseSala] = useState(false);

  // Sala activa (si existe, renderiza SalaEnVivo)
  const [salaActual, setSalaActual] = useState<SesionDetalleResponse | null>(null);

  const cargarDatosLobby = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const [busquedaData, salasData, misSesionesData] = await Promise.all([
        sesionesClient.buscarCompaneros(token).catch(() => null),
        sesionesClient.listarSalas(token).catch(() => []),
        sesionesClient.listarMisSesiones(token).catch(() => []),
      ]);
      if (busquedaData) setMatchmaking(busquedaData);
      if (salasData) setSalasPublicas(salasData);
      if (misSesionesData) setMisSesiones(misSesionesData);
    } catch {
      setErrorMsg("No se pudieron cargar los datos de estudio colaborativo.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatosLobby();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCrearSala = async (tema: string) => {
    setCreandoSala(true);
    setErrorMsg("");
    setNoticeMsg("");
    try {
      const nuevaSala = await sesionesClient.crearSala(token, tema);
      setSalaNotice("");
      setSalaActual(nuevaSala);
    } catch (err: any) {
      setErrorMsg(err.message || "Error al crear la sala de estudio.");
    } finally {
      setCreandoSala(false);
    }
  };

  const handleUnirsePorCodigo = async (codigo: string) => {
    setUniendoseSala(true);
    setErrorMsg("");
    setNoticeMsg("");
    try {
      const sala = await sesionesClient.unirsePorCodigo(token, codigo);
      setSalaNotice("");
      setSalaActual(sala);
    } catch (err: any) {
      setErrorMsg(err.message || "No se pudo acceder a la sala con ese código.");
    } finally {
      setUniendoseSala(false);
    }
  };

  const handleEntrarASala = async (codigo: string) => {
    setLoading(true);
    setErrorMsg("");
    setNoticeMsg("");
    try {
      const sala = await sesionesClient.unirsePorCodigo(token, codigo);
      setSalaNotice("");
      setSalaActual(sala);
    } catch (err: any) {
      setErrorMsg(err.message || "Error al entrar a la sala.");
    } finally {
      setLoading(false);
    }
  };

  const handleFinalizarSalaDesdeLobby = async (sesionId: string) => {
    setErrorMsg("");
    try {
      await sesionesClient.finalizarSala(token, sesionId);
      setNoticeMsg("Sala finalizada correctamente.");
      await cargarDatosLobby();
      setTimeout(() => setNoticeMsg(""), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || "No se pudo finalizar la sala.");
    }
  };

  const handleInvitarCompanero = async (companero: CompaneroSugerido) => {
    const tema = `Estudio de ${companero.tag_interes || "Equipo"} con ${companero.nombre}`;
    setCreandoSala(true);
    setErrorMsg("");
    try {
      const nuevaSala = await sesionesClient.crearSala(token, tema);
      try {
        await navigator.clipboard.writeText(nuevaSala.codigo_invitacion);
        setSalaNotice(
          `Código ${nuevaSala.codigo_invitacion} copiado al portapapeles. Compártelo con ${companero.nombre} para que se una.`
        );
      } catch {
        setSalaNotice(
          `Comparte el código ${nuevaSala.codigo_invitacion} con ${companero.nombre} para que se una.`
        );
      }
      setSalaActual(nuevaSala);
    } catch (err: any) {
      setErrorMsg(err.message || "No se pudo crear la sala de invitación.");
    } finally {
      setCreandoSala(false);
    }
  };

  const handleSalirDeSala = (mensajeAviso?: string) => {
    setSalaActual(null);
    if (mensajeAviso) {
      setNoticeMsg(mensajeAviso);
      setTimeout(() => setNoticeMsg(""), 5000);
    }
    cargarDatosLobby();
  };

  if (salaActual) {
    return (
      <SalaEnVivo
        user={user}
        token={token}
        salaInicial={salaActual}
        noticeInicial={salaNotice}
        onSalir={handleSalirDeSala}
      />
    );
  }

  return (
    <SocialLobby
      user={user}
      loading={loading}
      errorMsg={errorMsg}
      noticeMsg={noticeMsg}
      matchmaking={matchmaking}
      salasPublicas={salasPublicas}
      misSesiones={misSesiones}
      creandoSala={creandoSala}
      uniendoseSala={uniendoseSala}
      onRefresh={cargarDatosLobby}
      onCrearSala={handleCrearSala}
      onUnirsePorCodigo={handleUnirsePorCodigo}
      onEntrarASala={handleEntrarASala}
      onFinalizarSalaDesdeLobby={handleFinalizarSalaDesdeLobby}
      onInvitarCompanero={handleInvitarCompanero}
    />
  );
}
