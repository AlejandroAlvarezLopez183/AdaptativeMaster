import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { sesionesClient, } from "@adaptativemaster/shared";
import { SocialLobby } from "./Social/SocialLobby";
import { SalaEnVivo } from "./Social/SalaEnVivo";
import { ResumenSesionModal } from "./Social/ResumenSesionModal";
export function SocialView({ user }) {
    const token = localStorage.getItem("token") || "";
    const [searchParams, setSearchParams] = useSearchParams();
    const salaCodigoUrl = searchParams.get("sala");
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");
    const [noticeMsg, setNoticeMsg] = useState("");
    const [salaNotice, setSalaNotice] = useState("");
    // Estado del Lobby
    const [matchmaking, setMatchmaking] = useState(null);
    const [salasPublicas, setSalasPublicas] = useState([]);
    const [misSesiones, setMisSesiones] = useState([]);
    const [creandoSala, setCreandoSala] = useState(false);
    const [uniendoseSala, setUniendoseSala] = useState(false);
    // Sala activa y modal de resumen IA
    const [salaActual, setSalaActual] = useState(null);
    const [resumenModal, setResumenModal] = useState(null);
    const cargarDatosLobby = async () => {
        setLoading(true);
        setErrorMsg("");
        try {
            const [busqRes, salasRes, misRes] = await Promise.allSettled([
                sesionesClient.buscarCompaneros(token),
                sesionesClient.listarSalas(token),
                sesionesClient.listarMisSesiones(token),
            ]);
            if (busqRes.status === "fulfilled")
                setMatchmaking(busqRes.value);
            if (salasRes.status === "fulfilled")
                setSalasPublicas(salasRes.value);
            if (misRes.status === "fulfilled")
                setMisSesiones(misRes.value);
            if (busqRes.status === "rejected" &&
                salasRes.status === "rejected" &&
                misRes.status === "rejected") {
                setErrorMsg("No se pudieron cargar los datos de estudio colaborativo. Revisa tu conexión.");
            }
        }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        cargarDatosLobby();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    // Sincronizar sala activa con ?sala=CODIGO (soporte para F5 y botón Atrás del navegador)
    useEffect(() => {
        if (!salaCodigoUrl) {
            if (salaActual)
                setSalaActual(null);
            return;
        }
        if (salaActual?.codigo_invitacion === salaCodigoUrl)
            return;
        let cancelled = false;
        setLoading(true);
        sesionesClient
            .unirsePorCodigo(token, salaCodigoUrl)
            .then((sala) => {
            if (!cancelled)
                setSalaActual(sala);
        })
            .catch(() => {
            if (!cancelled) {
                setSearchParams({}, { replace: true });
                setErrorMsg("La sala ya no está disponible o fue finalizada.");
            }
        })
            .finally(() => {
            if (!cancelled)
                setLoading(false);
        });
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [salaCodigoUrl]);
    const abrirSala = (sala) => {
        setSalaActual(sala);
        setSearchParams({ sala: sala.codigo_invitacion });
    };
    const handleCrearSala = async (tema) => {
        setCreandoSala(true);
        setErrorMsg("");
        setNoticeMsg("");
        try {
            const nuevaSala = await sesionesClient.crearSala(token, tema);
            setSalaNotice("");
            abrirSala(nuevaSala);
            return true;
        }
        catch (err) {
            setErrorMsg(err.message || "Error al crear la sala de estudio.");
            return false;
        }
        finally {
            setCreandoSala(false);
        }
    };
    const handleUnirsePorCodigo = async (codigo) => {
        setUniendoseSala(true);
        setErrorMsg("");
        setNoticeMsg("");
        try {
            const sala = await sesionesClient.unirsePorCodigo(token, codigo);
            setSalaNotice("");
            abrirSala(sala);
            return true;
        }
        catch (err) {
            setErrorMsg(err.message || "No se pudo acceder a la sala con ese código.");
            return false;
        }
        finally {
            setUniendoseSala(false);
        }
    };
    const handleEntrarASala = async (codigo) => {
        setLoading(true);
        setErrorMsg("");
        setNoticeMsg("");
        try {
            const sala = await sesionesClient.unirsePorCodigo(token, codigo);
            setSalaNotice("");
            abrirSala(sala);
        }
        catch (err) {
            setErrorMsg(err.message || "Error al entrar a la sala.");
        }
        finally {
            setLoading(false);
        }
    };
    const handleFinalizarSalaDesdeLobby = async (sesionId) => {
        setErrorMsg("");
        try {
            const resumen = await sesionesClient.finalizarSala(token, sesionId);
            setResumenModal(resumen);
            await cargarDatosLobby();
        }
        catch (err) {
            setErrorMsg(err.message || "No se pudo finalizar la sala.");
        }
    };
    const handleVerResumenSesion = async (sesionId) => {
        setErrorMsg("");
        try {
            const resumen = await sesionesClient.getResumenSala(token, sesionId);
            setResumenModal(resumen);
        }
        catch (err) {
            setErrorMsg(err.message || "No se pudo cargar el resumen de la sesión.");
        }
    };
    const handleInvitarCompanero = async (companero) => {
        const tema = `Estudio de ${companero.tag_interes || "Equipo"} con ${companero.nombre}`;
        setCreandoSala(true);
        setErrorMsg("");
        try {
            const nuevaSala = await sesionesClient.crearSala(token, tema);
            try {
                await navigator.clipboard.writeText(nuevaSala.codigo_invitacion);
                setSalaNotice(`Código ${nuevaSala.codigo_invitacion} copiado al portapapeles. Compártelo con ${companero.nombre} para que se una.`);
            }
            catch {
                setSalaNotice(`Comparte el código ${nuevaSala.codigo_invitacion} con ${companero.nombre} para que se una.`);
            }
            abrirSala(nuevaSala);
        }
        catch (err) {
            setErrorMsg(err.message || "No se pudo crear la sala de invitación.");
        }
        finally {
            setCreandoSala(false);
        }
    };
    const handleSalirDeSala = (mensajeAviso, resumen) => {
        setSalaActual(null);
        setSearchParams({}, { replace: true });
        if (resumen) {
            setResumenModal(resumen);
        }
        else if (mensajeAviso) {
            setNoticeMsg(mensajeAviso);
            setTimeout(() => setNoticeMsg(""), 5000);
        }
        cargarDatosLobby();
    };
    if (salaActual) {
        return (_jsx(SalaEnVivo, { user: user, token: token, salaInicial: salaActual, noticeInicial: salaNotice, onSalir: handleSalirDeSala }));
    }
    return (_jsxs(_Fragment, { children: [_jsx(SocialLobby, { user: user, loading: loading, errorMsg: errorMsg, noticeMsg: noticeMsg, matchmaking: matchmaking, salasPublicas: salasPublicas, misSesiones: misSesiones, creandoSala: creandoSala, uniendoseSala: uniendoseSala, onRefresh: cargarDatosLobby, onCrearSala: handleCrearSala, onUnirsePorCodigo: handleUnirsePorCodigo, onEntrarASala: handleEntrarASala, onFinalizarSalaDesdeLobby: handleFinalizarSalaDesdeLobby, onVerResumenSesion: handleVerResumenSesion, onInvitarCompanero: handleInvitarCompanero }), resumenModal && (_jsx(ResumenSesionModal, { resumen: resumenModal, onClose: () => setResumenModal(null) }))] }));
}
