"use client";
import { useState, useEffect, useRef } from "react";
import { FaPlus, FaTrash, FaSpinner, FaEye, FaInfoCircle } from "react-icons/fa";
import Sidebar from "../components/sidebar";
import Footer from "../components/footer";
import Navbar from "../components/navbar";
import DatosEmisorReceptor from "./components/DatosEmisorReceptor";
import { getDepartamentoNombre, getMunicipioNombre, useCatalogos } from "@/hooks/useCatalogos";
import ClientListModal from "./components/modals/ClientListModal";
import SelectorModal from "./components/modals/SelectorModal";
import ProductModal from "./components/modals/ProductModal";
import NonTaxableModal from "./components/modals/NonTaxableModal";
import TaxModal from "./components/modals/TaxModal";
import DiscountModal from "./components/modals/DiscountModal";
import FormaPago from "./components/FormaPago";
import DatosEntrega from "./components/DatosAdicionalesEntrega";
import FechaHoraEmision from "../components/FechaHoraEmision";
import VistaPreviaModal from "../dte_factura/components/modals/VistaPreviaModal";
import MensajeModal from "./components/MensajeModal";
import { API_BASE_URL } from "@/lib/api";
import { validarDistritoReceptor } from "@/lib/dte/validarDistritoReceptor";
import { resolverFechaHoraEmision } from "@/lib/dte/fechaHoraEmision";

