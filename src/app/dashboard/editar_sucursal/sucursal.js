"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FaSave,
  FaCheckCircle,
  FaExclamationTriangle,
  FaBuilding,
  FaMapMarkerAlt,
  FaPhone,
  FaChevronDown,
  FaGlobe,
  FaEnvelope,
  FaUser,
  FaIdCard,
  FaStore,
  FaBars,
  FaCheck,
  FaTimes,
  FaExchangeAlt
} from "react-icons/fa";
import Sidebar from "../components/sidebar";
import Footer from "../components/footer";
import Navbar from "../components/navbar";

import { API_BASE_URL } from "@/lib/api";
import { useCatalogos } from "@/hooks/useCatalogos";

// Expresiones regulares para validación
const NAME_REGEX = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü0-9\s\-\.\,]+$/;
const PHONE_REGEX = /^[0-9\-\+\(\)\s]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Límites de caracteres
const LIMITES = {
  NOMBRE: 100,
  TELEFONO: 20,
  COMPLEMENTO: 255,
  ACTIVIDAD: 100,
  DEPARTAMENTO: 2,
  MUNICIPIO: 4
};

export default function Sucursal({ sucursal, user, hasHaciendaToken, haciendaStatus }) {
  const router = useRouter();
  const {
    departamentos: departamentosCatalogo,
    municipios: municipiosCatalogo,
    codactividad: codactividadCatalogo,
  } = useCatalogos();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [loading, setLoading] = useState(!sucursal);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [okMsg, setOkMsg] = useState("");
  const [departamentoOptions, setDepartamentoOptions] = useState([]);
  const [municipioOptions, setMunicipioOptions] = useState([]);
  const [actividadOptions, setActividadOptions] = useState([]);
  const [filteredMunicipios, setFilteredMunicipios] = useState([]);
  const [detalleUsuario, setDetalleUsuario] = useState(null);
  const [permisosSucursal, setPermisosSucursal] = useState([]);
  const [sucursalesEmpresa, setSucursalesEmpresa] = useState([]);
  const [sucursalSeleccionada, setSucursalSeleccionada] = useState(
    sucursal?.idsucursal ?? user?.idsucursal ?? ""
  );
  const [cambiandoSucursal, setCambiandoSucursal] = useState(false);
  const [errorSucursalSwitch, setErrorSucursalSwitch] = useState("");
  const [transicionSucursal, setTransicionSucursal] = useState("");

  const [form, setForm] = useState({
    nombre: sucursal?.nombre ?? "",
    telefono: sucursal?.telefono ?? "",
    complemento: sucursal?.complemento ?? "",
    tipoestablecimiento: sucursal?.tipoestablecimiento ?? "",
    codestablemh: sucursal?.codestablemh ?? "",
    codpuntoventamh: sucursal?.codpuntoventamh ?? "",
    codpuntoventa: sucursal?.codpuntoventa ?? "",
    departamento: sucursal?.departamento ?? "",
    municipio: sucursal?.municipio ?? ""
  });

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth < 768) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);

    return () => {
      window.removeEventListener("resize", checkMobile);
    };
  }, []);

  // Cargar detalle_usuario existente
  useEffect(() => {
    let cancel = false;
    async function loadDetalleUsuario() {
      try {
        const res = await fetch(`${API_BASE_URL}/detalle-usuario/getAll`, {
          method: "GET",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });
        
        if (res.status === 401) {
          router.push("/auth/login");
          return;
        }
        
        const body = await res.json();
        if (!res.ok) {
          throw new Error(body?.error ?? body?.message ?? "No se pudo cargar los detalles de usuario.");
        }
        
        if (!cancel) {
          const detallesData = body.data || body;
          // Buscar si existe un detalle para el usuario actual
          const usuarioId = sucursal?.usuarioid || user.idusuario;
          const detalleExistente = Array.isArray(detallesData) 
            ? detallesData.find(detalle => detalle.id_usuario === usuarioId)
            : null;
          
          if (detalleExistente) {
            setDetalleUsuario(detalleExistente);
            
            // Extraer permisos si existen
            if (detalleExistente.permisos && Array.isArray(detalleExistente.permisos)) {
              setPermisosSucursal(detalleExistente.permisos);
            }
          }
        }
      } catch (e) {
        if (!cancel) console.error("Error al cargar detalle_usuario:", e.message);
      }
    }
    
    if (sucursal || user.idusuario) {
      loadDetalleUsuario();
    }
    
    return () => {
      cancel = true;
    };
  }, [sucursal, user.idusuario, router]);

  useEffect(() => {
    let cancel = false;
    async function loadDetalleUsuarioEspecifico() {
      try {
        const usuarioId = sucursal?.usuarioid || user.idusuario;
        const res = await fetch(`${API_BASE_URL}/detalle-usuario/usuario/${usuarioId}`, {
          method: "GET",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });
        
        if (res.status === 401) {
          router.push("/auth/login");
          return;
        }
        
        const body = await res.json();
        if (!res.ok) {
          throw new Error(body?.error ?? body?.message ?? "No se pudo cargar los detalles de usuario.");
        }
        
        if (!cancel) {
          if (Array.isArray(body) && body.length > 0) {
            const usuarioData = body[0];
            setDetalleUsuario(usuarioData);
            console.log("Detalle-usuario específico cargado:", usuarioData);
            
            if (usuarioData.permisos && Array.isArray(usuarioData.permisos)) {
              setPermisosSucursal(usuarioData.permisos);
            } else {
              setPermisosSucursal([]);
            }
          }
        }
      } catch (e) {
        if (!cancel) console.error("Error al cargar detalle-usuario específico:", e.message);
        setPermisosSucursal([]);
      }
    }
    
    if (sucursal || user.idusuario) {
      loadDetalleUsuarioEspecifico();
    }
    
    return () => {
      cancel = true;
    };
  }, [sucursal, user.idusuario, router]);

  useEffect(() => {
    let cancel = false;
    async function load() {
      if (sucursal) return;
      try {
        setLoading(true);
        setError("");
        const res = await fetch(`${API_BASE}/sucursal/getById/${user.idsucursal}`, {
          method: "GET",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });
        if (res.status === 401) {
          router.push("/auth/login");
          return;
        }
        const body = await res.json();
        if (!res.ok) {
          throw new Error(body?.error ?? body?.message ?? "No se pudo cargar la sucursal.");
        }
        if (!cancel) {
          const sucursalData = body.data || body;
          setForm({
            nombre: sucursalData.nombre ?? "",
            telefono: sucursalData.telefono ?? "",
            complemento: sucursalData.complemento ?? "",
            tipoestablecimiento: sucursalData.tipoestablecimiento ?? "",
            codestablemh: sucursalData.codestablemh ?? "",
            codpuntoventamh: sucursalData.codpuntoventamh ?? "",
            codpuntoventa: sucursalData.codpuntoventa ?? "",
            departamento: sucursalData.departamento ?? "",
            municipio: sucursalData.municipio ?? ""
          });
        }
      } catch (e) {
        if (!cancel) setError(e.message || "Error al cargar la sucursal.");
      } finally {
        if (!cancel) setLoading(false);
      }
    }
    load();
    return () => {
      cancel = true;
    };
  }, [sucursal, user.idsucursal, router]);

  useEffect(() => {
    if (sucursal) {
      setForm({
        nombre: sucursal.nombre ?? "",
        telefono: sucursal.telefono ?? "",
        complemento: sucursal.complemento ?? "",
        tipoestablecimiento: sucursal.tipoestablecimiento ?? "",
        codestablemh: sucursal.codestablemh ?? "",
        codpuntoventamh: sucursal.codpuntoventamh ?? "",
        codpuntoventa: sucursal.codpuntoventa ?? "",
        departamento: sucursal.departamento ?? "",
        municipio: sucursal.municipio ?? ""
      });
    }
  }, [sucursal]);

  useEffect(() => {
    setSucursalSeleccionada(sucursal?.idsucursal ?? user?.idsucursal ?? "");
  }, [sucursal?.idsucursal, user?.idsucursal]);

  useEffect(() => {
    let cancel = false;
    const empresaId = sucursal?.usuarioid || user?.id;

    async function cargarSucursales() {
      if (!empresaId) return;
      try {
        const res = await fetch(`${API_BASE_URL}/sucursal/usuario/${empresaId}`, {
          method: "GET",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });
        if (!res.ok) return;
        const body = await res.json();
        const list = Array.isArray(body?.data) ? body.data : (Array.isArray(body) ? body : []);
        if (!cancel) setSucursalesEmpresa(list);
      } catch (e) {
        console.error("Error al cargar sucursales de la empresa:", e);
      }
    }

    cargarSucursales();
    return () => {
      cancel = true;
    };
  }, [sucursal?.usuarioid, user?.id]);

  const handleCambiarSucursal = async () => {
    const target = Number(sucursalSeleccionada);
    if (!Number.isInteger(target)) return;

    const activa = Number(sucursal?.idsucursal ?? user?.idsucursal);
    if (target === activa) return;

    setCambiandoSucursal(true);
    setErrorSucursalSwitch("");
    try {
      const res = await fetch(`${API_BASE_URL}/sucursal/switch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ idsucursal: target }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body?.ok === false) {
        throw new Error(body?.mensaje || body?.error || "No se pudo cambiar de sucursal.");
      }
      if (body?.sucursal) {
        localStorage.setItem("sucursal", JSON.stringify(body.sucursal));
      }

      const nombre =
        body?.sucursal?.nombre ||
        sucursalesEmpresa.find((s) => Number(s.idsucursal) === target)?.nombre ||
        "la sucursal";
      setTransicionSucursal(nombre);
      setTimeout(() => window.location.reload(), 1500);
      return;
    } catch (e) {
      setErrorSucursalSwitch(e.message || "No se pudo cambiar de sucursal.");
    } finally {
      setCambiandoSucursal(false);
    }
  };

  const hasChanges = useMemo(() => {
    if (!sucursal) return false;
    
    const sucursalChanges = (
      form.nombre.trim() !== (sucursal.nombre ?? "").trim() ||
      form.telefono.trim() !== (sucursal.telefono ?? "").trim() ||
      form.complemento.trim() !== (sucursal.complemento ?? "").trim() ||
      form.tipoestablecimiento.trim() !== (sucursal.tipoestablecimiento ?? "").trim() ||
      form.codestablemh.trim() !== (sucursal.codestablemh ?? "").trim() ||
      form.codpuntoventamh.trim() !== (sucursal.codpuntoventamh ?? "").trim() ||
      form.codpuntoventa.trim() !== (sucursal.codpuntoventa ?? "").trim() ||
      form.departamento.trim() !== (sucursal.departamento ?? "").trim() ||
      form.municipio.trim() !== (sucursal.municipio ?? "").trim()
    );

    return sucursalChanges;
  }, [form, sucursal]);

  useEffect(() => {
    setDepartamentoOptions(departamentosCatalogo);
    setMunicipioOptions(municipiosCatalogo);
    setActividadOptions(codactividadCatalogo);

    if (form.departamento) {
      const municipiosFiltrados = municipiosCatalogo.filter(
        m => m.departamento === form.departamento
      );
      setFilteredMunicipios(municipiosFiltrados);
    } else {
      setFilteredMunicipios([]);
    }
  }, [departamentosCatalogo, municipiosCatalogo, codactividadCatalogo, form.departamento]);

  useEffect(() => {
    if (form.departamento) {
      const municipiosFiltrados = municipiosCatalogo.filter(
        m => m.departamento === form.departamento
      );
      setFilteredMunicipios(municipiosFiltrados);
    } else {
      setFilteredMunicipios([]);
      setForm(prev => ({ ...prev, municipio: "" }));
    }
  }, [form.departamento, municipiosCatalogo]);

  const canSubmit = useMemo(() => {
    if (saving) return false;
    if (hasChanges) return true;
    return false;
  }, [saving, hasChanges]);

  function validate() {
    setError("");

    if (!form.nombre.trim()) {
      setError("El nombre de la sucursal es obligatorio.");
      return false;
    }
    if (form.nombre.trim().length > LIMITES.NOMBRE) {
      setError(`El nombre no puede exceder ${LIMITES.NOMBRE} caracteres.`);
      return false;
    }
    if (!NAME_REGEX.test(form.nombre.trim())) {
      setError("El nombre contiene caracteres no válidos.");
      return false;
    }
    
    if (form.telefono && !PHONE_REGEX.test(form.telefono)) {
      setError("El formato del teléfono no es válido.");
      return false;
    }
    if (form.telefono.trim().length > LIMITES.TELEFONO) {
      setError(`El teléfono no puede exceder ${LIMITES.TELEFONO} caracteres.`);
      return false;
    }
    
    if (form.complemento.trim().length > LIMITES.COMPLEMENTO) {
      setError(`El complemento no puede exceder ${LIMITES.COMPLEMENTO} caracteres.`);
      return false;
    }
    
    if (form.codestablemh && form.codestablemh.length !== 4) {
      setError("El código de establecimiento MH debe tener 4 caracteres.");
      return false;
    }
    
    if (form.codpuntoventamh && form.codpuntoventamh.length !== 4) {
      setError("El código de punto de venta MH debe tener 4 caracteres.");
      return false;
    }
    
    return true;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    
    try {
      setSaving(true);
      setError("");
      setOkMsg("");
      
      // Preparar payload para sucursal
      const sucursalPayload = {
        nombre: form.nombre.trim(),
        telefono: form.telefono.trim(),
        complemento: form.complemento.trim(),
        tipoestablecimiento: form.tipoestablecimiento.trim(),
        codestablemh: form.codestablemh.trim(),
        codpuntoventamh: form.codpuntoventamh.trim(),
        codpuntoveta: form.codpuntoventa.trim(),
        departamento: form.departamento.trim(),
        municipio: form.municipio.trim()
      };
      
      Object.keys(sucursalPayload).forEach(key => {
        if (sucursal && sucursalPayload[key] === (sucursal[key] || "")) {
          delete sucursalPayload[key];
        }
      });

      let sucursalUpdated = false;

      // Actualizar sucursal si hay cambios
      if (Object.keys(sucursalPayload).length > 0) {
        const res = await fetch(`${API_BASE}/sucursal/update/${sucursal.idsucursal}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(sucursalPayload),
        });
        
        if (res.status === 401) {
          router.push("/auth/login");
          return;
        }
        
        const body = await res.json();
        if (!res.ok) {
          setError(body?.error ?? body?.message ?? "No se pudo actualizar la sucursal.");
          return;
        }
        
        sucursalUpdated = true;
        
        if (body.data) {
          setForm({
            nombre: body.data.nombre ?? "",
            telefono: body.data.telefono ?? "",
            complemento: body.data.complemento ?? "",
            tipoestablecimiento: body.data.tipoestablecimiento ?? "",
            codestablemh: body.data.codestablemh ?? "",
            codpuntoventamh: body.data.codpuntoventamh ?? "",
            codpuntoventa: body.data.codpuntoventa ?? "",
            departamento: body.data.departamento ?? "",
            municipio: body.data.municipio ?? ""
          });
        }
      }

      // Mostrar mensaje de éxito
      if (sucursalUpdated) {
        setOkMsg("Sucursal actualizada con éxito.");
      } else {
        setOkMsg("No se detectaron cambios para guardar.");
      }
      
    } catch (err) {
      console.error("[sucursal] Error al guardar:", err);
      setError("Error de red al actualizar los datos.");
    } finally {
      setSaving(false);
    }
  }

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  // Función para formatear nombres de permisos
  const formatearPermiso = (permiso) => {
    const permisosFormateados = {
      'ver': 'Ver',
      'editar': 'Editar',
      'eliminar': 'Eliminar',
      'crear': 'Crear',
      'admin': 'Administrar'
    };
    
    return permisosFormateados[permiso] || permiso.charAt(0).toUpperCase() + permiso.slice(1);
  };

  if (loading) {
    return (
      <div className="flex flex-col h-screen bg-gradient-to-br from-indigo-50 to-blue-50 overflow-hidden">
        {isMobile && sidebarOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-30"
            onClick={() => setSidebarOpen(false)}
          ></div>
        )}

        <div className="flex flex-1 h-full">
          <Sidebar sidebarOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

          <div className="flex-1 flex flex-col min-w-0">
                <Navbar 
                    user={user}
                    hasHaciendaToken={hasHaciendaToken}
                    haciendaStatus={haciendaStatus}
                    onToggleSidebar={toggleSidebar}
                    sidebarOpen={sidebarOpen}
                />

            <div className="flex-1 flex items-center justify-center">
              <div className="animate-spin h-12 w-12 border-4 border-blue-500 border-t-transparent rounded-full"></div>
            </div>

            <Footer />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-indigo-50 to-blue-50 overflow-hidden">
      <div className="flex flex-1 h-full">
        <Sidebar sidebarOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Navbar 
              user={user}
              hasHaciendaToken={hasHaciendaToken}
              haciendaStatus={haciendaStatus}
              onToggleSidebar={toggleSidebar}
              sidebarOpen={sidebarOpen}
          />

          <div className="flex-1 overflow-y-auto p-4 md:p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
              <div className="flex items-center">
                <h2 className="text-2xl font-bold text-gray-800 tracking-tight">
                  Información de Sucursal
                </h2>
              </div>
              <p className="text-sm text-gray-600">
                {user.rol === "admin" ? "Puedes editar los datos de la sucursal." : "Solo lectura."}
              </p>
            </div>

            {sucursalesEmpresa.length > 1 && (
              <div className="bg-white rounded-lg shadow-md p-4 md:p-6 mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                  <FaExchangeAlt className="text-blue-500" /> Sucursal activa
                </h2>
                <p className="text-sm text-gray-600 mb-3">
                  Cambia la sucursal con la que se emiten facturas y se muestran los datos.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
                  <select
                    value={sucursalSeleccionada}
                    onChange={(e) => setSucursalSeleccionada(e.target.value)}
                    disabled={cambiandoSucursal}
                    className="w-full sm:max-w-md rounded-md border border-gray-300 px-3 py-2 text-gray-900 bg-white outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100"
                  >
                    {sucursalesEmpresa.map((s) => (
                      <option key={s.idsucursal} value={s.idsucursal}>
                        {s.nombre} ({s.codestablemh || "-"} / {s.codpuntoventamh || "-"})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleCambiarSucursal}
                    disabled={
                      cambiandoSucursal ||
                      Number(sucursalSeleccionada) === Number(sucursal?.idsucursal ?? user?.idsucursal)
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-white font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <FaExchangeAlt />
                    {cambiandoSucursal ? "Cambiando..." : "Usar esta sucursal"}
                  </button>
                </div>
                {errorSucursalSwitch && (
                  <p className="mt-3 text-sm text-red-600">{errorSucursalSwitch}</p>
                )}
              </div>
            )}

            {/* Mensajes */}
            {okMsg && (
              <div className="flex items-center gap-2 rounded-md border border-green-200 bg-green-50 p-3 text-green-800 mb-6">
                <FaCheckCircle className="h-4 w-4" />
                <span className="text-sm">{okMsg}</span>
              </div>
            )}
            
            {error && (
              <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-800 mb-6">
                <FaExclamationTriangle className="h-4 w-4" />
                <span className="text-sm">{error}</span>
              </div>
            )}

            {/* Formulario de Sucursal */}
            <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-4 md:p-6 w-full max-w-full overflow-x-hidden">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FaBuilding className="text-blue-500" /> Datos de la Sucursal
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="min-w-0">
                  <Label>ID Sucursal</Label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FaBuilding className="h-4 w-4 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      value={sucursal?.idsucursal || ""}
                      disabled
                      className="w-full rounded-md border border-gray-300 pl-10 pr-3 py-2 text-gray-500 bg-gray-100"
                    />
                  </div>
                </div>

                <div className="min-w-0">
                  <Label>Nombre de la Sucursal *</Label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FaBuilding className="h-4 w-4 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      value={form.nombre}
                      onChange={(e) => setForm({...form, nombre: e.target.value})}
                      maxLength={LIMITES.NOMBRE}
                      required
                      disabled={user.rol !== "admin"}
                      className="w-full rounded-md border border-gray-300 pl-10 pr-3 py-2 text-gray-900 outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <Help>{form.nombre.length}/{LIMITES.NOMBRE} caracteres</Help>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="min-w-0">
                  <Label>Teléfono</Label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FaPhone className="h-4 w-4 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      value={form.telefono}
                      onChange={(e) => setForm({...form, telefono: e.target.value})}
                      maxLength={LIMITES.TELEFONO}
                      disabled={user.rol !== "admin"}
                      className="w-full rounded-md border border-gray-300 pl-10 pr-3 py-2 text-gray-900 outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <Help>{form.telefono.length}/{LIMITES.TELEFONO} caracteres</Help>
                </div>

                <div className="min-w-0">
                  <Label>Complemento/Dirección</Label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FaMapMarkerAlt className="h-4 w-4 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      value={form.complemento}
                      onChange={(e) => setForm({...form, complemento: e.target.value})}
                      maxLength={LIMITES.COMPLEMENTO}
                      disabled={user.rol !== "admin"}
                      className="w-full rounded-md border border-gray-300 pl-10 pr-3 py-2 text-gray-900 outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <Help>{form.complemento.length}/{LIMITES.COMPLEMENTO} caracteres</Help>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="min-w-0">
                  <Label>Tipo de Establecimiento</Label>
                  <input
                    type="text"
                    value={form.tipoestablecimiento}
                    onChange={(e) => setForm({...form, tipoestablecimiento: e.target.value})}
                    disabled={user.rol !== "admin"}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="min-w-0">
                  <Label>Código Establecimiento MH</Label>
                  <input
                    type="text"
                    value={form.codestablemh}
                    onChange={(e) => setForm({...form, codestablemh: e.target.value})}
                    maxLength={4}
                    disabled={user.rol !== "admin"}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="min-w-0">
                  <Label>Código Punto Venta MH</Label>
                  <input
                    type="text"
                    value={form.codpuntoventamh}
                    onChange={(e) => setForm({...form, codpuntoventamh: e.target.value})}
                    maxLength={4}
                    disabled={user.rol !== "admin"}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="min-w-0">
                  <Label>Código Punto Venta</Label>
                  <input
                    type="text"
                    value={form.codpuntoventa}
                    onChange={(e) => setForm({...form, codpuntoventa: e.target.value})}
                    disabled={user.rol !== "admin"}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="min-w-0">
                  <Label>Departamento</Label>
                  <div className="relative">
                    <select
                      value={form.departamento}
                      onChange={(e) => setForm({...form, departamento: e.target.value})}
                      disabled={user.rol !== "admin"}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:ring-1 focus:ring-blue-500 appearance-none"
                    >
                      <option value="">Seleccionar departamento</option>
                      {departamentoOptions.map((depto) => (
                        <option key={depto.codigo} value={depto.codigo}>
                          {depto.codigo} - {depto.nombre}
                        </option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                      <FaChevronDown className="h-4 w-4 text-gray-400" />
                    </div>
                  </div>
                </div>

                <div className="min-w-0">
                  <Label>Municipio</Label>
                  <div className="relative">
                    <select
                      value={form.municipio}
                      onChange={(e) => setForm({...form, municipio: e.target.value})}
                      disabled={user.rol !== "admin" || !form.departamento}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:ring-1 focus:ring-blue-500 appearance-none"
                    >
                      <option value="">Seleccionar municipio</option>
                      {form.municipio && !filteredMunicipios.some((mun) => mun.codigo === form.municipio) && (
                        <option value={form.municipio}>
                          {form.municipio} - Municipio guardado fuera del catálogo actual
                        </option>
                      )}
                      {filteredMunicipios.map((mun) => (
                        <option key={mun.codigo} value={mun.codigo}>
                          {mun.codigo} - {mun.nombre}
                        </option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                      <FaChevronDown className="h-4 w-4 text-gray-400" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Sección de Actividades Económicas - SOLO LECTURA */}
              {detalleUsuario && (
                <div className="border-t border-gray-200 pt-6 mt-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <FaStore className="text-green-500" /> Actividades Económicas Registradas
                  </h2>
                  <p className="text-sm text-gray-600 mb-4">
                    Información de actividades económicas configuradas para esta sucursal.
                  </p>

                  {/* Actividad 1 */}
                  {detalleUsuario.codactividad1 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div className="min-w-0">
                        <Label>Código de Actividad 1</Label>
                        <input
                          type="text"
                          value={detalleUsuario.codactividad1}
                          disabled
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-500 bg-gray-100"
                        />
                      </div>

                      <div className="min-w-0">
                        <Label>Descripción de Actividad 1</Label>
                        <input
                          type="text"
                          value={detalleUsuario.desactividad1}
                          disabled
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-500 bg-gray-100"
                        />
                      </div>
                    </div>
                  )}

                  {/* Actividad 2 */}
                  {detalleUsuario.codactividad2 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div className="min-w-0">
                        <Label>Código de Actividad 2</Label>
                        <input
                          type="text"
                          value={detalleUsuario.codactividad2}
                          disabled
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-500 bg-gray-100"
                        />
                      </div>

                      <div className="min-w-0">
                        <Label>Descripción de Actividad 2</Label>
                        <input
                          type="text"
                          value={detalleUsuario.desactividad2}
                          disabled
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-500 bg-gray-100"
                        />
                      </div>
                    </div>
                  )}

                  {/* Actividad 3 */}
                  {detalleUsuario.codactividad3 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                      <div className="min-w-0">
                        <Label>Código de Actividad 3</Label>
                        <input
                          type="text"
                          value={detalleUsuario.codactividad3}
                          disabled
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-500 bg-gray-100"
                        />
                      </div>

                      <div className="min-w-0">
                        <Label>Descripción de Actividad 3</Label>
                        <input
                          type="text"
                          value={detalleUsuario.desactividad3}
                          disabled
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-500 bg-gray-100"
                        />
                      </div>
                    </div>
                  )}

                  {!detalleUsuario.codactividad1 && !detalleUsuario.codactividad2 && !detalleUsuario.codactividad3 && (
                    <div className="text-center py-4 text-gray-500">
                      No hay actividades económicas registradas para esta sucursal.
                    </div>
                  )}
                </div>
              )}

              {/* Nueva Sección: Secciones habilitadas para la sucursal */}
              <div className="border-t border-gray-200 pt-6 mt-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <FaCheck className="text-purple-500" /> Secciones habilitadas para la sucursal
                </h2>
                <p className="text-sm text-gray-600 mb-4">
                  Permisos y funcionalidades disponibles para esta sucursal.
                </p>

                {permisosSucursal && permisosSucursal.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {permisosSucursal.map((permiso, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-md"
                      >
                        <FaCheck className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium text-green-800">
                          {formatearPermiso(permiso)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-gray-500">
                    No se han configurado permisos específicos para esta sucursal.
                  </div>
                )}
              </div>

              {/* Footer acciones */}
              <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => router.push("/dashboard")}
                  className="rounded-md bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-300 order-2 sm:order-1"
                >
                  Volver al Dashboard
                </button>
                {user.rol === "admin" && (
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium text-white order-1 sm:order-2 ${
                      canSubmit ? "bg-blue-600 hover:bg-blue-700" : "bg-blue-300 cursor-not-allowed"
                    }`}
                  >
                    <FaSave /> {saving ? "Guardando..." : "Guardar cambios"}
                  </button>
                )}
              </div>
            </form>
          </div>

          <Footer />
        </div>
      </div>

      {transicionSucursal && (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900">
          <div className="flex flex-col items-center gap-5">
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-blue-600/30 flex items-center justify-center border border-blue-500/30">
                <FaStore className="text-blue-300 text-2xl" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center border-2 border-blue-900">
                <FaExchangeAlt className="text-white text-[10px]" />
              </div>
            </div>

            <div className="text-center">
              <p className="text-blue-200 text-sm font-medium mb-1">Cambiando a</p>
              <p className="text-white text-lg font-bold">{transicionSucursal}</p>
            </div>

            <div className="flex items-center gap-2">
              <svg className="h-5 w-5 animate-spin text-blue-400" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <p className="text-blue-300 text-xs">Preparando sistema...</p>
            </div>

            <div className="w-48 h-1 bg-blue-700/50 rounded-full overflow-hidden mt-2">
              <div className="h-full w-1/2 bg-blue-400 rounded-full animate-pulse" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Label({ children }) {
  return (
    <label className="block text-sm font-medium text-gray-700 mb-1">
      {children}
    </label>
  );
}

function Help({ children }) {
  return <p className="text-xs text-gray-500 mt-1">{children}</p>;
}
