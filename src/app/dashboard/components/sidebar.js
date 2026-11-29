"use client";
import { useRouter } from "next/navigation";
import Link from "next/link"; 
import Image from "next/image";
import {
  FaHome,
  FaFileInvoiceDollar,
  FaUsers,
  FaChartBar,
  FaCog,
  FaSignOutAlt,
  FaUserAlt,
  FaBuilding,
  FaBoxOpen,
  FaFileContract,
  FaFileInvoice,
  FaFileAlt,
  FaUserTie,
  FaCreditCard,
  FaBook,
  FaChartLine,
  FaEdit,
  FaEye,
  FaBan,
  FaChevronDown,
  FaChevronRight,
  FaArrowCircleUp,
  FaArrowCircleDown,
  FaExclamationTriangle,
  FaTruck,
  FaReceipt,
  FaClipboardList,
  FaHistory,
  FaUserCheck,
  FaFileExport,
  FaTicketAlt,
  FaGlobe,
  FaFilePdf,
  FaWrench,
  FaShoppingCart,
  FaCartPlus,
  FaBriefcase,
  FaStore,
  FaMapMarkerAlt,
  FaHeadset,
  FaExchangeAlt,
  FaCheckCircle,
  FaTimes,
  FaChevronLeft,
  FaBarcode,
  FaGasPump
} from "react-icons/fa";
import logo from "../../../app/images/logoo.png";
import { logout, isAdmin, seleccionarEmpresa, getEmpresasUsuario } from "../../services/auth";
import { addToast } from "./Toast";
import { initSidebarState, setSidebarCollapsed } from "./sidebarState";
import { useState, useEffect } from "react";
import { API_BASE_URL } from "@/lib/api";
import { usePathname } from "next/navigation";