export default function SujetoExcluidoViewComplete({ initialProductos = [], initialClientes = [], user, sucursalUsuario }) {
  const { codactividad, departamentos, municipios } = useCatalogos();
  const [cliente, setCliente] = useState(null);
  const [nombreCliente, setNombreCliente] = useState("");
  const [documentoCliente, setDocumentoCliente] = useState("");
  const [condicionPago, setCondicionPago] = useState("Contado");
  const [fechaVencimiento, setFechaVencimiento] = useState("");
  const [items, setItems] = useState([]);
  const [sumaopesinimpues, setSumaopesinimpues] = useState(0);
  const [totaldescuento, setTotaldescuento] = useState(0);
  const [ventasexentas, setVentasexentas] = useState(0);
  const [ventanosujetas, setVentanosujetas] = useState(0);
  const [total, setTotal] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [showClientList, setShowClientList] = useState(false);
  const [showClientDetails, setShowClientDetails] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
  const [haciendaStatus, setHaciendaStatus] = useState({ seconds_left: 0 });
  const [numeroDocumento, setNumeroDocumento] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState(""); 
  const [clientes, setClientes] = useState(initialClientes);
  const [productos, setProductos] = useState(initialProductos);
  const [productosCargados, setProductosCargados] = useState([]);
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [cargandoProductos, setCargandoProductos] = useState(false);
  const [errorCargaProductos, setErrorCargaProductos] = useState(null);
  const [actividadEconomica, setActividadEconomica] = useState("");
  const [direccionEmisor, setDireccionEmisor] = useState("");
  const [correoVendedor, setCorreoVendedor] = useState("");
  const [telefonoEmisor, setTelefonoEmisor] = useState("");
  const [tipoDocumentoReceptor, setTipoDocumentoReceptor] = useState("");
  const [numeroDocumentoReceptor, setNumeroDocumentoReceptor] = useState("");
  const [nombreReceptor, setNombreReceptor] = useState("");
  const [direccionReceptor, setDireccionReceptor] = useState("");
  const [correoReceptor, setCorreoReceptor] = useState("");
  const [telefonoReceptor, setTelefonoReceptor] = useState("");
  const [complementoReceptor, setComplementoReceptor] = useState("");
  const [tipoDocumentoLabel, setTipoDocumentoLabel] = useState("Documento");
  const [idReceptor, setIdReceptor] = useState(null);
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [descuentoExentasMonto, setDescuentoExentasMonto] = useState(0);
  const [descuentoNoSujetasMonto, setDescuentoNoSujetasMonto] = useState(0);
  const [exentasConDescuentoState, setExentasConDescuentoState] = useState(0);
  const [exentasSinDescuentoState, setExentasSinDescuentoState] = useState(0);
  const [noSujetasConDescuentoState, setNoSujetasConDescuentoState] = useState(0);
  const [noSujetasSinDescuentoState, setNoSujetasSinDescuentoState] = useState(0);
  const [formasPago, setFormasPago] = useState([]);
  const [guardandoDocumento, setGuardandoDocumento] = useState(false);
  const [datosEntrega, setDatosEntrega] = useState({
    emisorDocumento: "",
    emisorNombre: "",
    receptorDocumento: "",
    receptorNombre: ""
  });
  const [fechaHoraEmision, setFechaHoraEmision] = useState({
    fechaEmision: "",
    horaEmision: ""
  });
  const [totalModal, setTotalModal] = useState(0);
  const [errorValidacion, setErrorValidacion] = useState("");
  const [emisorDocumento, setEmisorDocumento] = useState("");
  const [emisorNombre, setEmisorNombre] = useState("");
  const [mostrarMensaje, setMostrarMensaje] = useState(false);
  const [mensajeConfig, setMensajeConfig] = useState({
    tipo: "exito",
    titulo: "",
    mensaje: "",
    detalles: "",
    idFactura: null
  });
  const [descargandoTicket, setDescargandoTicket] = useState(false);
  const [tributosDetallados, setTributosDetallados] = useState({});
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [template, setTemplate] = useState(null);
  const [retencionRenta, setRetencionRenta] = useState({
    aplicar: false,
    porcentaje: 10,
    monto: 0
  });
  
  // NUEVO: Actividad económica del receptor
  const [actividadEconomicaReceptor, setActividadEconomicaReceptor] = useState("");

  const [tipoCostoGasto, setTipoCostoGasto] = useState("");

  const unidades = [
    { codigo: "1", nombre: "metro" },
    { codigo: "2", nombre: "Yarda" },
    { codigo: "6", nombre: "milímetro" },
    { codigo: "10", nombre: "Hectárea" },
    { codigo: "13", nombre: "metro cuadrado" },
    { codigo: "15", nombre: "Vara cuadrada" },
    { codigo: "18", nombre: "metro cúbico" },
    { codigo: "20", nombre: "Barril" },
    { codigo: "22", nombre: "Galón" },
    { codigo: "23", nombre: "Litro" },
    { codigo: "24", nombre: "Botella" },
    { codigo: "26", nombre: "Mililitro" },
    { codigo: "30", nombre: "Tonelada" },
    { codigo: "32", nombre: "Quintal" },
    { codigo: "33", nombre: "Arroba" },
    { codigo: "34", nombre: "Kilogramo" },
    { codigo: "36", nombre: "Libra" },
    { codigo: "37", nombre: "Onza troy" },
    { codigo: "38", nombre: "Onza" },
    { codigo: "39", nombre: "Gramo" },
    { codigo: "40", nombre: "Miligramo" },
    { codigo: "42", nombre: "Megawatt" },
    { codigo: "43", nombre: "Kilowatt" },
    { codigo: "44", nombre: "Watt" },
    { codigo: "45", nombre: "Megavoltio-amperio" },
    { codigo: "46", nombre: "Kilovoltio-amperio" },
    { codigo: "47", nombre: "Voltio-amperio" },
    { codigo: "49", nombre: "Gigawatt-hora" },
    { codigo: "50", nombre: "Megawatt-hora" },
    { codigo: "51", nombre: "Kilowatt-hora" },
    { codigo: "52", nombre: "Watt-hora" },
    { codigo: "53", nombre: "Kilovoltio" },
    { codigo: "54", nombre: "Voltio" },
    { codigo: "55", nombre: "Kilómetro" },
    { codigo: "56", nombre: "Medio millar" },
    { codigo: "57", nombre: "Ciento" },
    { codigo: "58", nombre: "Docena" },
    { codigo: "59", nombre: "Unidad" },
    { codigo: "99", nombre: "Otra" },
  ];

  useEffect(() => {
    const fromUser = (user && (user.correoEmpleado || user.emailemp || user.email)) || "";

    if (fromUser) {
      setCorreoVendedor(fromUser);
      return;
    }

    try {
      const emp = JSON.parse(localStorage.getItem("empleado"));
      if (emp?.correo) setCorreoVendedor(emp.correo);
    } catch {
    }
  }, [user]);

  const mostrarModalMensaje = (tipo, titulo, mensaje, detalles = "", idFactura = null) => {
    setMensajeConfig({
      tipo,
      titulo,
      mensaje,
      detalles,
      idFactura
    });
    setMostrarMensaje(true);
  };

  useEffect(() => {
    const init = async () => {
      try {
        const Handlebars = (await import('handlebars')).default;
        const response = await fetch('/templates/plantilla_factura.hbs');
        const text = await response.text();
        Handlebars.registerHelper('two', (value) => {
          if (value === undefined || value === null || isNaN(value)) return "0.00";
          const numValue = typeof value === 'number' ? value : parseFloat(value);
          return numValue.toFixed(2);
        });
        Handlebars.registerHelper('quantity', (value) => {
          const numValue = Number(value);
          return Number.isFinite(numValue) ? numValue.toLocaleString('es-SV', { minimumFractionDigits: 0, maximumFractionDigits: 6 }) : "0";
        });
        Handlebars.registerHelper('unitPrice', (value) => {
          const numValue = Number(value);
          return Number.isFinite(numValue) ? numValue.toLocaleString('es-SV', { minimumFractionDigits: 2, maximumFractionDigits: 8 }) : "0.00";
        });

        Handlebars.registerHelper('locationText', (location) => {
          if (!location) return "";
          return [location.complemento, location.municipio, location.distrito, location.departamento]
            .filter(Boolean)
            .join(", ");
        });

        Handlebars.registerHelper('money', (value) => {
          if (value === undefined || value === null || isNaN(value)) return "$0.00";
          const numValue = typeof value === 'number' ? value : parseFloat(value);
          return `$${numValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        });

        Handlebars.registerHelper('isContado', (value) => {
          return value === 1;
        });

        Handlebars.registerHelper('unitName', (codigoUnidad) => {
          if (!codigoUnidad) return '';
          const unidad = unidades.find(u => u.codigo === codigoUnidad.toString());
          return unidad ? unidad.nombre : '';
        });
        
        setTemplate(() => Handlebars.compile(text));
      } catch (error) {
        console.error("Error al cargar la plantilla de vista previa:", error);
        mostrarModalMensaje("error", "Error de plantilla", "No se pudo cargar la plantilla para la vista previa.");
      }
    };
    init();
  }, []);

  const validarDatosDocumento = () => {
    if (!nombreReceptor.trim()) {
      const mensaje = "El nombre del cliente es obligatorio";
      setErrorValidacion(mensaje);
      mostrarModalMensaje("error", "Datos Incompletos", mensaje);
      return false;
    }
    
    if (!numeroDocumentoReceptor.trim()) {
      const mensaje = "El documento del cliente es obligatorio";
      setErrorValidacion(mensaje);
      mostrarModalMensaje("error", "Datos Incompletos", mensaje);
      return false;
    }
    
    if (items.length === 0) {
      const mensaje = "Debe agregar al menos un item al documento";
      setErrorValidacion(mensaje);
      mostrarModalMensaje("error", "Documento Vacío", mensaje);
      return false;
    }
    
    if (formasPago.length === 0) {
      const mensaje = "Debe especificar al menos una forma de pago";
      setErrorValidacion(mensaje);
      mostrarModalMensaje("error", "Forma de Pago Requerida", mensaje);
      return false;
    }
    
    if (!tipoCostoGasto) {
      const mensaje = "Debe seleccionar un Tipo de Costo/Gasto";
      setErrorValidacion(mensaje);
      mostrarModalMensaje("error", "Campo Requerido", mensaje);
      return false;
    }
    
    setErrorValidacion("");
    return true;
  };

  const prepararDatosParaVistaPrevia = () => {
    const datosDocumento = prepararDatosDocumento();
    
    const cuerpoDocumento = items.map((item, index) => {
      const subtotalItem = item.precioUnitario * item.cantidad;
      const descuentoItem = item.descuento || 0;
      const baseImponible = subtotalItem - descuentoItem;

      const esExento = item.tipo === "noAfecto";
      const esNoSujeto = item.tipo === "noSuj";

      return {
        numItem: index + 1,
        cantidad: item.cantidad,
        uniMedida: item.unidadMedida || "59",
        descripcion: item.descripcion,
        precioUni: item.precioUnitario,
        montoDescu: descuentoItem,
        ventaNoSuj: esNoSujeto ? baseImponible : 0,
        ventaExenta: esExento ? baseImponible : 0,
        ventaGravada: 0,
        ivaItem: 0,
      };
    });

    const totalNoSuj = items
      .filter(item => item.tipo === "noSuj")
      .reduce((sum, item) => {
        const subtotalItem = item.precioUnitario * item.cantidad;
        const descuentoItem = item.descuento || 0;
        return sum + (subtotalItem - descuentoItem);
      }, 0);

    const totalExenta = items
      .filter(item => item.tipo === "noAfecto")
      .reduce((sum, item) => {
        const subtotalItem = item.precioUnitario * item.cantidad;
        const descuentoItem = item.descuento || 0;
        return sum + (subtotalItem - descuentoItem);
      }, 0);

    const subTotal = totalNoSuj + totalExenta;
    const montoRetencionRenta = retencionRenta.aplicar ? (subTotal * 0.10) : 0;
    const totalPagar = subTotal - montoRetencionRenta;

    // Obtener nombre de la actividad económica del receptor
    const actividadReceptor = codactividad.find(c => c.codigo === actividadEconomicaReceptor);

    return {
      identificacion: {
        version: "1.0",
        tipoDteLabel: "DOCUMENTO SUJETO EXCLUIDO",
        tipoMoneda: "USD",
        tipoModelo: "1",
        tipoOperacion: "1",
        codigoGeneracion: `(Aún no generado)`,
        numeroControl: `TRX-${numeroDocumento}`,
        esExportacion: datosDocumento.modelofac === "04",
        fecEmi: datosDocumento.fechaemision,
        horEmi: datosDocumento.horaemision,
      },
      selloRecibido: "(Sello de recepción pendiente)",
      barcodeDataUri: "",
      emisor: {
        nombre: emisorNombre || "Nombre Emisor",
        nit: emisorDocumento || "0000-000000-000-0",
        nrc: sucursalUsuario?.nrc || "-",
        descActividad: codactividad.find(c => c.codigo === actividadEconomica)?.nombre || "Actividad no especificada",
        direccion: {
          complemento: direccionEmisor,
          municipio: getMunicipioNombre(municipios, sucursalUsuario?.departamento, sucursalUsuario?.municipio),
          departamento: getDepartamentoNombre(departamentos, sucursalUsuario?.departamento),
        },
        telefono: telefonoEmisor,
        correo: correoVendedor,
        nombreComercial: sucursalUsuario?.nombre || "Nombre Comercial",
        tipoEstablecimiento: "Sucursal",
      },
      receptor: {
        nombre: nombreReceptor,
        tipoDocumento: tipoDocumentoLabel,
        numDocumento: numeroDocumentoReceptor,
        // NUEVO: Actividad económica del receptor
        descActividad: actividadReceptor?.nombre || "",
        codActividad: actividadEconomicaReceptor || "",
        direccion: {
          complemento: direccionReceptor,
          municipio: getMunicipioNombre(municipios, cliente?.departamento, cliente?.municipio),
          departamento: getDepartamentoNombre(departamentos, cliente?.departamento),
        },
        telefono: telefonoReceptor,
        correo: correoReceptor,
      },
      cuerpoDocumento: cuerpoDocumento,
      resumen: {
        totalLetras: convertirNumeroALetras(totalPagar),
        condicionOperacion: condicionPago.toLowerCase() === "contado" ? 1 : 2,
        totalNoSuj: parseFloat(totalNoSuj.toFixed(2)),
        totalExenta: parseFloat(totalExenta.toFixed(2)),
        totalGravada: 0.00,
        totalIva: 0.00,
        subTotal: parseFloat(subTotal.toFixed(2)),
        ivaRetenido: 0.00,
        totalPagar: parseFloat(totalPagar.toFixed(2)),
        montoTotalOperacion: parseFloat(datosDocumento.montototaloperacion),
        descuGravada: 0.00,
        ivaPercibido: 0,
        reteRenta: parseFloat(montoRetencionRenta.toFixed(2)),
        totalNoGravado: 0,
      },
      extension: {
        observaciones: "Documento para sujeto excluido del IVA.",
        responsables: {
          emisor: {
            nombre: datosEntrega.emisorNombre || emisorNombre,
            documento: datosEntrega.emisorDocumento || emisorDocumento
          },
          receptor: {
            nombre: datosEntrega.receptorNombre || nombreReceptor,
            documento: datosEntrega.receptorDocumento || numeroDocumentoReceptor
          }
        }
      }
    };
  };

  const handleConfirmarYGuardar = () => {
    if (guardandoDocumento) return;

    if (!validarDatosDocumento()) return;
    
    if (!template) {
      mostrarModalMensaje("error", "Plantilla no cargada", "La plantilla para la vista previa aún no está lista. Intente de nuevo.");
      return;
    }

    try {
      const datosParaPlantilla = prepararDatosParaVistaPrevia();
      const html = template(datosParaPlantilla);
      setPreviewHtml(html);
      setShowPreviewModal(true);
    } catch (error) {
      console.error("Error al generar vista previa:", error);
      mostrarModalMensaje("error", "Error al generar vista previa", "No se pudo generar la vista previa del documento.");
    }
  };

  const guardarDocumento = async () => {
  if (guardandoDocumento) return;

  const errorDistrito = validarDistritoReceptor({ clientes, idReceptor, tipoDocumentoReceptor });
  if (errorDistrito) {
    mostrarModalMensaje("error", "Distrito requerido", errorDistrito);
    return;
  }
  
  if (!validarDatosDocumento()) {
    return;
  }
  
  try {
    setGuardandoDocumento(true); 
    
    const datosDocumento = prepararDatosDocumento();
    
    if (!datosDocumento.formapago) {
      mostrarModalMensaje(
        "error",
        "Error de Validación",
        "No se pudo determinar la forma de pago"
      );
      setGuardandoDocumento(false); 
      return;
    }
    
    console.log("📦 [ENCABEZADO] Payload enviado a /sujeto-excluido/:");
    console.log(JSON.stringify(datosDocumento, null, 2));
    
    const responseEncabezado = await fetch(`${API_BASE_URL}/sujeto-excluido/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(datosDocumento)
    });

    if (responseEncabezado.ok) {
      const result = await responseEncabezado.json();
      
      const detallesResult = await guardarDetallesDocumento(result.iddtefactura);
      
      if (detallesResult) {
        let mensajeTitulo = "Documento Guardado";
        let mensajeDetalles = "";
        let idDocumentoParaDescarga = result.iddtefactura;

        if (detallesResult.contingencia && detallesResult.aviso) {
          mensajeTitulo = "Documento en Contingencia";
          mensajeDetalles = `${detallesResult.aviso}\n${detallesResult.message}`;
        } else if (detallesResult.transmitido) {
          mensajeTitulo = "Documento Transmitido";
          mensajeDetalles = `Documento de Sujeto Excluido ${result.ncontrol} guardado y transmitido exitosamente`;
        } else {
          mensajeDetalles = `Documento de Sujeto Excluido ${result.ncontrol} guardado exitosamente`;
        }
        
        mostrarModalMensaje(
          "exito",
          mensajeTitulo,
          "El documento se ha procesado correctamente.",
          mensajeDetalles,
          idDocumentoParaDescarga
        );
        
        reiniciarEstados();
        setShowPreviewModal(false);
      }
    } else {
      const errorText = await responseEncabezado.text();
      throw new Error(`Error del servidor: ${errorText}`);
    }
  } catch (error) {
    console.error("Error:", error);
    mostrarModalMensaje(
      "error",
      "Error al Guardar",
      "No se pudo guardar el documento.",
      error.message
    );
  } finally {
    setGuardandoDocumento(false);
  }
};

  const reiniciarEstados = () => {
    setCliente(null);
    setNombreCliente("");
    setDocumentoCliente("");
    setTipoDocumentoReceptor("");
    setNumeroDocumentoReceptor("");
    setNombreReceptor("");
    setDireccionReceptor("");
    setCorreoReceptor("");
    setTelefonoReceptor("");
    setComplementoReceptor("");
    setTipoDocumentoLabel("Documento");
    setActividadEconomicaReceptor(""); // NUEVO: Reiniciar actividad del receptor
    setItems([]);
    setSumaopesinimpues(0);
    setTotaldescuento(0);
    setVentasexentas(0);
    setVentanosujetas(0);
    setTotal(0);
    setDescuentoExentasMonto(0);
    setDescuentoNoSujetasMonto(0);
    setExentasConDescuentoState(0);
    setExentasSinDescuentoState(0);
    setNoSujetasConDescuentoState(0);
    setNoSujetasSinDescuentoState(0);
    setCondicionPago("Contado");
    setRetencionRenta({
      aplicar: false,
      porcentaje: 10,
      monto: 0
    });
    setFormasPago([]);
    setDatosEntrega({
      emisorDocumento: "",
      emisorNombre: "",
      receptorDocumento: "",
      receptorNombre: ""
    });
    
    const nextMonth = new Date();
    nextMonth.setDate(nextMonth.getDate() + 30);
    setFechaVencimiento(nextMonth.toISOString().split("T")[0]);
    obtenerUltimoNumeroDocumento();
    setShowModal(false);
    setShowDiscountModal(false);
    setShowClientList(false);
    setShowClientDetails(false);
    setSearchTerm("");
    setShowPreviewModal(false);
  };

  const guardarDetallesDocumento = async (iddtefactura) => {
  try {
    const detalles = items.map((item, index) => {
      const subtotalItem = item.precioUnitario * item.cantidad;
      const descuentoItem = item.descuento || 0;
      const baseImponible = subtotalItem - descuentoItem;

      const esExento = item.tipo === "noAfecto";
      const esNoSujeto = item.tipo === "noSuj"; 

      const codigoItem = item.codigo || (item.tipo === "producto" ? `PROD-${item.id}` : `ITEM-${item.id}`);

      return {
        numitem: index + 1,
        tipoitem: "1",
        numerodocumento: null,
        cantidad: parseFloat(item.cantidad.toFixed(2)),
        codigo: codigoItem,
        codtributo: null,
        unimedida: item.unidadMedida || "59",
        descripcion: item.descripcion,
        preciouni: parseFloat(item.precioUnitario.toFixed(8)),
        montodescu: parseFloat(descuentoItem.toFixed(8)),
        ventanosuj: esNoSujeto ? parseFloat(baseImponible.toFixed(8)) : 0.00,
        ventaexenta: esExento ? parseFloat(baseImponible.toFixed(8)) : 0.00,
        tributos: item.tributos,
        psv: 0,
        nogravado: 0.00
      };
    });

    const datosDetalles = {
      transmitir: true,
      idEnvio: Math.floor(1000 + Math.random() * 9000),
      detalles: detalles,
    };

    console.log(`📦 [DETALLES] Payload enviado a /sujeto-excluido/${iddtefactura}/detalles:`);
    console.log(JSON.stringify(datosDetalles, null, 2));

    const responseDetalles = await fetch(`${API_BASE_URL}/sujeto-excluido/${iddtefactura}/detalles`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(datosDetalles),
    });

    if (responseDetalles.ok) {
      const resultDetalles = await responseDetalles.json();
      
      await actualizarStockProductos(items);
      
      return resultDetalles;
    } else {
      const errorText = await responseDetalles.text();
      throw new Error(`Error al guardar los detalles: ${errorText}`);
    }
  } catch (error) {
    console.error("Error al guardar detalles:", error);
    throw error;
  }
};

  const actualizarStockProductos = async (itemsDocumento) => {
    try {
      const productosParaActualizar = itemsDocumento.filter(item => 
        item.actualizarStock && item.productoId && item.tipo === "producto"
      );

      for (const producto of productosParaActualizar) {
        try {
          await fetch(`${API_BASE_URL}/productos/decrementStock/${producto.productoId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify({ cantidad: producto.cantidad })
          });
        } catch (error) {
          console.error(`Error al actualizar stock para producto ${producto.productoId}:`, error);
        }
      }

      return true;
    } catch (error) {
      console.error("Error general en actualización de stock:", error);
      throw error;
    }
  };

  const obtenerUltimoNumeroDocumento = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/facturas/ultima`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        const ultimoNumero = typeof data.ultimaFactura === 'number' ? data.ultimaFactura + 1 : 1;
        setNumeroDocumento(ultimoNumero);
      } else {
        setNumeroDocumento(1);
      }
    } catch (error) {
      console.error("Error al obtener el último número de factura:", error);
      setNumeroDocumento(1);
    }
  };

  const prepararDatosDocumento = () => {
    const subtotalBruto = items.reduce((sum, item) => sum + (item.precioUnitario * item.cantidad), 0);
    const descuentoItems = items.reduce((sum, item) => sum + (item.descuento || 0), 0);
    const totalDescuento = descuentoItems + descuentoExentasMonto + descuentoNoSujetasMonto;
    const subtotalNeto = subtotalBruto - totalDescuento;
    const montoRetencionRenta = retencionRenta.aplicar ? (subtotalNeto * 0.10) : 0;
    const totalPagar = subtotalNeto - montoRetencionRenta;
    
    const { fechaEmision, horaEmision } = resolverFechaHoraEmision(fechaHoraEmision);

    let formapagoValue = "Efectivo";
    
    if (formasPago && formasPago.length > 0) {
      const metodoPago = formasPago[0]?.metodo || "";
      formapagoValue = metodoPago || "Efectivo";
    }

    const exentasBase = items
      .filter(item => item.tipo === "noAfecto")
      .reduce((sum, item) => sum + (item.precioUnitario * item.cantidad), 0);
    
    const noSujetasBase = items
      .filter(item => item.tipo === "noSuj") 
      .reduce((sum, item) => sum + (item.precioUnitario * item.cantidad), 0);

    const descuentoExentasItems = items
      .filter(item => item.tipo === "noAfecto")
      .reduce((sum, item) => sum + (item.descuento || 0), 0);
      
    const descuentoNoSujetasItems = items
      .filter(item => item.tipo === "noSuj")
      .reduce((sum, item) => sum + (item.descuento || 0), 0);
    
    const exentasConDescuento = Math.max(0, exentasBase - descuentoExentasItems - descuentoExentasMonto);
    const noSujetasConDescuento = Math.max(0, noSujetasBase - descuentoNoSujetasItems - descuentoNoSujetasMonto);

    return {
      idcliente: idReceptor,
      sellorec: "", 
      modelofac: "1", 
      verjson: "1.0",
      tipotran: "1",
      fechaemision: fechaEmision,
      horaemision: horaEmision,
      transaccioncontable: `TRX-${numeroDocumento}`,
      tipoventa: condicionPago.toLowerCase() === "contado" ? "contado" : "crédito",
      formapago: formapagoValue,
      estado: "",

      sumaopesinimpues: parseFloat(subtotalBruto.toFixed(2)),
      totaldescuento: parseFloat(totalDescuento.toFixed(2)),
      valoriva: 0.00,
      subtotal: parseFloat(subtotalNeto.toFixed(2)),
      ivapercibido: 0.00,
      montototalope: parseFloat(subtotalNeto.toFixed(2)),
      totalotrosmnoafectos: parseFloat(exentasConDescuento.toFixed(2)),
      totalapagar: parseFloat(totalPagar.toFixed(2)),
      valorletras: convertirNumeroALetras(totalPagar),
      tipocontingencia: "",
      motivocontin: "",

      totalnosuj: parseFloat(noSujetasConDescuento.toFixed(2)),
      totalexenta: parseFloat(exentasConDescuento.toFixed(2)),
      totalgravada: 0.00,
      subtotalventas: parseFloat(subtotalBruto.toFixed(2)),

      descunosuj: parseFloat(descuentoNoSujetasMonto.toFixed(2)),
      descuexenta: parseFloat(descuentoExentasMonto.toFixed(2)),
      descugravada: 0.00,
      porcentajedescuento: totalDescuento > 0 ? parseFloat(((totalDescuento / subtotalBruto) * 100).toFixed(2)) : 0.00,
      totaldescu: parseFloat(totalDescuento.toFixed(2)),
      tributosf: null,
      codigot: "",
      descripciont: "",
      valort: 0.00,

      ivaperci1: 0.00,
      ivarete1: 0.00,
      reterenta: parseFloat(montoRetencionRenta.toFixed(2)),

      montototaloperacion: parseFloat(subtotalNeto.toFixed(2)),
      totalpagar: parseFloat(totalPagar.toFixed(2)), 
      totalletras: convertirNumeroALetras(totalPagar),
      totaliva: 0.00,
      saldofavor: 0.00,

      condicionoperacion: 1,
      codigo: "11",
      montopago: parseFloat(totalPagar.toFixed(2)),
      referencia: "",
      plazo: null,
      periodo: null,
      numpagoelectronico: "",
      nombrecibe: datosEntrega.receptorNombre || nombreReceptor || "",
      docurecibe: datosEntrega.receptorDocumento || numeroDocumentoReceptor || "",
      correo_seleccionado: correoReceptor,

      // Campos para guardar en la base de datos
      actividad_economica_cliente: actividadEconomicaReceptor || null,
      desc_actividad_economica_cliente: codactividad.find(c => c.codigo === actividadEconomicaReceptor)?.nombre || null,

      tipo_costo_gasto: tipoCostoGasto,

      documentofirmado: null
    };
  };

  const convertirNumeroALetras = (numero) => {
    const unidades = ["", "UNO", "DOS", "TRES", "CUATRO", "CINCO", "SEIS", "SIETE", "OCHO", "NUEVE"];
    const especiales = ["DIEZ", "ONCE", "DOCE", "TRECE", "CATORCE", "QUINCE", "DIECISÉIS", "DIECISIETE", "DIECIOCHO", "DIECINUEVE"];
    const decenas = ["", "", "VEINTE", "TREINTA", "CUARENTA", "CINCUENTA", "SESENTA", "SETENTA", "OCHENTA", "NOVENTA"];
    const centenas = ["", "CIENTO", "DOSCIENTOS", "TRESCIENTOS", "CUATROCIENTOS", "QUINIENTOS", "SEISCIENTOS", "SETECIENTOS", "OCHOCIENTOS", "NOVECIENTOS"];

    const convertirMenorQueMil = (n) => {
      if (n === 100) return "CIEN";
      let texto = "";
      const c = Math.floor(n / 100);
      const d = Math.floor((n % 100) / 10);
      const u = n % 10;

      if (c > 0) texto += centenas[c] + " ";
      if (d === 1) texto += especiales[u] + " ";
      else if (d === 2 && u !== 0) texto += "VEINTI" + unidades[u].toLowerCase() + " ";
      else {
        if (d > 2) texto += decenas[d] + (u > 0 ? " Y " : "");
        if (u > 0) texto += unidades[u] + " ";
      }
      return texto.trim();
    };

    const entero = Math.floor(numero);
    const decimales = Math.round((numero - entero) * 100);

    if (entero === 0) return `CERO CON ${decimales.toString().padStart(2, "0")}/100`;

    let partes = [];
    let resto = entero;

    const millones = Math.floor(resto / 1000000);
    if (millones > 0) {
      partes.push(millones === 1 ? "UN MILLÓN" : `${convertirMenorQueMil(millones)} MILLONES`);
      resto %= 1000000;
    }

    const miles = Math.floor(resto / 1000);
    if (miles > 0) {
      partes.push(miles === 1 ? "MIL" : `${convertirMenorQueMil(miles)} MIL`);
      resto %= 1000;
    }

    if (resto > 0) {
      partes.push(convertirMenorQueMil(resto));
    }

    const textoEntero = partes.join(" ");
    const textoDecimales = `${decimales.toString().padStart(2, "0")}/100`;

    return `${textoEntero} CON ${textoDecimales} DÓLARES`;
  };

  useEffect(() => {
    const checkToken = async () => {
      try {
        const resp = await fetch(`${API_BASE_URL}/hacienda/token-check`, {
          credentials: "include",
        });
        if (resp.ok) {
          const data = await resp.json();
          setHaciendaStatus({ seconds_left: data.expires_in || 86400 });
        }
      } catch (e) {}
    };
    checkToken();
  }, []);

  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    checkIsMobile();
    window.addEventListener("resize", checkIsMobile);
    return () => window.removeEventListener("resize", checkIsMobile);
  }, []);

  useEffect(() => {
    obtenerUltimoNumeroDocumento();
  }, []);

  useEffect(() => {
    if (showModal && modalType === "producto") {
      const fetchProductos = async () => {
        setCargandoProductos(true);
        setErrorCargaProductos(null);

        try {
          const response = await fetch(`${API_BASE_URL}/productos/getAll`, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            },
            credentials: 'include'
          });

          if (response.ok) {
            const data = await response.json();
            setProductosCargados(data);
          } else {
            const errorMsg = `Error ${response.status}: ${response.statusText}`;
            setErrorCargaProductos(errorMsg);
          }
        } catch (error) {
          const errorMsg = `Error de conexión: ${error.message}`;
          setErrorCargaProductos(errorMsg);
        } finally {
          setCargandoProductos(false);
        }
      };

      fetchProductos();
    }
  }, [showModal, modalType]);

  const clientesFiltrados = Array.isArray(clientes) ? clientes.filter(
    (cliente) =>
      (cliente?.nombre?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (cliente?.nit?.toString() || "").includes(searchTerm.toLowerCase()) ||
      (cliente?.dui?.toString() || "").includes(searchTerm.toLowerCase())
  ) : [];

  useEffect(() => {
    const suma = items.reduce((sum, item) => sum + (item.precioUnitario * item.cantidad), 0);
    
    const descuentoItems = items.reduce((sum, item) => 
      sum + (item.descuento || 0), 0);

    const exentasBase = items
      .filter(item => item.tipo === "noAfecto")
      .reduce((sum, item) => sum + (item.precioUnitario * item.cantidad), 0);
    
    const noSujetasBase = items
      .filter(item => item.tipo === "noSuj") 
      .reduce((sum, item) => sum + (item.precioUnitario * item.cantidad), 0);

    const descuentoExentas = descuentoExentasMonto;
    const descuentoNoSujetas = descuentoNoSujetasMonto;
    
    const descuentoTotal = descuentoItems + descuentoExentas + descuentoNoSujetas;
    
    const exentasConDescuento = exentasBase - 
      (items.filter(item => item.tipo === "noAfecto")
        .reduce((sum, item) => sum + (item.descuento || 0), 0)) - 
      descuentoExentas;

    const noSujetasConDescuento = noSujetasBase - 
      (items.filter(item => item.tipo === "noSuj") 
        .reduce((sum, item) => sum + (item.descuento || 0), 0)) - 
      descuentoNoSujetas;

    const nuevosTributos = {};
    
    items.forEach(item => {
      if (item.tributos && Array.isArray(item.tributos)) {
        item.tributos.forEach(tributo => {
          const subtotalItem = item.precioUnitario * item.cantidad;
          const descuentoItem = item.descuento || 0;
          const baseImponible = subtotalItem - descuentoItem;
          
          let valorTributo = 0;
          
          if (tributo.codigo === "20") {
            valorTributo = 0;
          } else {
            valorTributo = tributo.valor || 0;
          }
          
          if (nuevosTributos[tributo.codigo]) {
            nuevosTributos[tributo.codigo].valor += valorTributo;
          } else {
            nuevosTributos[tributo.codigo] = {
              codigo: tributo.codigo,
              descripcion: tributo.descripcion || obtenerDescripcionTributo(tributo.codigo),
              valor: valorTributo
            };
          }
        });
      }
    });
    
    setTributosDetallados(nuevosTributos);

    const subtotalNeto = suma - descuentoTotal;
    
    const montoRetencionRenta = retencionRenta.aplicar ? (subtotalNeto * 0.10) : 0;
    const total = exentasConDescuento + noSujetasConDescuento - montoRetencionRenta;

    setSumaopesinimpues(parseFloat(suma.toFixed(2)));
    setTotaldescuento(parseFloat(descuentoTotal.toFixed(2)));
    setVentasexentas(parseFloat(exentasConDescuento.toFixed(2)));
    setVentanosujetas(parseFloat(noSujetasConDescuento.toFixed(2)));
    setTotal(parseFloat(total.toFixed(2)));
    
    setExentasSinDescuentoState(parseFloat(exentasBase.toFixed(2)));
    setExentasConDescuentoState(parseFloat(exentasConDescuento.toFixed(2)));
    setNoSujetasSinDescuentoState(parseFloat(noSujetasBase.toFixed(2)));
    setNoSujetasConDescuentoState(parseFloat(noSujetasConDescuento.toFixed(2)));

    if (retencionRenta.aplicar) {
      setRetencionRenta(prev => ({
        ...prev,
        monto: parseFloat(montoRetencionRenta.toFixed(2))
      }));
    } else {
       setRetencionRenta(prev => ({
        ...prev,
        monto: 0
      }));
    }
  }, [items, descuentoExentasMonto, descuentoNoSujetasMonto, retencionRenta.aplicar]);

  const obtenerDescripcionTributo = (codigo) => {
    const tributosMap = {
      "20": "IVA 13%",
      "59": "Turismo: por alojamiento (5%)",
      "71": "Turismo: salida del país por vía aérea $7.00",
      "D1": "FOVIAL ($0.20 por galón)",
      "C8": "COTRANS ($0.10 por galón)",
      "D5": "Otras tasas casos especiales",
      "D4": "Otros impuestos casos especiales",
      "C5": "Impuesto ad-valorem bebidas alcohólicas (8%)",
      "C6": "Impuesto ad-valorem tabaco cigarrillos (39%)",
      "C7": "Impuesto ad-valorem tabaco cigarros (100%)",
    };
    
    return tributosMap[codigo] || `Tributo ${codigo}`;
  };

  const showClientDetailsPopup = (cliente) => {
    setSelectedClient(cliente);
    setShowClientDetails(true);
  };

  const handleApplyDiscounts = (discounts) => {
    setDescuentoExentasMonto(discounts.exentas);
    setDescuentoNoSujetasMonto(discounts.noSujetas || 0);
  };

  const handleDatosEntregaChange = (nuevosDatos) => {
    setDatosEntrega(nuevosDatos);
  };

  const handleFechaHoraChange = (datos) => {
    setFechaHoraEmision(datos);
  };

  const getTipoDocumentoInfo = (cli) => {
    if (!cli) return { label: "Documento", value: "" };

    const code = (cli.tipodocumento ?? "").toString().padStart(2, "0");
    const map = {
      "13": { label: "DUI", value: cli.dui },
      "36": { label: "NIT", value: cli.nit },
      "03": { label: "Pasaporte", value: cli.pasaporte },
    };

    if (map[code]?.value) return map[code];

    if (cli.nit) return { label: "NIT", value: cli.nit };
    if (cli.dui) return { label: "DUI", value: cli.dui };
    if (cli.pasaporte) return { label: "Pasaporte", value: cli.pasaporte };
    if (cli.nrc) return { label: "NRC", value: cli.nrc };
    if (cli.carnetresidente) return { label: "Carnet de Residente", value: cli.carnetresidente };

    return { label: "Documento", value: "" };
  };

  const selectCliente = () => {
    setCliente(selectedClient);
    setNombreCliente(selectedClient.nombre);

    const { label, value } = getTipoDocumentoInfo(selectedClient);
    setTipoDocumentoLabel(label);
    setDocumentoCliente(value ?? "");
    const numeroDoc = selectedClient.tipodocumento === "13" ? selectedClient.dui
      : selectedClient.tipodocumento === "36" ? selectedClient.nit
        : selectedClient.tipodocumento === "03" ? selectedClient.pasaporte
          : selectedClient.tipodocumento === "02" ? selectedClient.carnetresidente
            : (selectedClient.nit ?? selectedClient.dui ?? selectedClient.pasaporte ?? selectedClient.carnetresidente ?? "");
    setNumeroDocumentoReceptor(numeroDoc ?? "");

    setNombreReceptor(selectedClient.nombre ?? "");
    setDireccionReceptor(selectedClient.complemento ?? "");
    setCorreoReceptor(selectedClient.correo ?? "");
    setTelefonoReceptor(selectedClient.telefono ?? "");
    setComplementoReceptor("");
    setSearchTerm("");
    setShowClientList(false);
    setShowClientDetails(false);
  };

  const handleItemChange = (id, field, value) => {
    const updatedItems = items.map((item) => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };
        if (field === "cantidad" || field === "precioUnitario" || field === "descuento" || 
            field === "descuentoExento" || field === "descuentoNoSujeto") {
          const subtotalItem = updatedItem.cantidad * updatedItem.precioUnitario;
          const descuentoMonto = updatedItem.descuento || 0;
          updatedItem.total = Math.max(0, subtotalItem - descuentoMonto);
        }
        return updatedItem;
      }
      return item;
    });
    setItems(updatedItems);
  };

  const removeItem = (id) => {
    setItems(items.filter((item) => item.id !== id));
  };

  useEffect(() => {
    const today = new Date();
    const nextMonth = new Date(today);
    nextMonth.setDate(today.getDate() + 30);
    setFechaVencimiento(nextMonth.toISOString().split("T")[0]);
  }, []);

  useEffect(() => {
    if (sucursalUsuario) {
      try {
        setActividadEconomica(`${sucursalUsuario.codactividad}`);
        setDireccionEmisor(sucursalUsuario.complemento || "");
        setTelefonoEmisor(sucursalUsuario.telefono || "");

        setEmisorDocumento(sucursalUsuario.usuario.nit || sucursalUsuario.dui || "");
        setEmisorNombre(sucursalUsuario.usuario.nombre || sucursalUsuario.usuario.razonsocial || "");
        
        if (!correoVendedor && sucursalUsuario.usuario?.correo) {
          setCorreoVendedor(sucursalUsuario.usuario.correo);
        }
      } catch (error) {
        console.error("Error al procesar datos de sucursal:", error);
      }
    }
  }, [sucursalUsuario, correoVendedor]);

  const idEmisor =  sucursalUsuario.usuario.id;

  const formatMoney = (value) => {
    if (value === undefined || value === null || isNaN(value)) {
      return "$0.00";
    }
    
    const numValue = typeof value === 'number' ? value : parseFloat(value);
    
    return `$${numValue.toLocaleString(undefined, { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    })}`;
  };

  const openModalSelector = () => {
    setModalType("selector");
    setShowModal(true);
  };

  const selectTipoDetalle = (tipo) => {
    setModalType(tipo);
  };

  const agregarItemDesdeModal = (tipo, datos) => {
    const newId = items.length > 0 ? Math.max(...items.map((item) => item.id)) + 1 : 1;

    const newItem = {
      id: newId,
      tipo: tipo,
      ...datos,
      total: (datos.cantidad * datos.precioUnitario) - (datos.descuento || 0),
      descuentoExento: datos.descuentoExento || 0,
      descuentoNoSujeto: datos.descuentoNoSujeto || 0
    };
    
    setItems([...items, newItem]);
    setShowModal(false);
    setModalType("");
    setProductoSeleccionado(null);
    setTotalModal(0); 
  };

  const obtenerNombreUnidad = (codigoUnidad) => {
    const unidad = unidades.find(u => u.codigo === codigoUnidad.toString());
    return unidad ? unidad.nombre : "Unidad";
  };

  const descargarTicketFactura = async (idFactura) => {
    setDescargandoTicket(true);
    
    try {
      const response = await fetch(`${API_BASE_URL}/facturas/${idFactura}/ver-compacto`, {
        method: 'GET',
        credentials: 'include'
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        
        const newTab = window.open(url, '_blank');
        
        if (!newTab) {
          throw new Error('El navegador bloqueó la nueva pestaña. Por favor, permite ventanas emergentes.');
        }
        
        const contentDisposition = response.headers.get('Content-Disposition');
        let filename = `sujeto_excluido_${idFactura}.pdf`;
        
        if (contentDisposition) {
          const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
          if (filenameMatch && filenameMatch[1]) {
            filename = filenameMatch[1];
          }
        }
        
        mostrarModalMensaje(
          "exito", 
          "Ticket Abierto", 
          "El ticket del documento se ha abierto en una nueva pestaña.",
          `Archivo: ${filename}`
        );
        
        setTimeout(() => {
          window.URL.revokeObjectURL(url);
        }, 5000);
        
      } else {
        throw new Error('Error al generar el ticket');
      }
    } catch (error) {
      console.error('Error al abrir ticket:', error);
      mostrarModalMensaje(
        "error",
        "Error al Abrir Ticket",
        "No se pudo abrir el ticket del documento.",
        error.message
      );
    } finally {
      setDescargandoTicket(false);
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar sidebarOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="text-black flex-1 flex flex-col overflow-hidden">
        <div className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b">
          <Navbar 
            user={user}
            hasHaciendaToken={haciendaStatus.seconds_left > 0}
            haciendaStatus={haciendaStatus}
            onToggleSidebar={toggleSidebar}
            sidebarOpen={sidebarOpen}
          />
        </div>
        <header className="bg-white shadow-sm">
          <div className="flex items-center justify-between p-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Sujeto Excluido</h1>
              <p className="text-gray-600">Documento para sujetos excluidos del IVA</p>
            </div>
            <div className="flex items-center space-x-4">
              <FechaHoraEmision onFechaHoraChange={handleFechaHoraChange} />
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4">
          <div className="max-w-6xl mx-auto">
            <div className="bg-white rounded-lg shadow-md p-6 mb-6">

              {errorValidacion && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                  <div className="flex items-center">
                    <span>{errorValidacion}</span>
                  </div>
                </div>
              )}

              <DatosEmisorReceptor
                tipoDocumentoReceptor={tipoDocumentoReceptor}
                setTipoDocumentoReceptor={setTipoDocumentoReceptor}
                numeroDocumentoReceptor={numeroDocumentoReceptor}
                setNumeroDocumentoReceptor={setNumeroDocumentoReceptor}
                nombreReceptor={nombreReceptor}
                setNombreReceptor={setNombreReceptor}
                direccionReceptor={direccionReceptor}
                setDireccionReceptor={setDireccionReceptor}
                correoReceptor={correoReceptor}
                setCorreoReceptor={setCorreoReceptor}
                telefonoReceptor={telefonoReceptor}
                setTelefonoReceptor={setTelefonoReceptor}
                complementoReceptor={complementoReceptor}
                setComplementoReceptor={setComplementoReceptor}
                idReceptor={idReceptor}
                setIdReceptor={setIdReceptor}
                
                // NUEVO: Actividad económica del receptor
                actividadEconomicaReceptor={actividadEconomicaReceptor}
                setActividadEconomicaReceptor={setActividadEconomicaReceptor}
                
                actividadEconomica={actividadEconomica}
                setActividadEconomica={setActividadEconomica}
                direccionEmisor={direccionEmisor}
                setDireccionEmisor={setDireccionEmisor}
                correoVendedor={correoVendedor}
                setCorreoVendedor={setCorreoVendedor}
                telefonoEmisor={telefonoEmisor}
                setTelefonoEmisor={setTelefonoEmisor}
                idEmisor={idEmisor}

                actividadesEconomicas={codactividad}
              />

              <div className="bg-white rounded-lg shadow p-4 mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo de Costo/Gasto
                </label>
                <select
                  value={tipoCostoGasto}
                  onChange={(e) => setTipoCostoGasto(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                >
                  <option value="" disabled>Seleccione una opción</option>
                  <option value="1">1 - Gastos de Venta sin Donación</option>
                  <option value="2">2 - Gastos de Administración sin Donación</option>
                  <option value="3">3 - Gastos Financieros sin Donación</option>
                  <option value="4">4 - Costo Artículos Producidos/Comprados Importaciones/Internaciones</option>
                  <option value="5">5 - Costo Artículos Producidos/Comprados Interno</option>
                  <option value="6">6 - Costos Indirectos de Fabricación</option>
                  <option value="7">7 - Mano de obra</option>
                </select>
              </div>

              <div className="text-black mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-gray-800">Detalle del Documento</h2>
                  <button
                    onClick={openModalSelector}
                    className="flex items-center bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
                  >
                    <FaPlus className="mr-2" />
                    Agregar Detalle
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 border-b">Unidad de Medida</th>
                        <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 border-b">Descripción</th>
                        <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 border-b">Cantidad</th>
                        <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 border-b">Precio</th>
                        <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 border-b">Sub Total</th>
                        <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 border-b">Desc. Exento</th>
                        <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 border-b">Desc. No Sujeto</th>
                        <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 border-b">Total Exento</th>
                        <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 border-b">Total No Sujeto</th>
                        <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 border-b">Total</th>
                        <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 border-b">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {items.length === 0 ? (
                        <tr>
                          <td colSpan="11" className="px-4 py-4 text-center text-gray-500 border-b">
                            No hay items agregados. Haga clic en &quot;Agregar Detalle&quot; para comenzar.
                          </td>
                        </tr>
                      ) : (
                        items.map((item) => {
                          const subtotal = item.precioUnitario * item.cantidad;
                          const totalExento = (item.tipo === "noAfecto") 
                            ? Math.max(0, subtotal - (item.descuentoExento || 0))
                            : 0;
                          const totalNoSujeto = (item.tipo === "noSuj") 
                            ? Math.max(0, subtotal - (item.descuentoNoSujeto || 0))
                            : 0;
                          const totalItem = Math.max(0, subtotal - (item.descuentoExento || 0) - (item.descuentoNoSujeto || 0));
                          
                          return (
                            <tr key={item.id}>
                              <td className="px-4 py-2 border-b">
                                <span className="text-sm">
                                  {item.unidadMedida} - {obtenerNombreUnidad(item.unidadMedida)}
                                </span>
                              </td>
                              <td className="px-4 py-2 border-b">
                                <input
                                  type="text"
                                  value={item.descripcion}
                                  onChange={(e) => handleItemChange(item.id, "descripcion", e.target.value)}
                                  className="w-full p-1 border border-gray-300 rounded"
                                />
                              </td>
                              <td className="px-4 py-2 border-b">
                                <input
                                  type="number"
                                  min="1"
                                  value={item.cantidad}
                                  onChange={(e) => handleItemChange(item.id, "cantidad", parseFloat(e.target.value))}
                                  className="w-20 p-1 border border-gray-300 rounded"
                                />
                              </td>
                              <td className="px-4 py-2 border-b">
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={item.precioUnitario}
                                  onChange={(e) => handleItemChange(item.id, "precioUnitario", parseFloat(e.target.value))}
                                  className="w-24 p-1 border border-gray-300 rounded"
                                />
                              </td>
                              <td className="px-4 py-2 font-medium border-b">
                                {formatMoney(subtotal)}
                              </td>
                              <td className="px-4 py-2 border-b text-center">
                                <span className="text-sm text-red-600 font-medium">
                                  {formatMoney(item.descuentoExento || 0)}
                                </span>
                              </td>
                              <td className="px-4 py-2 border-b text-center">
                                <span className="text-sm text-red-600 font-medium">
                                  {formatMoney(item.descuentoNoSujeto || 0)}
                                </span>
                              </td>
                              <td className="px-4 py-2 border-b text-center text-green-600 font-medium">
                                {formatMoney(totalExento)}
                              </td>
                              <td className="px-4 py-2 border-b text-center text-green-600 font-medium">
                                {formatMoney(totalNoSujeto)}
                              </td>
                              <td className="px-4 py-2 border-b text-center font-bold text-blue-700">
                                {formatMoney(totalItem)}
                              </td>
                              <td className="px-4 py-2 border-b">
                                <button
                                  onClick={() => removeItem(item.id)}
                                  className="text-red-600 hover:text-red-800"
                                >
                                  <FaTrash />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* SECCIÓN DE RESUMEN MEJORADA - TOTALMENTE VISIBLE PARA EL USUARIO */}
              <div className="bg-gray-50 p-5 rounded-lg mb-6 text-black border-2 border-gray-200">
                <h3 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">RESUMEN DE CÁLCULOS</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Columna izquierda - Subtotal y descuentos */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center bg-white p-2 rounded">
                      <span className="text-gray-700 font-medium">Subtotal sin impuestos:</span>
                      <span className="font-bold text-lg">{formatMoney(sumaopesinimpues)}</span>
                    </div>
                    
                    {(() => {
                      const totalDescuentoExento = items.reduce((sum, item) => sum + (item.descuentoExento || 0), 0);
                      const totalDescuentoNoSujeto = items.reduce((sum, item) => sum + (item.descuentoNoSujeto || 0), 0);
                      
                      return (
                        <>
                          {totalDescuentoExento > 0 && (
                            <div className="flex justify-between text-blue-600 bg-blue-50 p-2 rounded">
                              <span className="font-medium">Descuento en ventas exentas:</span>
                              <span className="font-bold">-{formatMoney(totalDescuentoExento)}</span>
                            </div>
                          )}
                          {totalDescuentoNoSujeto > 0 && (
                            <div className="flex justify-between text-blue-600 bg-blue-50 p-2 rounded">
                              <span className="font-medium">Descuento en ventas no sujetas:</span>
                              <span className="font-bold">-{formatMoney(totalDescuentoNoSujeto)}</span>
                            </div>
                          )}
                        </>
                      );
                    })()}
                    
                    <div className="flex justify-between text-red-600 bg-red-50 p-2 rounded">
                      <span className="font-bold">TOTAL DESCUENTOS:</span>
                      <span className="font-bold">-{formatMoney(totaldescuento)}</span>
                    </div>
                    
                    <div className="flex justify-between pt-2 border-t-2 border-gray-300 bg-white p-2 rounded">
                      <span className="text-gray-800 font-bold text-base">SUBTOTAL DESPUÉS DE DESCUENTOS:</span>
                      <span className="font-bold text-blue-700 text-lg">{formatMoney(sumaopesinimpues - totaldescuento)}</span>
                    </div>
                  </div>
                  
                  {/* Columna derecha - Totales y retenciones */}
                  <div className="space-y-3">
                    <div className="flex justify-between bg-white p-2 rounded">
                      <span className="text-gray-700 font-medium">Monto Total de la operación:</span>
                      <span className="font-bold">{formatMoney(sumaopesinimpues - totaldescuento)}</span>
                    </div>

                    <div className="space-y-2 pl-3 border-l-4 border-green-500 bg-green-50 p-2 rounded">
                      <div className="flex justify-between">
                        <span className="text-gray-700 font-medium">Ventas Exentas:</span>
                        <span className="font-bold text-green-700">+{formatMoney(ventasexentas)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-700 font-medium">Ventas No Sujetas:</span>
                        <span className="font-bold text-green-700">+{formatMoney(ventanosujetas)}</span>
                      </div>
                    </div>
                    
                    {retencionRenta.aplicar && (
                      <div className="space-y-2 mt-2">
                        <div className="flex justify-between bg-orange-50 p-2 rounded border border-orange-200">
                          <span className="font-medium text-orange-800">Base para Retención de Renta:</span>
                          <span className="font-bold text-orange-800">{formatMoney(sumaopesinimpues - totaldescuento)}</span>
                        </div>
                        
                        <div className="flex justify-between bg-red-100 p-3 rounded-md border-2 border-red-300">
                          <span className="font-bold text-red-800 flex items-center">
                            <FaInfoCircle className="mr-2" />
                            Retención de Renta (10%):
                          </span>
                          <span className="font-bold text-red-800 text-lg">-{formatMoney(retencionRenta.monto)}</span>
                        </div>
                        
                        <div className="text-xs text-gray-600 bg-gray-100 p-2 rounded">
                          <div className="flex justify-between">
                            <span>Subtotal después de descuentos:</span>
                            <span>{formatMoney(sumaopesinimpues - totaldescuento)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Menos retención de renta:</span>
                            <span>-{formatMoney(retencionRenta.monto)}</span>
                          </div>
                          <div className="flex justify-between font-bold border-t border-gray-300 mt-1 pt-1">
                            <span>Total final:</span>
                            <span>{formatMoney(total)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div className="flex justify-between pt-3 border-t-2 border-blue-500 bg-blue-100 p-3 rounded-lg mt-2">
                      <span className="text-gray-900 font-bold text-xl">TOTAL A PAGAR:</span>
                      <span className="text-blue-800 font-bold text-2xl">{formatMoney(total)}</span>
                    </div>
                    
                    {retencionRenta.aplicar && (
                      <div className="text-sm text-green-700 bg-green-100 p-2 rounded text-center font-medium">
                        <FaInfoCircle className="inline mr-1" />
                        Se ha aplicado retención de renta del 10%. Total retenido: {formatMoney(retencionRenta.monto)}
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Línea de tiempo visual del cálculo */}
                {retencionRenta.aplicar && (
                  <div className="mt-4 pt-3 border-t border-gray-300">
                    <p className="text-sm font-medium text-gray-700 mb-2">📊 DESGLOSE DEL CÁLCULO:</p>
                    <div className="flex flex-wrap items-center justify-between text-xs bg-white p-3 rounded">
                      <div className="text-center px-2">
                        <span className="block font-bold">Subtotal</span>
                        <span className="text-blue-600">{formatMoney(sumaopesinimpues)}</span>
                      </div>
                      <span className="text-gray-400">→</span>
                      <div className="text-center px-2">
                        <span className="block font-bold">- Descuentos</span>
                        <span className="text-red-600">-{formatMoney(totaldescuento)}</span>
                      </div>
                      <span className="text-gray-400">→</span>
                      <div className="text-center px-2">
                        <span className="block font-bold">Base Renta</span>
                        <span className="text-orange-600">{formatMoney(sumaopesinimpues - totaldescuento)}</span>
                      </div>
                      <span className="text-gray-400">→</span>
                      <div className="text-center px-2">
                        <span className="block font-bold">- Retención 10%</span>
                        <span className="text-red-600">-{formatMoney(retencionRenta.monto)}</span>
                      </div>
                      <span className="text-gray-400">→</span>
                      <div className="text-center px-3 bg-green-100 rounded">
                        <span className="block font-bold">TOTAL</span>
                        <span className="text-green-700 font-bold text-base">{formatMoney(total)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Retención de Renta */}
              <div className="mb-6 p-4 border border-gray-300 rounded-lg bg-gray-50">
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Retención de Renta</h3>
                
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="aplicarRetencionRenta"
                    checked={retencionRenta.aplicar}
                    onChange={(e) => {
                      setRetencionRenta(prev => ({
                        ...prev,
                        aplicar: e.target.checked
                      }));
                    }}
                    className="h-5 w-5 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <label htmlFor="aplicarRetencionRenta" className="ml-2 text-gray-700 font-medium">
                    Aplicar Retención de Renta (10%)
                  </label>
                </div>

                {retencionRenta.aplicar && (
                  <div className="mt-3 text-sm text-gray-600 bg-blue-50 p-3 rounded-md">
                    <p>
                      <FaInfoCircle className="inline mr-1 text-blue-500" />
                      Se aplicará retención del 10% sobre el total de la operación.
                      <span className="ml-2 font-bold text-red-600">
                        Monto a retener: {formatMoney(retencionRenta.monto)}
                      </span>
                    </p>
                  </div>
                )}
              </div>

              <FormaPago 
                condicionPago={condicionPago}
                setCondicionPago={setCondicionPago}
                formasPago={formasPago}
                setFormasPago={setFormasPago}
                totalFactura={total}
              />

              <DatosEntrega 
                onDatosEntregaChange={handleDatosEntregaChange}
                receptorDocumento={numeroDocumentoReceptor}
                receptorNombre={nombreReceptor}
                emisorDocumento={emisorDocumento}
                emisorNombre={emisorNombre}
              />

              <div className="flex justify-end space-x-4">
                <button
                  onClick={handleConfirmarYGuardar}
                  disabled={guardandoDocumento}
                  className={`flex items-center px-4 py-2 rounded-md ${
                    guardandoDocumento 
                      ? "bg-gray-400 cursor-not-allowed" 
                      : "bg-blue-600 hover:bg-blue-700" 
                  } text-white`}
                >
                  {guardandoDocumento ? (
                    <>
                      <FaSpinner className="mr-2 animate-spin" />
                      Procesando...
                    </>
                  ) : (
                    <>
                      <FaEye className="mr-2" />
                       Guardar sujeto excluido
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>

      <SelectorModal
        isOpen={showModal && modalType === "selector"}
        onClose={() => setShowModal(false)}
        onSelectTipoDetalle={selectTipoDetalle}
      />

      <ProductModal
        isOpen={showModal && modalType === "producto"}
        onClose={() => {
          setShowModal(false);
          setProductoSeleccionado(null);
          setTotalModal(0);
        }}
        onAddItem={(itemData) => agregarItemDesdeModal("producto", itemData)}
        onBackToSelector={() => setModalType("selector")}
        productosCargados={productosCargados}
        cargandoProductos={cargandoProductos}
        errorCargaProductos={errorCargaProductos}
        unidades={unidades}
        obtenerNombreUnidad={obtenerNombreUnidad}
        totalCalculado={totalModal} 
        onTotalChange={setTotalModal}
      />

      <NonTaxableModal
        isOpen={showModal && modalType === "noAfecto"}
        onClose={() => {
          setShowModal(false);
          setModalType("");
        }}
        onAddItem={(itemData) => agregarItemDesdeModal("noAfecto", itemData)}
      />

      <TaxModal
        isOpen={showModal && modalType === "impuestos"}
        onClose={() => {
          setShowModal(false);
          setModalType("");
        }}
        onAddItem={(itemData) => agregarItemDesdeModal("impuestos", itemData)}
      />

      <ClientListModal
        isOpen={showClientList && searchTerm}
        onClose={() => setShowClientList(false)}
        clients={clientesFiltrados}
        onSelectClient={showClientDetailsPopup}
      />

      <DiscountModal
        isOpen={showDiscountModal}
        onClose={() => setShowDiscountModal(false)}
        onApplyDiscounts={handleApplyDiscounts}
        currentExentasDiscount={descuentoExentasMonto}    
        currentNoSujetasDiscount={descuentoNoSujetasMonto}
      />

      {showClientDetails && selectedClient && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-11/12 max-w-md">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Detalles del Cliente</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700">Nombre</label>
                <p className="mt-1 p-2 bg-gray-50 rounded-md text-gray-900">{selectedClient.nombre}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Documento</label>
                <p className="mt-1 p-2 bg-gray-50 rounded-md">
                  {selectedClient.nit || selectedClient.dui || "N/A"}
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end space-x-4">
              <button
                onClick={() => setShowClientDetails(false)}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
              >
                Cancelar
              </button>
              <button
                onClick={selectCliente}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Seleccionar
              </button>
            </div>
          </div>
        </div>
      )}
      <MensajeModal
        isOpen={mostrarMensaje}
        onClose={() => setMostrarMensaje(false)}
        tipo={mensajeConfig.tipo}
        titulo={mensajeConfig.titulo}
        mensaje={mensajeConfig.mensaje}
        detalles={mensajeConfig.detalles}
        idFactura={mensajeConfig.idFactura}
        onDescargarTicket={descargarTicketFactura}
        descargando={descargandoTicket}
      />

      <VistaPreviaModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        htmlContent={previewHtml}
        onConfirm={guardarDocumento}
        isSaving={guardandoDocumento}
      />
    </div>
  );
}
