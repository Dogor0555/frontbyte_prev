import { useState, useEffect } from "react";
import { FaTimes, FaPlus, FaSearch, FaExclamationTriangle, FaTrash, FaPercent } from "react-icons/fa";
import { addToast } from "../../../components/Toast";

export default function ProductModal({
  isOpen,
  onClose,
  onAddItem,
  onBackToSelector,
  productosCargados,
  cargandoProductos,
  errorCargaProductos,
  unidades,
  obtenerNombreUnidad
}) {
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [cantidad, setCantidad] = useState(1);
  const [impuestoSeleccionado, setImpuestoSeleccionado] = useState("20");
  const [tipoVenta, setTipoVenta] = useState("1");
  const [tipoProducto, setTipoProducto] = useState("1");
  const [isMobile, setIsMobile] = useState(false);
  const [mostrarAlertaStock, setMostrarAlertaStock] = useState(false);
  const [stockDisponible, setStockDisponible] = useState(0);
  const [tributos, setTributos] = useState([]);
  const [productosFiltrados, setProductosFiltrados] = useState([]);
  const [valorDescuento, setValorDescuento] = useState(0);
  const [descuentoAplicado, setDescuentoAplicado] = useState(0);
  const [precioEditable, setPrecioEditable] = useState(0);
  const [errorDescuento, setErrorDescuento] = useState("");
  const [descripcionPersonalizada, setDescripcionPersonalizada] = useState("");

  const calcularPreciso = (operacion, decimales = 10) => {
    return parseFloat(operacion.toFixed(decimales));
  };

  const mostrarDecimales = (valor, decimales = 2) => {
    return parseFloat(valor).toFixed(decimales);
  };

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener("resize", checkMobile);
    
    return () => {
      window.removeEventListener("resize", checkMobile);
    };
  }, []);

  useEffect(() => {
    if (!productosCargados || !Array.isArray(productosCargados)) return;
    
    let productosFiltrados = [];
    
    switch (tipoProducto) {
      case "1":
        productosFiltrados = productosCargados.filter(p => !p.es_servicio);
        break;
      case "2":
        productosFiltrados = productosCargados.filter(p => p.es_servicio);
        break;
      case "3": 
        productosFiltrados = productosCargados;
        break;
      default:
        productosFiltrados = productosCargados;
    }
    
    setProductosFiltrados(productosFiltrados);
  }, [tipoProducto, productosCargados]);

  useEffect(() => {
    if (productoSeleccionado) {
      setStockDisponible(productoSeleccionado.stock || 0);
      setPrecioEditable(parseFloat(productoSeleccionado.precio) || 0);
      setDescripcionPersonalizada(productoSeleccionado.nombre || "");
    } else {
      setStockDisponible(0);
      setDescripcionPersonalizada("");
    }
  }, [productoSeleccionado]);

  const calcularPrecioConDescuento = (precioBruto, descuentoTotal, cantidad) => {
    const descuentoPorUnidad = cantidad > 0 ? calcularPreciso(descuentoTotal / cantidad, 10) : 0;
    const precioConDescuento = Math.max(0, calcularPreciso(precioBruto - descuentoPorUnidad, 10));
    return precioConDescuento;
  };

  const calcularPrecioNetoEIVA = (precioBrutoConDescuento) => {
    const precioNeto = calcularPreciso(precioBrutoConDescuento / 1.13, 10);
    const iva = calcularPreciso(precioBrutoConDescuento - precioNeto, 10);
    return {
      neto: precioNeto,
      iva: iva,
      bruto: parseFloat(precioBrutoConDescuento)
    };
  };

  const calcularValorImpuesto = (codigoImpuesto, subtotalNeto) => {
    const tasas = {
      "20": 0.13,
      "59": 0.05, 
      "C5": 0.08,
      "C6": 0.39, 
      "C7": 1.00, 
    };
    
    const tasa = tasas[codigoImpuesto] || 0;
    return calcularPreciso(subtotalNeto * tasa, 10);
  };

  useEffect(() => {
    if (tipoVenta === "1") {
      const ivaExiste = tributos.some(t => t.codigo === "20");
      
      if (!ivaExiste && productoSeleccionado) {
        const precioBruto = precioEditable;
        const precioBrutoConDescuento = calcularPrecioConDescuento(precioBruto, valorDescuento, cantidad);
        const { neto: precioNeto } = calcularPrecioNetoEIVA(precioBrutoConDescuento);
        const subtotalNeto = calcularPreciso(cantidad * precioNeto, 10);
        const valorImpuesto = calcularValorImpuesto("20", subtotalNeto);
        
        const ivaTributo = {
          codigo: "20",
          descripcion: obtenerDescripcionImpuesto("20"),
          valor: valorImpuesto
        };
        
        setTributos([ivaTributo]);
      }
    } else {
      setTributos(tributos.filter(t => t.codigo !== "20"));
    }
  }, [tipoVenta, productoSeleccionado, cantidad, valorDescuento, precioEditable]);

  useEffect(() => {
    if (productoSeleccionado && tributos.length > 0) {
      const precioBruto = precioEditable;
      const precioBrutoConDescuento = calcularPrecioConDescuento(precioBruto, valorDescuento, cantidad);
      const { neto: precioNeto } = calcularPrecioNetoEIVA(precioBrutoConDescuento);
      const subtotalNeto = calcularPreciso(cantidad * precioNeto, 10);
      
      const tributosActualizados = tributos.map(tributo => ({
        ...tributo,
        valor: calcularValorImpuesto(tributo.codigo, subtotalNeto)
      }));
      
      setTributos(tributosActualizados);
    }
  }, [valorDescuento, cantidad, productoSeleccionado, precioEditable]);
  
  const validarDescuento = (valorDescuento, productoSeleccionado, cantidad) => {
    if (!productoSeleccionado) {
      setErrorDescuento("");
      return true;
    }
  
    const subtotalBruto = calcularPreciso(precioEditable * cantidad, 10);
    const descuento = parseFloat(valorDescuento) || 0;
  
    if (descuento > subtotalBruto) {
      setErrorDescuento(`El descuento no puede ser mayor al subtotal (${formatMoney(subtotalBruto)})`);
      return false;
    } else {
      setErrorDescuento("");
      return true;
    }
  };

  const calcularDescuento = (valor, producto, cant) => {
    if (!productoSeleccionado) {
      setDescuentoAplicado(0);
      return;
    }
  
    const subtotalBruto = calcularPreciso(precioEditable * cant, 10);
    const descuento = parseFloat(valor) || 0;
    
    if (descuento > subtotalBruto) {
      setDescuentoAplicado(0);
      return;
    }
    
    const descuentoFinal = Math.min(descuento, subtotalBruto);
    setDescuentoAplicado(descuentoFinal);
  };

  const handleValorDescuentoChange = (value) => {
    const numericValue = value === "" ? "" : parseFloat(value);
    setValorDescuento(numericValue);

    if (productoSeleccionado) {
      validarDescuento(numericValue, productoSeleccionado, cantidad);
    }
  };

  useEffect(() => {
    if (productoSeleccionado) {
      calcularDescuento(valorDescuento, productoSeleccionado, cantidad);
      validarDescuento(valorDescuento, productoSeleccionado, cantidad);
    } else {
      setDescuentoAplicado(0);
      setErrorDescuento("");
    }
  }, [valorDescuento, productoSeleccionado, cantidad, precioEditable]);

  const limpiarFormulario = () => {
    setProductoSeleccionado(null);
    setSearchTerm("");
    setCantidad(1);
    setImpuestoSeleccionado("20");
    setTipoVenta("1");
    setMostrarAlertaStock(false);
    setStockDisponible(0);
    setTributos([]);
    setValorDescuento(0);
    setDescuentoAplicado(0);
    setPrecioEditable(0);
    setErrorDescuento("");
    setDescripcionPersonalizada("");
  };

  useEffect(() => {
    if (!isOpen) {
      limpiarFormulario();
    }
  }, [isOpen]);

  const handleClose = () => {
    limpiarFormulario();
    onClose();
  };

  const obtenerDescripcionImpuesto = (codigo) => {
    const impuestos = {
      "20": "Impuesto al Valor Agregado 13%",
      "59": "Turismo: por alojamiento (5%)",
      "71": "Turismo: salida del país por vía aérea $7.00",
      "D1": "FOVIAL ($0.20 Ctvs. por galón)",
      "C8": "COTRANS ($0.10 Ctvs. por galón)",
      "D5": "Otras tasas casos especiales",
      "D4": "Otros impuestos casos especiales",
      "C5": "Impuesto ad-valorem por diferencial de precios de Bebidas Alcohólicas (8%)",
      "C6": "Impuesto ad-valorem por diferencial de precios al tabaco cigarrillos (39%)",
      "C7": "Impuesto ad-valorem por diferencial de precios al tabaco cigarros (100%)",
      "19": "Fabricante de Bebidas Gaseosas, Isotónicas, Deportivas, Fortificantes, Energizantes o Estimulante",
      "28": "Importador de Bebidas Gaseosas, Isotónicas, Deportivas, Fortificantes, Energizante o Estimulante",
      "31": "Detallistas o Expendedores de Bebidas Alcohólicas",
      "32": "Fabricante de Cerveza",
      "33": "Importador de Cerveza",
      "34": "Fabricante de Productos de Tabaco",
      "35": "Importador de Productos de Tabaco",
      "36": "Fabricante de Armas de Fuego, Municiones y Artículos Similares",
      "37": "Importador de Armas de Fuego, Municiones y Artículos Similares",
      "38": "Fabricante de Explosivos",
      "39": "Importador de Explosivos",
      "42": "Fabricante de Productos Pirotécnicos",
      "43": "Importador de Productos Pirotécnicos",
      "44": "Productor de Tabaco",
      "50": "Distribuidor de Bebidas Gaseosas, Isotónicas, Deportivas, Fortificantes, Energizante o Estimulante",
      "51": "Bebidas Alcohólicas",
      "52": "Cerveza",
      "53": "Productos del Tabaco",
      "54": "Bebidas Carbonatadas ou Gaseosas Simples ou Endulzadas",
      "55": "Otros Específicos",
      "58": "Alcohol",
      "77": "Importador de Jugos, Néctares, Bebidas con Jugo y Refrescos",
      "78": "Distribuidor de Jugos, Néctares, Bebidas con Jugo y Refrescos",
      "79": "Sobre Llamadas Telefónicas Provenientes del Ext.",
      "85": "Detallista de Jugos, Néctares, Bebidas con Jugo y Refrescos",
      "86": "Fabricante de Preparaciones Concentradas ou en Polvo para la Elaboración de Bebidas",
      "91": "Fabricante de Jugos, Néctares, Bebidas con Jugo y Refrescos",
      "92": "Importador de Preparaciones Concentradas ou en Polvo para la Elaboración de Bebidas",
      "A1": "Específicos y Ad-valorem",
      "A5": "Bebidas Gaseosas, Isotónicas, Deportivas, Fortificantes, Energizantes ou Estimulantes",
      "A7": "Alcohol Etílico",
      "A9": "Sacos Sintéticos"
    };
    return impuestos[codigo] || "Impuesto no especificado";
  };

  const formatMoney = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  };

  const agregarTributo = () => {
    if (!productoSeleccionado) return;
    
    if (tipoVenta === "3") {
      addToast("No puede agregar tributos a un producto No Sujeto", "warning");
      return;
    }
    
    if (tipoVenta === "2" && impuestoSeleccionado === "20") {
      addToast("No puede agregar IVA a un producto exento", "warning");
      return;
    }
    
    const precioBruto = precioEditable;
    const precioBrutoConDescuento = calcularPrecioConDescuento(precioBruto, valorDescuento, cantidad);
    const { neto: precioNeto } = calcularPrecioNetoEIVA(precioBrutoConDescuento);
    const subtotalNeto = calcularPreciso(cantidad * precioNeto, 10);
    const valorImpuesto = calcularValorImpuesto(impuestoSeleccionado, subtotalNeto);
    
    const nuevoTributo = {
      codigo: impuestoSeleccionado,
      descripcion: obtenerDescripcionImpuesto(impuestoSeleccionado),
      valor: valorImpuesto
    };

    const existe = tributos.some(t => t.codigo === nuevoTributo.codigo);
    
    if (!existe) {
      setTributos([...tributos, nuevoTributo]);
    } else {
      addToast("Este impuesto ya ha sido agregado", "warning");
    }
  };

  const eliminarTributo = (codigo) => {
    if (tipoVenta === "1" && codigo === "20") {
      addToast("No puede eliminar el IVA de un producto gravado", "warning");
      return;
    }
    
    setTributos(tributos.filter(t => t.codigo !== codigo));
  };

  const calcularTotal = () => {
    if (!productoSeleccionado) return 0;
    
    const precioBruto = precioEditable;
    const descuentoPorUnidad = cantidad > 0 ? calcularPreciso(valorDescuento / cantidad, 10) : 0;
    const precioBrutoConDescuento = calcularPreciso(precioBruto - descuentoPorUnidad, 10);
    
    if (tipoVenta === "3" || tipoVenta === "2") {
      return calcularPreciso(cantidad * precioBrutoConDescuento, 10);
    }
    
    return calcularPreciso(cantidad * precioBrutoConDescuento, 10);
  };

  const obtenerDesglosePrecios = () => {
    if (!productoSeleccionado) {
      return {
        unitario: { neto: 0, iva: 0, bruto: 0, brutoOriginal: 0, descuento: 0, descuentoTotal: 0 },
        subtotal: { neto: 0, iva: 0, bruto: 0, brutoOriginal: 0, descuento: 0 }
      }; 
    }
    
    const precioBrutoOriginal = parseFloat(productoSeleccionado.precio) || 0;
    const descuentoPorUnidad = cantidad > 0 ? calcularPreciso(valorDescuento / cantidad, 10) : 0;
    const precioBrutoConDescuento = calcularPreciso(precioBrutoOriginal - descuentoPorUnidad, 10);
    const { neto, iva } = calcularPrecioNetoEIVA(precioBrutoConDescuento);
    
    return {
      unitario: { 
        neto, 
        iva, 
        bruto: precioBrutoConDescuento,
        brutoOriginal: precioBrutoOriginal,
        descuento: descuentoPorUnidad,
        descuentoTotal: valorDescuento
      },
      subtotal: {
        neto: calcularPreciso(cantidad * neto, 10),
        iva: calcularPreciso(cantidad * iva, 10),
        bruto: calcularPreciso(cantidad * precioBrutoConDescuento, 10),
        brutoOriginal: calcularPreciso(cantidad * precioBrutoOriginal, 10),
        descuento: valorDescuento
      }
    };
  };

  const handleAgregarItem = () => {
    if (!productoSeleccionado) {
      addToast("Por favor seleccione un producto", "warning");
      return;
    }

    if (!validarDescuento(valorDescuento, productoSeleccionado, cantidad, precioEditable)) {
      addToast("El descuento no puede ser mayor al precio del item", "warning");
      return;
    }

    const esServicio = tipoProducto === "2" || tipoProducto === "3" || productoSeleccionado.es_servicio;
    
    if (!esServicio && productoSeleccionado.stock !== undefined && productoSeleccionado.stock !== null) {
      const stockSuficiente = cantidad <= productoSeleccionado.stock;
      
      if (!stockSuficiente) {
        setMostrarAlertaStock(true);
        return;
      }
    }

    agregarItemConfirmado();
  };

  const agregarItemConfirmado = () => {
    let tipoItem;
    switch (tipoVenta) {
      case "1": 
        tipoItem = "producto";
        break;
      case "2": 
        tipoItem = "noAfecto";
        break;
      case "3":
        tipoItem = "noSuj"; 
        break;
      default:
        tipoItem = "producto";
    }

    const esServicio = tipoProducto === "2" || tipoProducto === "3" || productoSeleccionado.es_servicio;
    const necesitaActualizarStock = !esServicio && productoSeleccionado.id;
    
    const precioBrutoOriginal = precioEditable;
    const descuentoPorUnidad = cantidad > 0 ? calcularPreciso(valorDescuento / cantidad, 10) : 0;
    const precioBrutoConDescuento = calcularPreciso(precioBrutoOriginal - descuentoPorUnidad, 10);

    const total = calcularTotal();
    
    let ventaGravada = 0;
    let ventaExenta = 0;
    let ventaNoSujeta = 0;
    
    let descuentoGravado = 0;
    let descuentoExento = 0;
    let descuentoNoSujeto = 0;
    
    const subtotalBrutoOriginal = calcularPreciso(cantidad * precioBrutoOriginal, 10);
    const descuentoTotal = valorDescuento;
    
    if (tipoVenta === "1") {
      const precioNeto = calcularPreciso(precioBrutoConDescuento / 1.13, 10);
      ventaGravada = calcularPreciso(cantidad * precioNeto, 10);
      descuentoGravado = descuentoTotal;
    } else if (tipoVenta === "2") {
      ventaExenta = calcularPreciso(cantidad * precioBrutoConDescuento, 10);
      descuentoExento = descuentoTotal;
    } else if (tipoVenta === "3") {
      ventaNoSujeta = calcularPreciso(cantidad * precioBrutoConDescuento, 10);
      descuentoNoSujeto = descuentoTotal;
    }
    
    onAddItem({
      descripcion: descripcionPersonalizada || productoSeleccionado.nombre,
      cantidad: cantidad,
      codigo: productoSeleccionado.codigo,
      precioUnitario: precioBrutoOriginal, 
      precioUnitarioConDescuento: precioBrutoConDescuento, 
      precioNeto: tipoVenta === "1" ? calcularPreciso(precioBrutoConDescuento / 1.13, 10) : precioBrutoConDescuento,
      descuento: descuentoTotal,
      valorDescuento: valorDescuento,
      unidadMedida: productoSeleccionado.unidad || "59",
      tipo: tipoItem,
      tributos: tipoVenta === "3" ? [] : tributos,
      productoId: !esServicio ? productoSeleccionado.id : null,
      actualizarStock: necesitaActualizarStock,
      stockAnterior: !esServicio ? productoSeleccionado.stock : null,
      esServicio: esServicio,
      ventaGravada: ventaGravada,
      ventaExenta: ventaExenta,
      ventaNoSujeta: ventaNoSujeta,
      descuentoGravado: descuentoGravado,
      descuentoExento: descuentoExento,
      descuentoNoSujeto: descuentoNoSujeto,
      total: total
    });
    
    limpiarFormulario();
  };

  const continuarSinStock = () => {
    setMostrarAlertaStock(false);
    agregarItemConfirmado();
  };

  const cancelarVentaSinStock = () => {
    setMostrarAlertaStock(false);
  };

  if (!isOpen) return null;

  const desglose = obtenerDesglosePrecios();
  const esServicio = tipoProducto === "2" || tipoProducto === "3" || (productoSeleccionado && productoSeleccionado.es_servicio);
  const stockInsuficiente = !esServicio && productoSeleccionado && 
                           productoSeleccionado.stock !== undefined && 
                           productoSeleccionado.stock !== null && 
                           cantidad > productoSeleccionado.stock;

  const esExento = tipoVenta === "2";
  const esNoSujeto = tipoVenta === "3";

  return (
    <div className="text-black fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
      {mostrarAlertaStock && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-60 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center mb-4">
              <FaExclamationTriangle className="text-yellow-500 text-2xl mr-3" />
              <h3 className="text-lg font-semibold">Stock Insuficiente</h3>
            </div>
            
            <p className="text-gray-700 mb-4">
              El stock disponible es <span className="font-bold">{productoSeleccionado.stock}</span> unidades, 
              pero está intentando vender <span className="font-bold">{cantidad}</span> unidades.
            </p>
            
            <p className="text-gray-700 mb-6">
              ¿Desea continuar con la venta? El stock se actualizará al procesar la nota de crédito.
            </p>
            
            <div className="flex justify-end space-x-3">
              <button
                onClick={cancelarVentaSinStock}
                className="px-4 py-2 bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={continuarSinStock}
                className="px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors"
              >
                Continuar
              </button>
            </div>
          </div>
        </div>
      )}
      
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-7xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="bg-gray-800 text-white px-6 py-4 flex justify-between items-center flex-shrink-0">
          <h2 className="text-xl font-bold">Agregar Producto o Servicio - Nota de Crédito</h2>
          <button
            onClick={handleClose}
            className="text-white hover:text-gray-300 transition-colors"
          >
            <FaTimes size={22} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
            <div className="space-y-5">
              <div className="border-b border-gray-200 pb-2">
                <h3 className="font-semibold text-gray-900 text-lg">Item DTE</h3>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Tipo:</label>
                <select
                  value={tipoProducto}
                  onChange={(e) => {
                    setTipoProducto(e.target.value);
                    setProductoSeleccionado(null);
                  }}
                  className="w-full p-3 border border-gray-300 rounded-lg bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="1">1 - Bien</option>
                  <option value="2">2 - Servicio</option>
                  <option value="3">3 - Bien y Servicio</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  {tipoProducto === "1" 
                    ? "Mostrando solo productos (bienes)" 
                    : tipoProducto === "2" 
                    ? "Mostrando solo servicios" 
                    : "Mostrando productos y servicios"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Cantidad</label>
                  <input
                    type="number"
                    step="any"
                    lang="en"
                    value={cantidad}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === "") {
                        setCantidad("");
                      } else {
                        const numValue = parseFloat(value);
                        if (!isNaN(numValue) && numValue > 0) {
                          setCantidad(numValue);
                        }
                      }
                    }}
                    onBlur={() => {
                      if (cantidad === "" || cantidad === 0) {
                        setCantidad(1);
                      }
                    }}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Unidad</label>
                  <input
                    type="text"
                    readOnly
                    className="w-full p-3 border border-gray-300 rounded-lg bg-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={productoSeleccionado ? obtenerNombreUnidad(productoSeleccionado.unidad) : "Unidad"}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Nombre Producto</label>
                <input
                  type="text"
                  className="w-full p-3 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={descripcionPersonalizada}
                  onChange={(e) => setDescripcionPersonalizada(e.target.value)}
                  placeholder="Descripción del producto o servicio"
                  disabled={!productoSeleccionado}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Precio</label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-100 text-gray-500">
                    $
                  </span>
                  <input
                    type="number"
                    step="any"
                    lang="en"
                    className="flex-1 min-w-0 rounded-r-lg border border-gray-300 p-3 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
                    value={precioEditable === 0 ? "" : precioEditable}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === "") {
                        setPrecioEditable("");
                      } else {
                        const numValue = parseFloat(value);
                        if (!isNaN(numValue) && numValue >= 0) {
                          setPrecioEditable(numValue);
                        }
                      }
                    }}
                    onBlur={() => {
                      if (precioEditable === "" || precioEditable === 0) {
                        setPrecioEditable(productoSeleccionado ? parseFloat(productoSeleccionado.precio) : 0);
                      }
                    }}
                    disabled={!productoSeleccionado}
                  />
                </div>
                {productoSeleccionado && (
                  <p className="text-xs text-gray-500 mt-1">Precio original: {formatMoney(productoSeleccionado.precio)}</p>
                )}
              </div>

              <div className="bg-gray-50 border border-gray-300 rounded-lg p-4">
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <FaPercent className="mr-2 text-gray-600" />
                  Descuento (Monto Fijo)
                </h4>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="descuento-total-item">
                    Monto de descuento total para este item:
                  </label>
                  <div className="flex" id="descuento-total-item">
                    <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-100 text-gray-500">
                      $
                    </span>
                    <input
                      type="number"
                      step="any"
                      lang="en"
                      value={valorDescuento === 0 ? "" : valorDescuento}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value === "") {
                          handleValorDescuentoChange("");
                        } else {
                          const numValue = parseFloat(value);
                          if (!isNaN(numValue) && numValue >= 0) {
                            handleValorDescuentoChange(numValue);
                          }
                        }
                      }}
                      onBlur={() => {
                        if (valorDescuento === "" || valorDescuento === 0) {
                          handleValorDescuentoChange(0);
                        }
                      }}
                      className={`flex-1 min-w-0 rounded-r-lg border p-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                        errorDescuento ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="0.00"
                    />
                  </div>
                  {errorDescuento && (
                    <p className="text-red-500 text-xs mt-1">{errorDescuento}</p>
                  )}
                  {productoSeleccionado && (
                    <p className="text-gray-500 text-xs mt-1" id="subtotal-original-info">
                      Subtotal bruto original: {formatMoney(parseFloat(productoSeleccionado.precio) * cantidad)}
                    </p>
                  )}
                </div>

                {descuentoAplicado > 0 && (
                  <div className="mt-3 p-2 bg-white rounded border border-gray-200" id="descuento-aplicado-info">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Descuento total aplicado:</span>
                      <span className="font-semibold text-red-600">
                        -${mostrarDecimales(descuentoAplicado)}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {tipoVenta === "1" && "Descuento gravado"}
                      {tipoVenta === "2" && "Descuento exento"}
                      {tipoVenta === "3" && "Descuento no sujeto"}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Tipo Venta</label>
                <select 
                  value={tipoVenta}
                  onChange={(e) => setTipoVenta(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="1">Gravado</option>
                  <option value="2">Exento</option>
                  <option value="3">No sujeto</option>
                </select>
              </div>

              {!esServicio && productoSeleccionado && productoSeleccionado.stock !== undefined && (
                <div className={`p-3 rounded-lg border ${
                  stockInsuficiente ? 'bg-red-50 border-red-200' : 'bg-blue-50 border-blue-200'
                }`}>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Stock disponible:</span>
                    <span className={`font-bold ${stockInsuficiente ? 'text-red-600' : 'text-blue-600'}`}>
                      {productoSeleccionado.stock}
                    </span>
                  </div>
                  {stockInsuficiente && (
                    <div className="flex items-center mt-2 text-red-600 text-sm">
                      <FaExclamationTriangle className="mr-1" />
                      <span>Stock insuficiente - Se ajustará stock al procesar</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-5">
              <div className="border-b border-gray-200 pb-2">
                <h3 className="font-semibold text-gray-900 text-lg">Buscar Producto</h3>
                <p className="text-xs text-gray-500 mt-1">
                  {tipoProducto === "1" 
                    ? "Mostrando solo productos (bienes)" 
                    : tipoProducto === "2" 
                    ? "Mostrando solo servicios" 
                    : "Mostrando productos y servicios"}
                </p>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-semibold text-gray-900">
                    Seleccionar Producto
                  </label>
                  <span className="text-xs text-red-600">Requerido</span>
                </div>

                <div className="relative mb-3">
                  <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Buscar por nombre, codigo o codigo de barras..."
                    className="w-full pl-10 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value.toLowerCase())}
                  />
                </div>

                {cargandoProductos && (
                  <div className="text-center py-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mx-auto"></div>
                    <p className="text-sm text-gray-600 mt-2">Cargando productos...</p>
                  </div>
                )}

                {errorCargaProductos && (
                  <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                    <p className="text-sm">Error: {errorCargaProductos}</p>
                    <button
                      onClick={() => window.location.reload()}
                      className="text-red-600 underline text-xs mt-1"
                    >
                      Reintentar
                    </button>
                  </div>
                )}

                {searchTerm.length >= 2 ? (
                  <div className="border border-gray-300 rounded-lg h-96 overflow-y-auto">
                    {productosFiltrados
                      .filter(producto =>
                        producto.nombre.toLowerCase().includes(searchTerm) ||
                        producto.codigo.toLowerCase().includes(searchTerm) ||
                        producto.codigo_barras?.toLowerCase().includes(searchTerm)
                      )
                      .map((producto) => (
                        <div
                          key={producto.id}
                          className={`p-3 border-b border-gray-200 cursor-pointer hover:bg-blue-50 transition-colors ${
                            productoSeleccionado?.id === producto.id ? 'bg-blue-100 border-l-4 border-blue-500' : ''
                          }`}
                          onClick={() => setProductoSeleccionado(producto)}
                        >
                          <div className="font-medium text-gray-900">{producto.nombre}</div>
                          <div className="text-sm text-gray-600 flex justify-between mt-1">
                            <span>Código: {producto.codigo}</span>
                            <span className="font-semibold text-green-600">
                              ${mostrarDecimales(producto.precio)}
                            </span>
                          </div>
                          <div className="text-xs text-gray-500 mt-1 flex flex-wrap justify-between gap-x-2">
                            <span>Tipo: {producto.es_servicio ? "Servicio" : "Producto"}</span>
                            <span>Sucursal: {producto.sucursal?.nombre || ""}</span>
                            {!producto.es_servicio && producto.stock !== undefined && (
                              <span>Stock: {producto.stock}</span>
                            )}
                          </div>
                        </div>
                      ))
                    }

                    {productosFiltrados.filter(producto =>
                      producto.nombre.toLowerCase().includes(searchTerm) ||
                      producto.codigo.toLowerCase().includes(searchTerm) ||
                      producto.codigo_barras?.toLowerCase().includes(searchTerm)
                    ).length === 0 && (
                      <div className="p-6 text-center text-gray-500">
                        <FaSearch className="mx-auto mb-2 text-2xl text-gray-400" />
                        <p>No se encontraron {tipoProducto === "1" ? "productos" : tipoProducto === "2" ? "servicios" : "items"}</p>
                        <p className="text-xs mt-1">con el término &quot;{searchTerm}&quot;</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="border border-gray-200 rounded-lg h-96 bg-gray-50 flex items-center justify-center">
                    <div className="text-center text-gray-500 px-6">
                      <FaSearch className="mx-auto mb-4 text-4xl text-gray-300" />
                      <h4 className="text-lg font-medium text-gray-700 mb-2">
                        {tipoProducto === "1" 
                          ? "Buscar Productos" 
                          : tipoProducto === "2" 
                          ? "Buscar Servicios" 
                          : "Buscar Productos y Servicios"}
                      </h4>
                      <p className="text-sm mb-2">Escriba al menos 2 caracteres para comenzar la búsqueda</p>
                      <div className="text-xs text-gray-400 space-y-1">
                        <p>• Puede buscar por nombre</p>
                        <p>• O por código</p>
                        <p>• Los resultados aparecerán automáticamente</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-5">
              <div className="border-b border-gray-200 pb-2">
                <h3 className="font-semibold text-gray-900 text-lg">Información de tributos</h3>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Seleccionar Impuesto:</label>
                <div className="flex gap-2 mb-2">
                  <select
                    className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-1/2"
                    value={impuestoSeleccionado}
                    onChange={(e) => setImpuestoSeleccionado(e.target.value)}
                    disabled={esExento || esNoSujeto}
                  >
                    <option value="20">20 - Impuesto al Valor Agregado 13%</option>
                  </select>
                  <button
                    onClick={agregarTributo}
                    className="px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                    disabled={!productoSeleccionado || esExento || esNoSujeto}
                  >
                    <FaPlus />
                  </button>
                </div>

                {tributos.length > 0 && (
                  <div className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                    <h4 className="font-semibold text-gray-900 mb-2">Tributos agregados:</h4>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {tributos.map((tributo, index) => (
                        <div key={index} className="flex justify-between items-center p-2 bg-white rounded border border-gray-200">
                          <div className="flex-1">
                            <div className="text-sm font-medium">{tributo.codigo} - {tributo.descripcion}</div>
                            <div className="text-xs text-gray-600">${mostrarDecimales(tributo.valor)}</div>
                          </div>
                          <button
                            onClick={() => eliminarTributo(tributo.codigo)}
                            className="text-red-500 hover:text-red-700 ml-2"
                            disabled={(tipoVenta === "1" && tributo.codigo === "20") || esExento || esNoSujeto}
                          >
                            <FaTrash size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {esNoSujeto && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-2">
                    <p className="text-sm text-yellow-800">
                      <strong>Producto No Sujeto:</strong> No se aplican impuestos ni tributos.
                    </p>
                  </div>
                )}
              </div>

              <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-4 text-center">Resumen del Item</h4>
                
                {productoSeleccionado && (
                  <div className="mb-4 p-3 bg-white rounded-lg border border-gray-200">
                    <h5 className="font-medium text-gray-700 mb-2 text-sm">Desglose Unitario:</h5>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="text-gray-600">Precio Original:</div>
                      <div className="text-right font-medium">${mostrarDecimales(desglose.unitario.brutoOriginal)}</div>
                      
                      <div className="text-gray-600">Descuento:</div>
                      <div className="text-right font-medium text-red-600">-${mostrarDecimales(desglose.unitario.descuento, 4)}</div>
                      
                      <div className="text-gray-600 border-t pt-1">Precio con Descuento:</div>
                      <div className="text-right font-medium border-t pt-1">${mostrarDecimales(desglose.unitario.bruto)}</div>
                      
                      <div className="text-gray-600">Precio Neto:</div>
                      <div className="text-right font-medium">${mostrarDecimales(desglose.unitario.neto)}</div>
                      
                      <div className="text-gray-600">IVA (13%):</div>
                      <div className="text-right font-medium">${mostrarDecimales(desglose.unitario.iva)}</div>
                    </div>
                  </div>
                )}
                
                <div className="space-y-3">
                  <div className="flex justify-between py-2">
                    <span className="text-gray-700">Subtotal Bruto Original:</span>
                    <span className="font-semibold text-gray-900">${mostrarDecimales(desglose.subtotal.brutoOriginal)}</span>
                  </div>
                  
                  {descuentoAplicado > 0 && (
                    <div className="flex justify-between py-2 border-t border-gray-100">
                      <span className="text-gray-700">Descuento Total:</span>
                      <span className="font-semibold text-red-600">-${mostrarDecimales(desglose.subtotal.descuento)}</span>
                    </div>
                  )}
                  
                  <div className="flex justify-between py-2 border-t border-gray-100">
                    <span className="text-gray-700">Subtotal con descuento:</span>
                    <span className="font-semibold text-gray-900">
                      ${mostrarDecimales(desglose.subtotal.bruto)}
                    </span>
                  </div>
                  
                  {tributos.map((tributo, index) => (
                    <div key={index} className="flex justify-between py-1">
                      <span className="text-sm text-gray-600">{tributo.descripcion}:</span>
                      <span className="text-sm font-medium">${mostrarDecimales(tributo.valor)}</span>
                    </div>
                  ))}
                  
                  <div className="flex justify-between py-3 border-t border-gray-300 mt-2">
                    <span className="text-lg font-semibold text-gray-900">Total:</span>
                    <span className="text-xl font-bold text-blue-700">${mostrarDecimales(calcularTotal())}</span>
                  </div>

                  {productoSeleccionado && tipoVenta === "1" && (
                    <div className="mt-3 p-2 bg-green-50 border border-green-200 rounded text-xs">
                      <div className="text-green-700 text-center">
                        Verificación: ${mostrarDecimales(desglose.unitario.neto)} + ${mostrarDecimales(desglose.unitario.iva)} = ${mostrarDecimales(desglose.unitario.bruto)}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-between items-center flex-shrink-0">
          <button
            onClick={onBackToSelector}
            className="px-6 py-2.5 bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400 transition-colors font-medium"
          >
            Volver al Selector
          </button>
          
          <div className="flex space-x-3">
            <button
              onClick={handleClose}
              className="px-6 py-2.5 bg-gray-300 text-black rounded-lg hover:bg-gray-400 transition-colors font-medium"
            >
              Cancelar
            </button>
            <button
              onClick={handleAgregarItem}
              className="px-8 py-2.5 bg-blue-700 text-white rounded-lg hover:bg-blue-600 transition-colors font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
              disabled={!productoSeleccionado || errorDescuento}
            >
              Agregar Item
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