export default function Sidebar({ onOpenPerfil, sidebarOpen, onClose }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [empleado, setEmpleado] = useState(null);
  const [empresa, setEmpresa] = useState(null);
  const [sucursal, setSucursal] = useState(null);
  const [empresaLogo, setEmpresaLogo] = useState(null);
  const [permisos, setPermisos] = useState([]);
  const [loadingPermisos, setLoadingPermisos] = useState(true);
  const [contingenciasPendientes, setContingenciasPendientes] = useState(0);
  const [headerExpanded, setHeaderExpanded] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [hoverExpand, setHoverExpand] = useState(false);
  // Estados para el selector de empresas
  const [showEmpresaSelector, setShowEmpresaSelector] = useState(false);
  const [empresasDisponibles, setEmpresasDisponibles] = useState([]);
  const [cargandoEmpresas, setCargandoEmpresas] = useState(false);
  const [cambiandoEmpresa, setCambiandoEmpresa] = useState(false);
  const [tieneMultiplesEmpresas, setTieneMultiplesEmpresas] = useState(false);
  const [showTransitionLoader, setShowTransitionLoader] = useState(false);
  const [transitionEmpresa, setTransitionEmpresa] = useState(null);
  
  const [openMenus, setOpenMenus] = useState({
    dtes: false,
    facturas: false,
    creditos: false,
    remision: false,
    retencion: false,
    liquidacion: false,
    admin: false,
    consumidorfinal: false,
    contribuyentes: false,
    exportacion: false,
    compras: false,
    soporte: false,
    lotificacion: false,
    gas: false,
  });

  // Detectar si es móvil
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    setCollapsed(initSidebarState());
  }, []);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    setSidebarCollapsed(next);
  };

  const isReallyCollapsed = collapsed && !hoverExpand && !isMobile;

  // Cerrar sidebar al navegar
  const handleNavigation = () => {
    if (onClose) {
      onClose();
    }
  };

  useEffect(() => {
    const empleadoData = localStorage.getItem("empleado");
    const empresaData = localStorage.getItem("empresa");
    const sucursalData = localStorage.getItem("sucursal");
    
    if (empleadoData) {
      const empleadoParsed = JSON.parse(empleadoData);
      setEmpleado(empleadoParsed);
      console.log('Empleado cargado:', empleadoParsed.nombre);
    }
    
    if (empresaData) {
      const empresaParsed = JSON.parse(empresaData);
      setEmpresa(empresaParsed);
      console.log('Empresa cargada:', empresaParsed.nombre);
    }
    
    if (sucursalData) {
      const sucursalParsed = JSON.parse(sucursalData);
      setSucursal(sucursalParsed);
      console.log('✅ Sucursal cargada:', sucursalParsed.nombre);
      console.log('📦 Datos completos sucursal:', sucursalParsed);
    } else {
      console.warn('⚠️ No hay sucursal en localStorage. El backend no la envió o no se guardó correctamente.');
    }
    
    cargarPermisos();
    verificarMultiplesEmpresas();
  }, []);

  useEffect(() => {
    let activo = true;
    let intervalId = null;

    const cargarPendientesContingencia = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/contingencia/pendientes`, {
          credentials: "include",
          cache: "no-store",
        });
        if (!response.ok) return;
        const data = await response.json();
        if (activo && data?.ok) {
          setContingenciasPendientes(Number(data.total) || 0);
        }
      } catch (error) {
        console.error("Error al cargar contingencias pendientes:", error);
      }
    };

    cargarPendientesContingencia();
    intervalId = setInterval(cargarPendientesContingencia, 60000);

    const alVolver = () => cargarPendientesContingencia();
    const alActualizar = () => cargarPendientesContingencia();
    window.addEventListener("focus", alVolver);
    window.addEventListener("contingencia:actualizada", alActualizar);

    return () => {
      activo = false;
      if (intervalId) clearInterval(intervalId);
      window.removeEventListener("focus", alVolver);
      window.removeEventListener("contingencia:actualizada", alActualizar);
    };
  }, [pathname]);

  useEffect(() => {
    let active = true;
    setEmpresaLogo(null);

    const cargarLogoEmpresa = async () => {
      if (!empresa?.id) return;

      try {
        const response = await fetch(`${API_BASE_URL}/usuarios/getLogo/${empresa.id}`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        if (!response.ok) return;

        const data = await response.json();
        let logoSrc = null;
        if (typeof data.logo === "string" && data.logo.startsWith("data:image/")) {
          logoSrc = data.logo;
        } else if (data.logo?.type === "Buffer" && Array.isArray(data.logo.data)) {
          const decoded = new TextDecoder().decode(new Uint8Array(data.logo.data));
          if (decoded.startsWith("data:image/")) logoSrc = decoded;
        }

        if (active) setEmpresaLogo(logoSrc);
      } catch (error) {
        console.error("Error al cargar el logo de la empresa:", error);
      }
    };

    cargarLogoEmpresa();
    return () => {
      active = false;
    };
  }, [empresa?.id]);

  useEffect(() => {
    const handleLogoUpdated = (event) => {
      if (Number(event.detail?.empresaId) !== Number(empresa?.id)) return;
      setEmpresaLogo(event.detail?.logo || null);
    };

    window.addEventListener("empresa-logo-updated", handleLogoUpdated);
    return () => window.removeEventListener("empresa-logo-updated", handleLogoUpdated);
  }, [empresa?.id]);

  const verificarMultiplesEmpresas = async () => {
    try {
      setCargandoEmpresas(true);
      const empresas = await getEmpresasUsuario();
      setEmpresasDisponibles(empresas);
      setTieneMultiplesEmpresas(empresas.length > 1);
      console.log('Empresas disponibles:', empresas.length);
      
      if (empresas.length > 1) {
        console.log('💼 Usuario con múltiples empresas. Puede cambiar usando el botón Cambiar Empresa');
      }
    } catch (error) {
      console.error('Error al verificar empresas:', error);
      setTieneMultiplesEmpresas(false);
    } finally {
      setCargandoEmpresas(false);
    }
  };

  const abrirSelectorEmpresas = () => {
    const cargarEmpresas = async () => {
      setCargandoEmpresas(true);
      try {
        const empresas = await getEmpresasUsuario();
        setEmpresasDisponibles(empresas);
        setShowEmpresaSelector(true);
      } catch (error) {
        console.error('Error al cargar empresas:', error);
      } finally {
        setCargandoEmpresas(false);
      }
    };
    cargarEmpresas();
  };

  const handleCambiarEmpresa = async (empresaSeleccionada) => {
    setCambiandoEmpresa(true);
    try {
      console.log('🔄 Cambiando a empresa:', empresaSeleccionada.empresa.nombre);
      
      const result = await seleccionarEmpresa({
        idEmpleado: empresaSeleccionada.idEmpleado,
        idEmpresa: empresaSeleccionada.idEmpresa,
        idSucursal: empresaSeleccionada.idSucursal
      });
      
      console.log('✅ Resultado cambio:', result);
      
      if (result.success) {
        if (result.empleado) {
          localStorage.setItem("empleado", JSON.stringify(result.empleado));
          setEmpleado(result.empleado);
        }
        if (result.empresa) {
          localStorage.setItem("empresa", JSON.stringify(result.empresa));
          setEmpresa(result.empresa);
        }
        if (result.sucursal) {
          localStorage.setItem("sucursal", JSON.stringify(result.sucursal));
          setSucursal(result.sucursal);
        }
        
        setShowEmpresaSelector(false);
        await cargarPermisos();
        
        setTransitionEmpresa(result.empresa.nombre);
        setShowTransitionLoader(true);
        
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } else {
        console.error('❌ Error en respuesta:', result);
        addToast('Error al cambiar de empresa: ' + (result.mensaje || 'Intenta nuevamente'), "error");
      }
    } catch (error) {
      console.error('❌ Error al cambiar de empresa:', error);
      addToast('Error al cambiar de empresa: ' + (error.message || 'Intenta nuevamente'), "error");
    } finally {
      setCambiandoEmpresa(false);
    }
  };

  useEffect(() => {
    const determineOpenMenu = () => {
      const newOpenMenus = { ...openMenus };
      
      Object.keys(newOpenMenus).forEach(key => {
        newOpenMenus[key] = false;
      });

      if (pathname.includes('/dte_factura') || 
          pathname.includes('/dte_credito') || 
          pathname.includes('/dte_nota_remision') || 
          pathname.includes('/dte_exportacion') || 
          pathname.includes('/dte_liquidacion')) {
        newOpenMenus.dtes = true;
      }
      else if (pathname.includes('/facturas') && 
               !pathname.includes('sujeto_excluido') && 
               !pathname.includes('exportacion')) {
        newOpenMenus.facturas = true;
      }
      else if (pathname.includes('/creditos') || 
               pathname.includes('/nota_debito')) {
        newOpenMenus.creditos = true;
      }
      else if (pathname.includes('/notas_remision') || 
               pathname.includes('/anular_nota_remision')) {
        newOpenMenus.remision = true;
      }
      else if (pathname.includes('/libro_sujeto_excluido') ||
               pathname.includes('/anexo_sujeto_excluido') ||
               pathname.includes('/detalle_documentos_sujeto_excluido')) {
        newOpenMenus.sujetoexcluido = true;
      }
      else if (pathname.includes('/facturas_sujeto_excluido') || 
               pathname.includes('/anular_facturas_sujeto_excluido') ||
               pathname.includes('/sujeto_excluido')) {
        newOpenMenus.sujeto_excluido = true;
      }
      else if (pathname.includes('/liquidacion') || 
               pathname.includes('/comprobantes_liquidacion') ||
               pathname.includes('/anular_liquidacion')) {
        newOpenMenus.liquidacion = true;
      }
      else if (pathname.includes('/exportacion') || 
               pathname.includes('/facturas_exportacion') ||
               pathname.includes('/anular_factura_exportacion')) {
        newOpenMenus.exportacion = true;
      }
      else if (pathname.includes('/contribuyente') || 
               pathname.includes('/libro_contribuyente') ||
               pathname.includes('/anexo_contribuyente') ||
               pathname.includes('/detalle_documentos_contribuyentes')) {
        newOpenMenus.contribuyentes = true;
      }
      else if (pathname.includes('/consumidor_final') || 
               pathname.includes('/libro_consumidor_final') ||
               pathname.includes('/anexo_consumidor_final') ||
               pathname.includes('/detalle_documentos_consumidor_final')) {
        newOpenMenus.consumidorfinal = true;
      }
      else if (pathname.includes('/compras') || 
               pathname.includes('/realizar_compra') ||
               pathname.includes('/registro_compras')) {
        newOpenMenus.compras = true;
      }
      else if (pathname.includes('/soporte')) {
        newOpenMenus.soporte = true;
      }
      else if (pathname.includes('/gas')) {
        newOpenMenus.gas = true;
      }
      else if (pathname.includes('/empleados') || 
               pathname.includes('/productos') || 
               pathname.includes('/clientes') ||
               pathname.includes('/proveedores') ||
               pathname.includes('/inventario') ||
               pathname.includes('/registro-eventos') ||
               pathname.includes('/configurar-pdf') ||
               pathname.includes('/configurar-tickets')) {
        newOpenMenus.admin = true;
      }

      setOpenMenus(newOpenMenus);
    };

    determineOpenMenu();
  }, [pathname]);

  const cargarPermisos = async () => {
    try {
      setLoadingPermisos(true);
      const response = await fetch(`${API_BASE_URL}/permisos/`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      if (response.ok) {
        const data = await response.json();
        setPermisos(data.permisos || []);
      } else {
        console.error('Error al cargar permisos:', response.status);
        setPermisos([]);
      }
    } catch (error) {
      console.error('Error al cargar permisos:', error);
      setPermisos([]);
    } finally {
      setLoadingPermisos(false);
    }
  };

  const tienePermiso = (nombrePermiso) => {
    if (loadingPermisos) return false;
    return permisos.includes(nombrePermiso);
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      localStorage.removeItem("empleado");
      localStorage.removeItem("empresa");
      localStorage.removeItem("sucursal");
      router.push("/auth/login");
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const toggleMenu = (menu) => {
    setOpenMenus((prevState) => ({
      ...prevState,
      [menu]: !prevState[menu],
    }));
  };

  const isActive = (href) => {
    return pathname === href;
  };

  const todosLosMenuItems = [
    { 
      name: "Inicio", 
      icon: <FaHome />, 
      href: "/dashboard",
      permiso: "Inicio" 
    },
    { 
      name: "Realizar Cotización", 
      icon: <FaFileContract />, 
      href: "/dashboard/realizar_cotizacion",
      permiso: "Realizar Cotización" 
    },
    {
      name: "DTES",
      icon: <FaFileInvoiceDollar />,
      href: "#",
      subMenu: [
        { 
          name: "DTE Factura", 
          icon: <FaFileInvoice />, 
          href: "/dashboard/dte_factura",
          permiso: "DTE Factura" 
        },
        {
          name: "DTE Factura (Escaner)",
          icon: <FaBarcode />,
          href: "/dashboard/dte_factura_escaner",
          permiso: "DTE Factura (Escaner)"
        },
        { 
          name: "DTE Crédito", 
          icon: <FaFileContract />, 
          href: "/dashboard/dte_credito",
          permiso: "DTE Crédito" 
        },
        { 
          name: "DTE Nota de Remisión", 
          icon: <FaTruck />, 
          href: "/dashboard/dte_nota_remision",
          permiso: "DTE Nota de Remisión" 
        },
        { 
          name: "DTE Sujeto Excluido", 
          icon: <FaClipboardList />, 
          href: "/dashboard/sujeto_excluido",
          permiso: "DTE Sujeto Excluido" 
        },
        { 
          name: "DTE Exportación", 
          icon: <FaFileExport />, 
          href: "/dashboard/dte_exportacion",
          permiso: "DTE Exportación" 
        },
        { 
          name: "DTE Liquidación", 
          icon: <FaClipboardList />, 
          href: "/dashboard/dte_liquidacion",
          permiso: "DTE Liquidacion" 
        },
      ],
      menuKey: "dtes",
      permiso: "DTES"
    },
    {
      name: "Facturas",
      icon: <FaFileInvoice />,
      href: "#",
      subMenu: [
        { 
          name: "Ver Facturas", 
          icon: <FaEye />, 
          href: "/dashboard/facturas",
          permiso: "Ver Facturas" 
        },
        { 
          name: "Anular Facturas", 
          icon: <FaBan />, 
          href: "/dashboard/anular_facturas",
          permiso: "Anular Facturas" 
        },
      ],
      menuKey: "facturas",
      permiso: "Facturas"
    },
    {
      name: "Créditos",
      icon: <FaCreditCard />,
      href: "#",
      subMenu: [
        { 
          name: "Ver Créditos", 
          icon: <FaEye />, 
          href: "/dashboard/creditos",
          permiso: "Ver Créditos" 
        },
        { 
          name: "Anular Créditos", 
          icon: <FaBan />, 
          href: "/dashboard/anular_creditos",
          permiso: "Anular Créditos" 
        },
        { 
          name: "Enviar Nota de Crédito/Débito", 
          icon: <FaArrowCircleUp />, 
          href: "/dashboard/nota_debito",
          permiso: "Enviar Nota de Crédito/Débito" 
        },
      ],
      menuKey: "creditos",
      permiso: "Créditos"
    },
    {
      name: "Notas de Remisión",
      icon: <FaTruck />,
      href: "#",
      subMenu: [
        { 
          name: "Ver Notas de Remisión", 
          icon: <FaEye />, 
          href: "/dashboard/notas_remision",
          permiso: "Ver Notas de Remisión" 
        },
        { 
          name: "Anular Notas de Remisión", 
          icon: <FaBan />, 
          href: "/dashboard/anular_nota_remision",
          permiso: "Anular Nota de Remision" 
        },
      ],
      menuKey: "remision",
      permiso: "Notas de Remisión"
    },
    {
      name: "Sujeto Excluido",
      icon: <FaClipboardList />,
      href: "#",
      subMenu: [
        { 
          name: "Ver Facturas Sujeto Excluido", 
          icon: <FaEye />, 
          href: "/dashboard/facturas_sujeto_excluido",
          permiso: "Ver Facturas Sujeto Excluido" 
        },
        { 
          name: "Anular Factura Sujeto Excluido", 
          icon: <FaBan />, 
          href: "/dashboard/anular_facturas_sujeto_excluido",
          permiso: "Anular Factura Sujeto Excluido" 
        },
      ],
      menuKey: "sujeto_excluido",
      permiso: "Facturas Sujeto Excluido"
    },
    {
      name: "Liquidación",
      icon: <FaClipboardList />,
      href: "#",
      subMenu: [
        { 
          name: "Ver Comprobantes", 
          icon: <FaEye />, 
          href: "/dashboard/comprobantes_liquidacion",
          permiso: "Ver Comprobantes de Liquidación" 
        },
        { 
          name: "Anular Liquidación", 
          icon: <FaBan />, 
          href: "/dashboard/anular_liquidacion",
          permiso: "Anular Liquidacion" 
        },
      ],
      menuKey: "liquidacion",
      permiso: "Liquidacion"
    },
    {
      name: "Facturas de Exportación",
      icon: <FaGlobe />,
      href: "#",
      subMenu: [
        { 
          name: "Ver Facturas de Exportación", 
          icon: <FaEye />, 
          href: "/dashboard/facturas_exportacion",
          permiso: "Ver Facturas de Exportación" 
        },
        { 
          name: "Anular Facturas de Exportación", 
          icon: <FaBan />, 
          href: "/dashboard/anular_factura_exportacion",
          permiso: "Anular Facturas de Exportación" 
        },
      ],
      menuKey: "exportacion",
      permiso: "Facturas de Exportación"
    },
    { 
      name: "Contingencia", 
      icon: <FaExclamationTriangle />, 
      href: "/dashboard/contingencia",
      permiso: "Contingencia" 
    },
    {
      name: "Ventas a Contribuyentes",
      icon: <FaBook />,
      href: "#",
      subMenu: [
        { 
          name: "Libro de Ventas a Contribuyentes", 
          icon: <FaBook />, 
          href: "/dashboard/libro_contribuyente",
          permiso: "Libro de Ventas a Contribuyentes" 
        },
        { 
          name: "Anexo de Contribuyentes", 
          icon: <FaBook />, 
          href: "/dashboard/anexo_contribuyente",
          permiso: "Anexo de Contribuyentes" 
        },
        { 
          name: "Detalle de Documentos", 
          icon: <FaFilePdf />, 
          href: "/dashboard/detalle_documentos_contribuyentes",
          permiso: "Detalle de Documentos Contribuyentes" 
        },
      ],
      menuKey: "contribuyentes",
      permiso: "Ventas a Contribuyentes"
    },
    {
      name: "Ventas a Consumidor Final",
      icon: <FaBook />,
      href: "#",
      subMenu: [
        { 
          name: "Libro de Ventas a Consumidor Final", 
          icon: <FaBook />, 
          href: "/dashboard/libro_consumidor_final",
          permiso: "Libro de Ventas a Consumidor Final" 
        },
        { 
          name: "Anexo de Consumidor Final", 
          icon: <FaFileAlt />, 
          href: "/dashboard/anexo_consumidor_final",
          permiso: "Anexo de Consumidor Final" 
        },
        { 
          name: "Detalle de Documentos", 
          icon: <FaFilePdf />, 
          href: "/dashboard/detalle_documentos_consumidor_final",
          permiso: "Detalle de Documentos Consumidor Final" 
        },
      ],
      menuKey: "consumidorfinal",
      permiso: "Ventas a Consumidor Final"
    },
    {
      name: "Ventas a Sujeto Excluido",
      icon: <FaBook />,
      href: "#",
      subMenu: [
        { 
          name: "Libro de Ventas a Sujeto Excluido", 
          icon: <FaBook />, 
          href: "/dashboard/libro_sujeto_excluido",
          permiso: "Libro de Ventas a Sujeto Excluido" 
        },
        { 
          name: "Anexo de Sujeto Excluido", 
          icon: <FaFileAlt />, 
          href: "/dashboard/anexo_sujeto_excluido",
          permiso: "Anexo de Sujeto Excluido" 
        },
        { 
          name: "Detalle de Documentos", 
          icon: <FaFilePdf />, 
          href: "/dashboard/detalle_documentos_sujeto_excluido",
          permiso: "Detalle de Documentos Sujeto Excluido" 
        },
      ],
      menuKey: "sujetoexcluido",
      permiso: "Ventas a Sujeto Excluido"
    },
    {
      name: "Compras",
      icon: <FaShoppingCart />,
      href: "#",
      subMenu: [
        {
          name: "Realizar Compra",
          icon: <FaCartPlus />,
          href: "/dashboard/realizar_compra",
          permiso: "Realizar Compras"
        },
        {
          name: "Registro de Compras",
          icon: <FaBook />,
          href: "/dashboard/registro_compras",
          permiso: "Compras"
        },
      ],
      menuKey: "compras",
      permiso: "Compras"
    },
    { 
      name: "Reportes", 
      icon: <FaChartLine />, 
      href: "/dashboard/reportes",
      permiso: "Reportes" 
    },
    {
      name: "Rentabilidad",
      icon: <FaChartBar />,
      href: "/dashboard/rentabilidad",
      permiso: "Rentabilidad"
    },
    {
      name: "Control de Gas",
      icon: <FaGasPump />,
      href: "#",
      subMenu: [
        {
          name: ["vendedor", "vendedorgas"].includes(empleado?.rol) ? "Mi hoja diaria" : "Ventas y cortes",
          icon: <FaReceipt />,
          href: "/dashboard/gas",
          permiso: "Gas - Ventas y caja"
        },
        ...(empleado?.rol === "admin" ? [{
          name: "Inventario de cilindros",
          icon: <FaBoxOpen />,
          href: "/dashboard/gas/inventario",
          permiso: "Gas - Inventario"
        }] : []),
      ],
      menuKey: "gas",
      permiso: "Control de Gas"
    },
    {
      name: "Lotificación",
      icon: <FaMapMarkerAlt />,
      href: "#",
      subMenu: [
        { 
          name: "Dashboard Lotificación", 
          icon: <FaChartBar />, 
          href: "/dashboard/dashboard_lotes",
          permiso: "Dashboard Lotes" 
        },
        { 
          name: "Gestión de Lotes", 
          icon: <FaMapMarkerAlt />, 
          href: "/dashboard/lotes",
          permiso: "Lotes" 
        },
        { 
          name: "Créditos Lote", 
          icon: <FaCreditCard />, 
          href: "/dashboard/creditos_lote",
          permiso: "Créditos Lote" 
        },
        { 
          name: "Registrar Pagos", 
          icon: <FaReceipt />, 
          href: "/dashboard/pagos_lote",
          permiso: "Registrar Pagos Lote" 
        },
        { 
          name: "Estados de Cuenta", 
          icon: <FaFileInvoice />, 
          href: "/dashboard/estados_cuenta",
          permiso: "Ver Estados Cuenta" 
        },
      ],
      menuKey: "lotificacion",
      permiso: "Lotificación"
    },
    { 
      name: "Editar Sucursal", 
      icon: <FaEdit />, 
      href: "/dashboard/editar_sucursal",
      permiso: "Editar Sucursal" 
    },
  ];

  const isGasSeller = empleado?.rol === "vendedorgas";
  let menuItems = todosLosMenuItems.filter(item => {
    if (item.subMenu) {
      const subMenuConPermiso = item.subMenu.filter(subItem => 
        tienePermiso(subItem.permiso)
      );
      return subMenuConPermiso.length > 0;
    }
    return tienePermiso(item.permiso);
  });

  if (isGasSeller) {
    menuItems = menuItems.filter((item) => item.menuKey === "gas");
  }

  if (tienePermiso("Administración") && !isGasSeller) {
    const adminSubMenu = [];
    
    if (tienePermiso("Empleados")) {
      adminSubMenu.push({ 
        name: "Empleados", 
        icon: <FaUserTie />, 
        href: "/dashboard/empleados",
        permiso: "Empleados" 
      });
    }
    
    if (tienePermiso("Productos")) {
      adminSubMenu.push({ 
        name: "Productos", 
        icon: <FaBoxOpen />, 
        href: "/dashboard/productos",
        permiso: "Productos" 
      });
    }
    
    if (tienePermiso("Clientes")) {
      adminSubMenu.push({ 
        name: "Clientes", 
        icon: <FaBuilding />, 
        href: "/dashboard/clientes",
        permiso: "Clientes" 
      });
    }

    if (tienePermiso("Proveedores")) {
      adminSubMenu.push({
        name: "Proveedores",
        icon: <FaTruck />,
        href: "/dashboard/proveedores",
        permiso: "Proveedores"
      });
    }
    if (tienePermiso("Inventario")) {
      adminSubMenu.push({
        name: "Inventario",
        icon: <FaBoxOpen />,
        href: "/dashboard/inventario",
        permiso: "Inventario"
      });
    }
    if (tienePermiso("Registro de eventos")) {
      adminSubMenu.push({
        name: "Registro de eventos",
        icon: <FaHistory />,
        href: "/dashboard/registro-eventos",
        permiso: "Registro de eventos"
      });
    }

    if (tienePermiso("Configurar PDF")) {
      adminSubMenu.push({
        name: "Configurar PDF",
        icon: <FaWrench />,
        href: "/dashboard/configurar-pdf",
        permiso: "Configurar PDF"
      });
    }

    if (tienePermiso("Configurar Tickets")) {
      adminSubMenu.push({
        name: "Configurar Tickets",
        icon: <FaTicketAlt />,
        href: "/dashboard/configurar-tickets",
        permiso: "Configurar Tickets"
      });
    }

    if (adminSubMenu.length > 0) {
      menuItems.push({
        name: "Administración",
        icon: <FaCog />,
        href: "#",
        subMenu: adminSubMenu,
        menuKey: "admin",
        permiso: "Administración"
      });
    }
  }

  const perfilLabel = empleado && isAdmin(empleado) ? "Editar Perfil" : "Ver Perfil";

  return (
    <>
      {/* ── OVERLAY (solo móvil) ── */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* ── SIDEBAR ── */}
      <aside
        className={`
          bg-gradient-to-b from-blue-900 via-blue-900 to-blue-800 
          shadow-2xl
          fixed top-0 left-0 z-50 h-screen
          transition-all duration-300 ease-in-out
          ${isReallyCollapsed ? 'w-16' : 'w-64'}
          ${isMobile
            ? (sidebarOpen ? 'translate-x-0' : '-translate-x-full')
            : 'translate-x-0'
          }
        `}
        onMouseEnter={() => { if (collapsed && !isMobile) setHoverExpand(true); }}
        onMouseLeave={() => { if (collapsed && !isMobile) setHoverExpand(false); }}
      >
        <div className="flex flex-col h-full overflow-y-auto overflow-x-hidden">
          {/* Header con selector de empresas */}
          <div 
            className={`
              bg-gradient-to-br from-blue-800 via-blue-700 to-blue-800 
              flex flex-col items-center justify-center 
              border-b border-blue-600/50 shadow-lg
              transition-all duration-300 ease-in-out overflow-hidden
              ${isReallyCollapsed ? 'py-3 px-1' : 'px-4'}
              ${!isReallyCollapsed && (headerExpanded ? 'py-6' : 'py-4')}
            `}
            onMouseEnter={() => !isReallyCollapsed && setHeaderExpanded(true)}
            onMouseLeave={() => !isReallyCollapsed && setHeaderExpanded(false)}
          >
            {/* Botón cerrar en móvil dentro del sidebar */}
            {isMobile && (
              <button
                onClick={onClose}
                className="absolute top-3 right-3 p-1.5 rounded-lg text-blue-300 hover:text-white hover:bg-blue-700/50 transition-all"
                aria-label="Cerrar menú"
              >
                <FaTimes size={14} />
              </button>
            )}

            <div 
              className={`
                bg-white relative rounded-full overflow-hidden 
                shadow-xl ring-4 ring-blue-300/40 cursor-pointer
                transition-all duration-300 ease-in-out flex-shrink-0
                ${isReallyCollapsed 
                  ? 'h-9 w-9 mb-1' 
                  : (headerExpanded ? 'h-20 w-20 mb-4' : 'h-14 w-14 mb-2')
                }
              `}
              onClick={abrirSelectorEmpresas}
            >
              <Image 
                src={empresaLogo || logo}
                alt={empresa?.nombre ? `Logo de ${empresa.nombre}` : "Byte Fusion Soluciones"}
                width={isReallyCollapsed ? 36 : 80}
                height={isReallyCollapsed ? 36 : 80}
                unoptimized={Boolean(empresaLogo)}
                onError={() => setEmpresaLogo(null)}
                className="h-full w-full object-contain p-1"
              />
            </div>
            
            {!isReallyCollapsed && <div className="text-center w-full">
              <div 
                className="flex items-center justify-center gap-2 mb-1 cursor-pointer hover:opacity-80 transition-opacity"
                onClick={abrirSelectorEmpresas}
              >
                <FaBriefcase 
                  className={`
                    text-blue-200 transition-all duration-300
                    ${headerExpanded ? 'text-base' : 'text-xs'}
                  `} 
                />
                <h1 
                  className={`
                    text-white font-bold tracking-wide drop-shadow-md
                    transition-all duration-300 truncate max-w-full
                    ${headerExpanded ? 'text-base' : 'text-sm'}
                  `}
                >
                  {empresa ? empresa.nombre : 'Byte Fusion Soluciones'}
                </h1>
                {tieneMultiplesEmpresas && (
                  <FaExchangeAlt className="text-blue-300 text-xs ml-1" />
                )}
              </div>
              
              {sucursal && (
                <div className="flex items-center justify-center gap-1.5 mb-2">
                  <FaStore className="text-blue-300 text-xs" />
                  <span className="text-blue-100 text-xs font-medium truncate max-w-[200px]">
                    {sucursal.nombre}
                  </span>
                </div>
              )}
              
              {/* Botón cambiar empresa (si tiene múltiples) */}
              {tieneMultiplesEmpresas && (
                <button
                  onClick={abrirSelectorEmpresas}
                  className={`
                    mt-2 px-3 py-1.5 rounded-lg text-xs font-medium
                    bg-blue-700/60 hover:bg-blue-600/80 text-blue-100
                    border border-blue-500/40 transition-all duration-300
                    flex items-center justify-center gap-2 w-full
                    hover:scale-[1.02] hover:shadow-lg
                  `}
                >
                  <FaExchangeAlt className="text-xs" />
                  <span>Cambiar de Empresa</span>
                </button>
              )}
              
              <div 
                className={`
                  transition-all duration-500 ease-in-out space-y-2 mt-2
                  ${headerExpanded 
                    ? 'opacity-100 max-h-32 transform translate-y-0' 
                    : 'opacity-0 max-h-0 transform -translate-y-4'
                  }
                `}
              >
                {empresa?.nit && (
                  <div className="text-blue-100 text-xs font-medium bg-blue-800/60 px-3 py-1.5 rounded-full inline-block backdrop-blur-sm border border-blue-600/30">
                    <span className="text-blue-300">NIT:</span> {empresa.nit}
                  </div>
                )}
                
                {empresa?.ambiente && (
                  <div 
                    className={`
                      text-xs font-semibold px-3 py-1.5 rounded-full inline-block
                      backdrop-blur-sm transition-all duration-300
                      ${empresa.ambiente === '00' 
                        ? 'bg-yellow-500/20 text-yellow-200 border border-yellow-400/40 shadow-yellow-500/20' 
                        : 'bg-green-500/20 text-green-200 border border-green-400/40 shadow-green-500/20'
                      }
                      shadow-lg
                    `}
                  >
                    {empresa.ambiente === '00' ? 'Ambiente de Pruebas' : 'Ambiente de Producción'}
                  </div>
                )}
              </div>
            </div>
            }
          </div>

          <nav className="flex-1 py-5 px-3 overflow-y-auto custom-scrollbar">
            <ul className="space-y-1.5">
              {menuItems.map(({ name, icon, href, onClick, subMenu, menuKey }) => (
                <li key={name}>
                  {subMenu ? (
                    <div className="group">
                      <button
                        className={`
                          w-full flex items-center justify-between rounded-xl transition-all duration-300 ease-out
                          ${isReallyCollapsed ? 'px-2 py-3 justify-center' : 'px-4 py-3'}
                          ${openMenus[menuKey] 
                            ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-500/30 border-l-4 border-blue-300 scale-[1.02]' 
                            : 'text-blue-100 hover:bg-gradient-to-r hover:from-blue-700/50 hover:to-blue-600/50 hover:text-white hover:shadow-md hover:scale-[1.01]'
                          }
                        `}
                        onClick={() => !isReallyCollapsed && toggleMenu(menuKey)}
                        title={isReallyCollapsed ? name : ''}
                      >
                        <span className={`text-lg transition-transform duration-300 ${openMenus[menuKey] && !isReallyCollapsed ? 'scale-110' : ''}`}>
                          {icon}
                        </span>
                        {!isReallyCollapsed && (
                          <>
                            <span className="font-medium text-sm">{name}</span>
                            <span className={`text-sm transition-all duration-300 ease-out ${openMenus[menuKey] ? 'rotate-180 text-white' : 'text-blue-300'}`}>
                              <FaChevronDown />
                            </span>
                          </>
                        )}
                      </button>
                      
                      {!isReallyCollapsed && (
                      <div className={`
                        overflow-hidden transition-all duration-400 ease-out
                        ${openMenus[menuKey] ? 'max-h-[500px] opacity-100 mt-2 mb-2' : 'max-h-0 opacity-0 mt-0'}
                      `}>
                        <div className="rounded-xl bg-blue-800/60 border border-blue-700/40 shadow-inner p-2 ml-3 backdrop-blur-sm">
                          <ul className="space-y-1">
                            {subMenu
                              .filter(subItem => tienePermiso(subItem.permiso))
                              .map(({ name: subName, icon: subIcon, href: subHref }, index) => (
                              <li 
                                key={subName}
                                className={`
                                  transition-all duration-300 ease-out
                                  ${openMenus[menuKey] 
                                    ? 'translate-x-0 opacity-100' 
                                    : 'translate-x-4 opacity-0'
                                  }
                                `}
                                style={{
                                  transitionDelay: openMenus[menuKey] ? `${index * 40}ms` : '0ms'
                                }}
                              >
                                <Link
                                  href={subHref}
                                  onClick={handleNavigation}
                                  className={`
                                    flex items-center gap-3 px-3 py-2.5 text-blue-100 
                                    rounded-lg transition-all duration-200 ease-out relative group/sub
                                    ${isActive(subHref) 
                                      ? 'bg-gradient-to-r from-blue-600/70 to-blue-500/70 text-white border-l-4 border-blue-300 font-semibold shadow-md' 
                                      : 'hover:bg-gradient-to-r hover:from-blue-700/40 hover:to-blue-600/40 hover:text-white hover:translate-x-1'
                                    }
                                  `}
                                >
                                  <span className="text-base">{subIcon}</span>
                                  <span className="text-sm flex-1">{subName}</span>
                                  {isActive(subHref) ? (
                                    <div className="w-2 h-2 bg-blue-300 rounded-full animate-pulse"></div>
                                  ) : (
                                    <FaChevronRight className="text-xs text-blue-300 opacity-0 group-hover/sub:opacity-100 transition-opacity" />
                                  )}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                      )}
                    </div>
                  ) : onClick ? (
                    <button
                      onClick={() => {
                        onClick();
                        handleNavigation();
                      }}
                      title={isReallyCollapsed ? name : ''}
                      className={`
                        w-full flex items-center gap-3 text-blue-100 
                        rounded-xl transition-all duration-300 ease-out relative
                        hover:bg-gradient-to-r hover:from-blue-700/50 hover:to-blue-600/50 hover:text-white hover:shadow-md hover:scale-[1.01]
                        ${isReallyCollapsed ? 'px-2 py-3 justify-center' : 'px-4 py-3 group/item'}
                      `}
                    >
                      <span className="text-lg">{icon}</span>
                      {!isReallyCollapsed && <span className="font-medium text-sm flex-1 text-left">{name}</span>}
                      {!isReallyCollapsed && <FaChevronRight className="text-xs text-blue-300 opacity-0 group-hover/item:opacity-100 transition-opacity" />}
                    </button>
                  ) : (
                    <Link
                      href={href}
                      onClick={handleNavigation}
                      title={
                        isReallyCollapsed
                          ? name === "Contingencia" && contingenciasPendientes > 0
                            ? `${name} — ${contingenciasPendientes} DTE pendiente(s) de enviar`
                            : name
                          : ''
                      }
                      className={`
                        flex items-center gap-3 text-blue-100 
                        rounded-xl transition-all duration-300 ease-out relative
                        ${isReallyCollapsed 
                          ? 'px-2 py-3 justify-center'
                          : 'px-4 py-3 group/item'
                        }
                        ${!isReallyCollapsed && isActive(href) 
                          ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-500/30 border-l-4 border-blue-300 scale-[1.02]' 
                          : 'hover:bg-gradient-to-r hover:from-blue-700/50 hover:to-blue-600/50 hover:text-white hover:shadow-md hover:scale-[1.01]'
                        }
                      `}
                    >
                      <span className={`text-lg transition-transform duration-300 ${!isReallyCollapsed && isActive(href) ? 'scale-110' : ''}`}>
                        {icon}
                      </span>
                      {isReallyCollapsed && name === "Contingencia" && contingenciasPendientes > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-amber-400 text-[9px] font-bold text-blue-950 flex items-center justify-center border border-blue-900 shadow-lg shadow-amber-500/50">
                          {contingenciasPendientes > 9 ? "9+" : contingenciasPendientes}
                        </span>
                      )}
                      {!isReallyCollapsed && (
                        <>
                          <span className="font-medium text-sm flex-1">
                            {name}
                            {name === "Contingencia" && contingenciasPendientes > 0 && (
                              <span className="block text-[10px] font-normal text-amber-200 leading-tight mt-0.5">
                                DTE pendiente de enviar
                              </span>
                            )}
                          </span>
                          {name === "Contingencia" && contingenciasPendientes > 0 && (
                            <span className="ml-2 min-w-[20px] h-5 px-1.5 rounded-full bg-amber-400 text-[10px] font-bold text-blue-950 flex items-center justify-center shadow-lg shadow-amber-500/50 animate-pulse">
                              {contingenciasPendientes > 9 ? "9+" : contingenciasPendientes}
                            </span>
                          )}
                          {isActive(href) ? (
                            <div className="w-2 h-2 bg-blue-300 rounded-full animate-pulse"></div>
                          ) : (
                            <FaChevronRight className="text-xs text-blue-300 opacity-0 group-hover/item:opacity-100 transition-opacity" />
                          )}
                        </>
                      )}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          {empleado && !isReallyCollapsed && (
            <div className="p-4 border-t border-blue-600/50 bg-gradient-to-br from-blue-800/90 to-blue-700/90 backdrop-blur-sm">
              <div className="bg-gradient-to-r from-blue-900/40 to-blue-800/40 rounded-xl p-4 border border-blue-600/30 shadow-lg hover:shadow-xl hover:border-blue-500/50 transition-all duration-300">
                <div className="flex items-center gap-4">
                  <div className="relative flex-shrink-0">
                    <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-3 rounded-xl shadow-lg">
                      <FaUserAlt className="text-white text-lg" />
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-blue-800 animate-pulse shadow-lg shadow-green-400/50"></div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-white text-xs sm:text-sm break-words leading-tight line-clamp-2">
                      {empleado.nombre}
                    </h3>

                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="px-2.5 py-1 bg-blue-700/60 rounded-full text-blue-100 text-xs font-medium border border-blue-500/30 whitespace-nowrap">
                        {empleado.rol === "vendedorgas" ? "Vendedor de gas" : empleado.rol}
                      </span>

                      <span className="text-xs text-blue-200 bg-blue-800/30 px-2 py-1 rounded-lg border border-blue-500/20 whitespace-nowrap">
                        ● Activo
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {empleado && !isGasSeller && !isReallyCollapsed && (
            <div className="bg-gradient-to-br from-blue-800/90 to-blue-700/90 p-4 border-t border-blue-600/50">
              <Link
                href="/dashboard/editar_perfil"
                scroll={false}
                onClick={handleNavigation}
                className={`
                  flex items-center justify-center gap-3 w-full px-4 py-3.5 
                  border rounded-xl transition-all duration-300 font-medium text-sm
                  ${isActive('/dashboard/editar_perfil') 
                    ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white border-blue-400 shadow-lg shadow-blue-500/30' 
                    : 'text-blue-200 border-blue-500/50 hover:bg-gradient-to-r hover:from-blue-700/60 hover:to-blue-600/60 hover:text-white hover:border-blue-400 hover:shadow-lg hover:shadow-blue-500/20'
                  }
                  hover:scale-[1.02]
                `}
              >
                <FaUserAlt className="text-base" />
                <span>{perfilLabel}</span>
                {isActive('/dashboard/editar_perfil') && (
                  <div className="ml-auto w-2 h-2 bg-blue-300 rounded-full animate-pulse"></div>
                )}
              </Link>
            </div>
          )}

          <div className="bg-gradient-to-br from-blue-800/90 to-blue-700/90 p-4 border-t border-blue-600/50">
            {!isMobile && (
              <button
                onClick={toggleCollapsed}
                className="flex items-center justify-center gap-2 w-full px-2 py-2.5 mb-2 text-blue-300 border border-blue-500/30 rounded-lg transition-all duration-200 font-medium text-xs hover:bg-blue-700/50 hover:text-white hover:border-blue-400/50"
                title={collapsed ? 'Expandir menu' : 'Colapsar menu'}
              >
                <FaChevronLeft className={`transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`} size={14} />
                {!isReallyCollapsed && <span>{collapsed ? 'Expandir' : 'Colapsar'}</span>}
              </button>
            )}
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              title={isReallyCollapsed ? 'Cerrar sesion' : ''}
              className={`
                flex items-center gap-3 w-full text-blue-200 border border-red-500/50 rounded-xl 
                transition-all duration-300 font-medium text-sm
                hover:bg-gradient-to-r hover:from-red-600/70 hover:to-red-500/70 
                hover:text-white hover:border-red-400 hover:shadow-lg hover:shadow-red-500/20
                hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed
                ${isReallyCollapsed ? 'px-2 py-3 justify-center' : 'px-4 py-3.5 justify-center'}
              `}
            >
              <FaSignOutAlt className={`text-base ${isLoggingOut ? "animate-spin" : ""}`} />
              {!isReallyCollapsed && <span>{isLoggingOut ? "Cerrando sesion..." : "Cerrar Sesion"}</span>}
            </button>
          </div>
        </div>

        {/* Modal selector de empresas */}
        {showEmpresaSelector && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3">
            <div className="bg-gradient-to-b from-blue-900 to-blue-800 rounded-xl shadow-2xl w-full max-w-sm overflow-hidden border border-blue-600/40">
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-blue-700/60">
                <div className="flex items-center gap-2.5">
                  <div className="bg-blue-600/50 p-1.5 rounded-lg">
                    <FaExchangeAlt className="text-white text-xs" />
                  </div>
                  <div>
                    <h2 className="text-white font-semibold text-sm">Cambiar empresa</h2>
                    <p className="text-blue-300 text-[11px]">Selecciona la empresa a acceder</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowEmpresaSelector(false)}
                  className="text-blue-400 hover:text-white transition-colors p-1"
                >
                  <FaTimes size={12} />
                </button>
              </div>

              {/* Body */}
              <div className="p-3 max-h-80 overflow-y-auto space-y-1.5">
                {cargandoEmpresas ? (
                  <div className="flex flex-col items-center justify-center py-8 gap-2">
                    <svg className="h-6 w-6 animate-spin text-blue-400" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <p className="text-xs text-blue-300">Cargando empresas...</p>
                  </div>
                ) : empresasDisponibles.length === 0 ? (
                  <div className="text-center py-8">
                    <FaBuilding className="text-blue-500 text-2xl mx-auto mb-2" />
                    <p className="text-xs text-blue-300">No hay otras empresas disponibles</p>
                  </div>
                ) : (
                  empresasDisponibles.map((emp, index) => {
                    const isCurrent = empresa && emp.idEmpresa === empresa.id;
                    return (
                      <div
                        key={index}
                        onClick={() => !isCurrent && !cambiandoEmpresa && handleCambiarEmpresa(emp)}
                        className={`
                          flex items-start gap-3 p-2.5 rounded-xl border transition-all duration-200
                          ${isCurrent
                            ? 'bg-green-500/15 border-green-500/40 cursor-default'
                            : 'bg-blue-800/40 border-blue-600/25 hover:bg-blue-700/50 hover:border-blue-500/40 cursor-pointer'
                          }
                          ${cambiandoEmpresa ? 'opacity-50 pointer-events-none' : ''}
                        `}
                      >
                        <div className={`
                          w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm flex-shrink-0 mt-0.5
                          ${isCurrent
                            ? 'bg-green-500/25 text-green-300'
                            : 'bg-blue-600/50 text-blue-100'
                          }
                        `}>
                          {emp.empresa.nombre?.charAt(0).toUpperCase()}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-white leading-tight">
                              {emp.empresa.nombre}
                            </p>
                            {isCurrent && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-500/25 text-green-300 border border-green-500/30 flex-shrink-0 mt-0.5">
                                Actual
                              </span>
                            )}
                          </div>

                          <p className="text-[11px] text-blue-400 mt-0.5">
                            NIT: {emp.empresa.nit}
                          </p>

                          <div className="flex items-center gap-2 mt-1">
                            <p className="text-[11px] text-blue-300 flex items-center gap-1">
                              <FaStore size={9} className="flex-shrink-0" />
                              {emp.sucursal.nombre}
                            </p>
                            <span className="text-blue-600">·</span>
                            <p className={`text-[11px] flex-shrink-0 ${emp.empresa.ambiente === "01" ? 'text-green-400' : 'text-yellow-400'}`}>
                              {emp.empresa.ambiente === "01" ? 'Producción' : 'Pruebas'}
                            </p>
                          </div>
                        </div>

                        {!isCurrent && (
                          <FaChevronRight className="text-blue-500 text-xs flex-shrink-0 mt-1" />
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div className="px-3 py-2.5 border-t border-blue-700/60">
                <button
                  onClick={() => setShowEmpresaSelector(false)}
                  disabled={cambiandoEmpresa}
                  className="w-full py-2 rounded-lg bg-blue-700/40 hover:bg-blue-600/50 text-blue-200 text-xs font-medium transition-all disabled:opacity-50 border border-blue-600/30"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(30, 58, 138, 0.3);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(96, 165, 250, 0.5);
          border-radius: 10px;
          transition: background 0.3s;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(96, 165, 250, 0.8);
        }
        
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-fadeInUp {
          animation: fadeInUp 0.3s ease-out;
        }
        
        @keyframes loadingBar {
          0% { width: 0%; }
          50% { width: 70%; }
          100% { width: 100%; }
        }
        
        .animate-loadingBar {
          animation: loadingBar 1.5s ease-in-out;
        }
      `}</style>

      {showTransitionLoader && (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 transition-opacity duration-500">
          <div className="flex flex-col items-center gap-5 animate-fadeInUp">
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-blue-600/30 flex items-center justify-center border border-blue-500/30">
                <FaBuilding className="text-blue-300 text-2xl" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center border-2 border-blue-900">
                <FaExchangeAlt className="text-white text-[10px]" />
              </div>
            </div>

            <div className="text-center">
              <p className="text-blue-200 text-sm font-medium mb-1">Cambiando a</p>
              <p className="text-white text-lg font-bold">{transitionEmpresa}</p>
            </div>

            <div className="flex items-center gap-2">
              <svg className="h-5 w-5 animate-spin text-blue-400" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <p className="text-blue-300 text-xs">Preparando sistema...</p>
            </div>

            <div className="w-48 h-1 bg-blue-700/50 rounded-full overflow-hidden mt-2">
              <div className="h-full bg-blue-400 rounded-full animate-loadingBar" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
