"use client";
import { useState, useEffect, useRef } from "react";
import { FaSearch, FaBars, FaPlus, FaTimes, FaEdit, FaTrash, FaFilePdf, FaFileExcel, FaSave, FaTimes as FaClose, FaBoxOpen, FaTruck, FaShoppingCart, FaBox } from "react-icons/fa";
import Sidebar from "../components/sidebar";
import Footer from "../components/footer";
import Navbar from "../components/navbar";
import { API_BASE_URL } from "@/lib/api";
import { useRouter } from "next/navigation";
import { addToast } from "../components/Toast";
import BarcodeScanner from "../components/BarcodeScanner.jsx";
import Scanner from "../components/Scanner.jsx";

export default function Productos({ initialProductos = [], user, hasHaciendaToken = false, haciendaStatus = {} }) {
    const router = useRouter();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [productos, setProductos] = useState(initialProductos || []);
    const [filteredProductos, setFilteredProductos] = useState(initialProductos || []);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showStockModal, setShowStockModal] = useState(false);
    const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
    const [showCancelConfirmModal, setShowCancelConfirmModal] = useState(false);
    const [showSearchResultsModal, setShowSearchResultsModal] = useState(false);
    const [showErrorModal, setShowErrorModal] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [nombreError, setNombreError] = useState("");
    const [codigoError, setCodigoError] = useState("");
    const [barcodeError, setBarcodeError] = useState("");
    
    // Estados para el menú de reportes
    const [showReportMenu, setShowReportMenu] = useState(false);
    const reportMenuRef = useRef(null);

    // Cerrar menú al hacer clic fuera
    useEffect(() => {
        function handleClickOutside(event) {
            if (reportMenuRef.current && !reportMenuRef.current.contains(event.target)) {
                setShowReportMenu(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);
    
    // Límites de caracteres para cada campo
    const LIMITES = {
        NOMBRE: 100,
        CODIGO: 20,
        CODIGO_BARRAS: 100,
        PRECIO: 10,
        STOCK: 10
    };

    const [formData, setFormData] = useState({
        id: null,
        nombre: "",
        codigo: "",
        codigo_barras: "",
        unidad: "",
        precio: 0,
        precio_costo: 0,
        stock: 0,
        es_servicio: false,
        idproveedor: ""
    });
    const [stockIncrement, setStockIncrement] = useState(0);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [selectedUnidad, setSelectedUnidad] = useState("");
    const [selectedProveedor, setSelectedProveedor] = useState("");
    
    // Función para obtener el código real que se enviará al backend
    const getCodigoUnidadBackend = (unidadSeleccionada) => {
        if (unidadSeleccionada === "Caja") {
            return "99";
        }
        return unidadSeleccionada;
    };

    const [unidades, setUnidades] = useState([
        { codigo: "1", nombre: "metro" },
        { codigo: "2", nombre: "Yarda" },
        { codigo: "6", nombre: "milímetro" },
        { codigo: "9", nombre: "kilómetro cuadrado" },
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
        { codigo: "55", nombre: "Millar" },
        { codigo: "56", nombre: "Medio millar" },
        { codigo: "57", nombre: "Ciento" },
        { codigo: "58", nombre: "Docena" },
        { codigo: "59", nombre: "Unidad" },
        { codigo: "99", nombre: "Otra" },
        { codigo: "Caja", nombre: "Caja" }
    ]);
    const [proveedores, setProveedores] = useState([]);
    const [productToDelete, setProductToDelete] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");

    const getNombreUnidad = (codigo) => {
        if (!codigo) return "Desconocido";
        const codigoNormalizado = codigo.toString().trim();
        if (codigoNormalizado === "99") {
            return "Otra/Caja";
        }
        const unidad = unidades.find(u => u.codigo === codigoNormalizado);
        return unidad ? unidad.nombre : "Desconocido";
    };

    const getNombreProveedor = (idproveedor) => {
        if (!idproveedor) return "Sin proveedor";
        const proveedor = proveedores.find(p => p.id === idproveedor);
        return proveedor ? proveedor.nombre : "Proveedor no encontrado";
    };

    const validateNumber = (value) => {
        return !isNaN(value) && value >= 0;
    };

    const validateStock = (value) => {
        return !isNaN(value) && value >= 0;
    };

    const validateNombre = (nombre) => {
        return nombre.length <= LIMITES.NOMBRE;
    };

    const validateCodigo = (codigo) => {
        return codigo.length <= LIMITES.CODIGO;
    };

    // Función para verificar si un código de barras ya existe
    const checkIfBarcodeExists = (codigo_barras, id = null) => {
        if (!codigo_barras) return false;
        return productos && Array.isArray(productos) && productos.some(producto => 
            producto.codigo_barras === codigo_barras && 
            producto.id !== id
        );
    };
    
    const [openScanner, setOpenScanner] = useState(false);
    const [productoEscaneado, setProductoEscaneado] = useState(null);
    const [stockEscaneo, setStockEscaneo] = useState("");

    const validateForm = () => {
        if (!validateNombre(formData.nombre)) {
            setNombreError(`El nombre no puede exceder los ${LIMITES.NOMBRE} caracteres.`);
            return false;
        } else {
            setNombreError("");
        }

        if (!validateCodigo(formData.codigo)) {
            setCodigoError(`El código no puede exceder los ${LIMITES.CODIGO} caracteres.`);
            return false;
        } else {
            setCodigoError("");
        }

        if (!validateNumber(formData.precio)) {
            setErrorMessage("El precio debe ser un número válido.");
            return false;
        }
        if (!validateStock(formData.stock)) {
            setErrorMessage("El stock debe ser un número válido (puede incluir decimales).");
            return false;
        }
        return true;
    };

    const handleNombreChange = (e) => {
        const { value } = e.target;
        const nombreValue = value.slice(0, LIMITES.NOMBRE);
        setFormData({ ...formData, nombre: nombreValue });
        
        if (!validateNombre(nombreValue)) {
            setNombreError(`El nombre no puede exceder los ${LIMITES.NOMBRE} caracteres.`);
        } else {
            setNombreError("");
        }
    };

    const handleCodigoChange = (e) => {
        const { value } = e.target;
        const codigoValue = value.slice(0, LIMITES.CODIGO);
        setFormData({ ...formData, codigo: codigoValue });
        
        if (!validateCodigo(codigoValue)) {
            setCodigoError(`El código no puede exceder los ${LIMITES.CODIGO} caracteres.`);
        } else {
            setCodigoError("");
        }
    };

    const handleBarcodeChange = (e) => {
        const value = e.target.value.slice(0, LIMITES.CODIGO_BARRAS);
        setFormData({ ...formData, codigo_barras: value });
        
        // Validación en tiempo real de código de barras duplicado
        if (value && checkIfBarcodeExists(value, formData.id)) {
            setBarcodeError(`⚠️ El código de barras "${value}" ya existe en otro producto`);
        } else {
            setBarcodeError("");
        }
    };

    const handleNumberChange = (e) => {
        const { name, value } = e.target;
        const cleanValue = value.replace(',', '.');
        const numValue = cleanValue === '' ? 0 : parseFloat(cleanValue);
        setFormData({ ...formData, [name]: isNaN(numValue) ? 0 : numValue });
    };

    const handleStockChange = (e) => {
        const { name, value } = e.target;
        const cleanValue = value.replace(',', '.');
        const numValue = cleanValue === '' ? 0 : parseFloat(cleanValue);
        if (!isNaN(numValue) && numValue >= 0) {
            setFormData({ ...formData, [name]: numValue });
        }
    };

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

        const timer = setTimeout(() => {
            setIsLoading(false);
        }, 1000);

        return () => {
            clearTimeout(timer);
            window.removeEventListener("resize", checkMobile);
        };
    }, []);

    useEffect(() => {
        setProductos(initialProductos || []);
        setFilteredProductos(initialProductos || []);
    }, [initialProductos]);

    useEffect(() => {
        const term = searchTerm.toLowerCase();

        const results = productos && Array.isArray(productos)
            ? productos.filter((producto) =>
                producto.id?.toString().includes(term) ||
                producto.codigo?.toLowerCase().includes(term) ||
                producto.codigo_barras?.toLowerCase().includes(term) ||
                producto.nombre?.toLowerCase().includes(term)
            )
            : [];

        setFilteredProductos(results);
    }, [searchTerm, productos]);

    const fetchProveedores = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/proveedores/getAll`, {
                method: "GET",
                credentials: "include",
            });

            if (!response.ok) {
                throw new Error("Error al obtener los proveedores");
            }

            const data = await response.json();
            setProveedores(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Error al obtener los proveedores:", error);
        }
    };

    useEffect(() => {
        fetchProveedores();
    }, []);

    const handleSearch = () => {
        if (searchTerm.trim() !== "") {
            setShowSearchResultsModal(true);
        }
    };

    const checkIfCodeExists = (codigo, id = null) => {
        return productos && Array.isArray(productos) && productos.some(producto => producto.codigo === codigo && producto.id !== id);
    };

    const fetchProductos = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/productos/getAll`, {
                method: "GET",
                credentials: "include",
            });

            if (!response.ok) {
                throw new Error("Error al obtener los productos");
            }

            const data = await response.json();
            setProductos(data);
            setFilteredProductos(data);
        } catch (error) {
            console.error("Error al obtener los productos:", error);
        }
    };

    const handleDownloadReport = async (format) => {
        setShowReportMenu(false);
        try {
            const endpoint = format === 'pdf' 
                ? `${API_BASE_URL}/reportes/productos/pdf`
                : `${API_BASE_URL}/reportes/productos/excel`;
            
            const response = await fetch(endpoint, {
                method: "GET",
                credentials: "include",
            });

            if (!response.ok) {
                const errorText = await response.text();
                let errorMsg = `Error al descargar ${format.toUpperCase()}`;
                
                try {
                    const errorData = JSON.parse(errorText);
                    errorMsg = errorData.error || errorData.mensaje || errorMsg;
                } catch {
                    if (errorText) errorMsg = errorText;
                }
                
                throw new Error(errorMsg);
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = format === 'pdf' ? 'productos.pdf' : 'productos.xlsx';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error(`Error al descargar reporte ${format}:`, error);
            setErrorMessage(error.message || `No se pudo descargar el reporte en ${format.toUpperCase()}`);
            setShowErrorModal(true);
        }
    };

    const handleSaveNewProduct = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            setShowErrorModal(true);
            return;
        }

        if (checkIfCodeExists(formData.codigo)) {
            setErrorMessage("Este código ya pertenece a un producto. Por favor verifique los datos.");
            setShowErrorModal(true);
            return;
        }

        // Validar código de barras duplicado
        if (checkIfBarcodeExists(formData.codigo_barras)) {
            setErrorMessage(`❌ El código de barras "${formData.codigo_barras}" ya está registrado en otro producto de esta sucursal.`);
            setShowErrorModal(true);
            return;
        }

        const codigoUnidadBackend = getCodigoUnidadBackend(selectedUnidad);

        const producto = {
            nombre: formData.nombre,
            codigo: formData.codigo,
            codigo_barras: formData.codigo_barras || null,
            unidad: codigoUnidadBackend,
            precio: parseFloat(formData.precio),
            precio_costo: parseFloat(formData.precio_costo || 0),
            stock: parseFloat(formData.stock),
            es_servicio: formData.es_servicio,
            idproveedor: selectedProveedor || null
        };

        try {
            const response = await fetch(`${API_BASE_URL}/productos/addPro`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify(producto),
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                const detail = errorData.detalle || errorData.details;
                const message = errorData.message || errorData.error || "Error al agregar el producto";
                setErrorMessage(detail ? `${message}: ${detail}` : message);
                setShowErrorModal(true);
                return;
            }

            setShowAddModal(false);
            setFormData({
                id: null,
                nombre: "",
                codigo: "",
                codigo_barras: "",
                unidad: "",
                precio: 0,
                precio_costo: 0,
                stock: 0,
                es_servicio: false,
                idproveedor: ""
            });
            setSelectedUnidad("");
            setSelectedProveedor("");
            setBarcodeError("");
            fetchProductos();
        } catch (error) {
            console.error("Error al agregar el producto:", error);
            setErrorMessage(error.message || "Ocurrió un error inesperado. Por favor, inténtelo de nuevo.");
            setShowErrorModal(true);
        }
    };

    const handleUpdateProduct = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            setShowErrorModal(true);
            return;
        }

        if (checkIfCodeExists(formData.codigo, formData.id)) {
            setErrorMessage("Este código ya pertenece a un producto. Por favor verifique los datos.");
            setShowErrorModal(true);
            return;
        }

        // Validar código de barras duplicado (excluyendo el producto actual)
        if (checkIfBarcodeExists(formData.codigo_barras, formData.id)) {
            setErrorMessage(`❌ El código de barras "${formData.codigo_barras}" ya está registrado en otro producto de esta sucursal.`);
            setShowErrorModal(true);
            return;
        }

        const codigoUnidadBackend = getCodigoUnidadBackend(selectedUnidad);

        const producto = {
            nombre: formData.nombre,
            codigo: formData.codigo,
            codigo_barras: formData.codigo_barras || null,
            unidad: codigoUnidadBackend,
            precio: parseFloat(formData.precio),
            precio_costo: parseFloat(formData.precio_costo || 0),
            stock: parseFloat(formData.stock),
            es_servicio: formData.es_servicio,
            idproveedor: selectedProveedor || null
        };

        try {
            const response = await fetch(`${API_BASE_URL}/productos/updatePro/${formData.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify(producto),
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error("ERROR BACKEND:", errorText);
                
                if (errorText.includes("codigo_barras") && errorText.includes("unique")) {
                    setErrorMessage(`❌ El código de barras "${formData.codigo_barras}" ya está registrado en otro producto de esta sucursal.`);
                    setShowErrorModal(true);
                    return;
                }
                
                throw new Error(errorText || "Error al actualizar el producto");
            }

            setShowEditModal(false);
            setFormData({
                id: null,
                nombre: "",
                codigo: "",
                codigo_barras: "",
                unidad: "",
                precio: 0,
                precio_costo: 0,
                stock: 0,
                es_servicio: false,
                idproveedor: ""
            });
            setSelectedUnidad("");
            setSelectedProveedor("");
            setBarcodeError("");
            fetchProductos();
        } catch (error) {
            console.error("Error al actualizar el producto:", error);
            setErrorMessage("Ocurrió un error inesperado. Por favor, inténtelo de nuevo.");
            setShowErrorModal(true);
        }
    };

    const handleIncrementStock = async (e) => {
        e.preventDefault();
        
        if (!selectedProduct) return;
        
        const cantidad = parseFloat(stockIncrement);
        if (isNaN(cantidad) || cantidad <= 0) {
            setErrorMessage("La cantidad debe ser un número positivo (puede incluir decimales).");
            setShowErrorModal(true);
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/productos/incrementStock/${selectedProduct.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({ cantidad: cantidad }),
            });

            if (!response.ok) {
                throw new Error("Error al incrementar el stock");
            }

            const updatedProductos = Array.isArray(productos)
                ? productos.map(p => 
                    p.id === selectedProduct.id 
                        ? { ...p, stock: parseFloat(p.stock) + cantidad } 
                        : p
                )
                : productos;

            setProductos(Array.isArray(updatedProductos) ? updatedProductos : []);
            setFilteredProductos(Array.isArray(updatedProductos) ? updatedProductos : []);
            setShowStockModal(false);
            setStockIncrement(0);
            setSelectedProduct(null);
        } catch (error) {
            console.error("Error al incrementar el stock:", error);
            setErrorMessage("Error al incrementar el stock");
            setShowErrorModal(true);
        }
    };

    const handleOpenStockModal = (producto) => {
        setSelectedProduct(producto);
        setStockIncrement(0);
        setShowStockModal(true);
    };

    const handleDeleteProduct = async (productoId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/productos/deletePro/${productoId}`, {
                method: "DELETE",
                credentials: "include",
            });

            if (!response.ok) {
                setErrorMessage("Error al eliminar el producto.");
                setShowErrorModal(true);
            }

            fetchProductos();
        } catch (error) {
            console.error("Error al eliminar el producto:", error);
            setErrorMessage("Error al eliminar el producto.");
            setShowErrorModal(true);
        }
    };

    const handleEditClick = (producto) => {
        setFormData({
            id: producto.id,
            nombre: producto.nombre,
            codigo: producto.codigo,
            codigo_barras: producto.codigo_barras || "",
            unidad: producto.unidad,
            precio: producto.precio,
            precio_costo: producto.precio_costo || 0,
            stock: producto.stock,
            es_servicio: producto.es_servicio,
            idproveedor: producto.idproveedor || ""
        });
        setSelectedUnidad(producto.unidad);
        setSelectedProveedor(producto.idproveedor || "");
        setBarcodeError("");
        setShowEditModal(true);
    };

    const handleDeleteClick = (productoId) => {
        setProductToDelete(productoId);
        setShowDeleteConfirmModal(true);
    };
    
    const manejarCodigoEscaneado = (codigo) => {
        const productoExistente = productos.find(p => p.codigo === codigo);

        if (productoExistente) {
            setProductoEscaneado({
                ...productoExistente,
                existe: true
            });
        } else {
            setProductoEscaneado({
                codigo: codigo,
                nombre: "",
                precio: 0,
                stock: 0,
                idproveedor: "",
                existe: false
            });
        }

        setStockEscaneo("");
    };

    const toggleSidebar = () => {
        setSidebarOpen(!sidebarOpen);
    };

    const hasChanges = () => {
        return Object.values(formData).some(val => {
            if (typeof val === 'string') {
                return val.trim() !== '';
            } else if (typeof val === 'number') {
                return val !== 0;
            }
            return false;
        });
    };

    const handleManageSuppliers = () => {
        router.push("/dashboard/proveedores");
    };

    const handleMakePurchase = () => {
        router.push("/dashboard/compras");
    };

    const [currentPage, setCurrentPage] = useState(1);
    const productosPorPagina = 10;
    const totalPaginas = Math.ceil((Array.isArray(filteredProductos) ? filteredProductos.length : 0) / productosPorPagina);
    const safeCurrentPage = Math.min(Math.max(1, currentPage), Math.max(1, totalPaginas || 1));
    const productosPagina = Array.isArray(filteredProductos)
        ? filteredProductos.slice(
            (safeCurrentPage - 1) * productosPorPagina,
            safeCurrentPage * productosPorPagina
          )
        : [];

    return (
        <div className="flex flex-col h-screen bg-gradient-to-br from-indigo-50 to-blue-50">
            <div className="flex flex-1 h-full overflow-hidden">
                <Sidebar sidebarOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

                <div className="flex-1 flex flex-col overflow-hidden">
                    <Navbar 
                        user={user}
                        hasHaciendaToken={hasHaciendaToken}
                        haciendaStatus={haciendaStatus}
                        onToggleSidebar={toggleSidebar}
                        sidebarOpen={sidebarOpen}
                    />

                    <div className="flex-1 p-4 md:p-6 overflow-y-auto">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                            <div className="flex items-center">
                                <h2 className="text-2xl font-bold text-gray-800 tracking-tight">Productos</h2>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                                <button
                                    onClick={() => setShowAddModal(true)}
                                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors shadow-sm flex items-center justify-center"
                                >
                                    <FaPlus className="mr-2" /> Agregar
                                </button>
                                <button
                                    onClick={() => setOpenScanner(true)}
                                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2"
                                >
                                    <Scanner size={20} />
                                    Escanear
                                </button>
                                <button
                                    onClick={handleManageSuppliers}
                                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md transition-colors shadow-sm flex items-center justify-center"
                                >
                                    <FaTruck className="mr-2" /> Proveedores
                                </button>
                                <button
                                    onClick={handleMakePurchase}
                                    className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-md transition-colors shadow-sm flex items-center justify-center"
                                >
                                    <FaShoppingCart className="mr-2" /> Compras
                                </button>
                                
                                <div className="relative" ref={reportMenuRef}>
                                    <button
                                        onClick={() => setShowReportMenu(!showReportMenu)}
                                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md transition-colors shadow-sm flex items-center justify-center"
                                    >
                                        <FaFilePdf className="mr-2" /> Reporte
                                    </button>
                                    {showReportMenu && (
                                        <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-20 border border-gray-200">
                                            <div className="py-1">
                                                <button
                                                    onClick={() => handleDownloadReport('pdf')}
                                                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
                                                >
                                                    <FaFilePdf className="mr-2 text-red-500" /> PDF
                                                </button>
                                                <button
                                                    onClick={() => handleDownloadReport('excel')}
                                                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
                                                >
                                                    <FaFileExcel className="mr-2 text-green-600" /> Excel
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="mb-6">
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Buscar por ID, código, código barras o nombre"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="text-gray-900 w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                                <button
                                    onClick={handleSearch}
                                    className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                                >
                                    <FaSearch />
                                </button>
                            </div>
                        </div>

                        <div className="hidden md:block bg-white rounded-lg shadow border border-gray-200">
                            <div className="overflow-x-auto">
                                <table className="min-w-full">
                                    <thead className="bg-gray-50 sticky top-0 z-10">
                                        <tr>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Código</th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Código Barras</th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Unidad</th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Precio venta</th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Precio Costo</th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Proveedor</th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {productosPagina && Array.isArray(productosPagina) && productosPagina.length > 0 ? productosPagina.map((producto) => (
                                            <tr key={producto.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-center">{producto.nombre}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-center">{producto.codigo}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-center">{producto.codigo_barras || "—"}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-center">{getNombreUnidad(producto.unidad)}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-center">{typeof producto.precio === 'number' ? producto.precio.toFixed(2) : producto.precio}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-center">{producto.precio_costo ? `$${typeof producto.precio_costo === 'number' ? producto.precio_costo.toFixed(2) : producto.precio_costo}` : "—"}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-center">{typeof producto.stock === 'number' ? producto.stock.toString() : producto.stock}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-center">{getNombreProveedor(producto.idproveedor)}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-center">
                                                    <div className="flex justify-center items-center space-x-2">
                                                        <button
                                                            onClick={() => handleEditClick(producto)}
                                                            className="text-blue-600 hover:text-blue-800"
                                                            aria-label="Editar"
                                                        >
                                                            <FaEdit />
                                                        </button>
                                                        <button
                                                            onClick={() => handleOpenStockModal(producto)}
                                                            className="text-green-600 hover:text-green-800"
                                                            aria-label="Añadir stock"
                                                        >
                                                            <FaBoxOpen />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteClick(producto.id)}
                                                            className="text-red-600 hover:text-red-800"
                                                            aria-label="Eliminar"
                                                        >
                                                            <FaTrash />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )) : (
                                            <tr>
                                                <td colSpan={9} className="px-6 py-12 text-center text-gray-500">
                                                    <FaBox className="mx-auto text-4xl text-gray-300 mb-3" />
                                                    <p className="text-sm font-medium">No hay productos registrados</p>
                                                    <p className="text-xs text-gray-400 mt-1">Agrega tu primer producto usando el botón &quot;Agregar&quot;</p>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <div className="flex justify-center items-center py-4 space-x-2 border-t border-gray-200">
                                <button
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className={`px-3 py-1 rounded-md border ${currentPage === 1 ? 'bg-gray-200 text-gray-400' : 'bg-white text-blue-600 hover:bg-blue-50'}`}
                                >
                                    Anterior
                                </button>
                                <span className="px-2 text-sm text-gray-700">
                                    Página {currentPage} de {totalPaginas}
                                </span>
                                <button
                                    onClick={() => setCurrentPage((p) => Math.min(totalPaginas, p + 1))}
                                    disabled={currentPage === totalPaginas || totalPaginas === 0}
                                    className={`px-3 py-1 rounded-md border ${currentPage === totalPaginas || totalPaginas === 0 ? 'bg-gray-200 text-gray-400' : 'bg-white text-blue-600 hover:bg-blue-50'}`}
                                >
                                    Siguiente
                                </button>
                            </div>
                        </div>

                        <div className="md:hidden">
                            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                                {productosPagina && Array.isArray(productosPagina) && productosPagina.length > 0 ? productosPagina.map((producto) => (
                                    <div key={producto.id} className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
                                        <div className="flex justify-between items-start">
                                            <h3 className="text-lg font-medium text-gray-900">{producto.nombre}</h3>
                                            <div className="flex space-x-2">
                                                <button
                                                    onClick={() => handleEditClick(producto)}
                                                    className="text-blue-600 hover:text-blue-800"
                                                    aria-label="Editar"
                                                >
                                                    <FaEdit />
                                                </button>
                                                <button
                                                    onClick={() => handleOpenStockModal(producto)}
                                                    className="text-green-600 hover:text-green-800"
                                                    aria-label="Añadir stock"
                                                >
                                                    <FaBoxOpen />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteClick(producto.id)}
                                                    className="text-red-600 hover:text-red-800"
                                                    aria-label="Eliminar"
                                                >
                                                    <FaTrash />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="mt-4 space-y-2">
                                            <div className="flex justify-between">
                                                <span className="text-sm font-medium text-gray-500">Código:</span>
                                                <span className="text-sm text-gray-900">{producto.codigo}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-sm font-medium text-gray-500">Unidad:</span>
                                                <span className="text-sm text-gray-900">{getNombreUnidad(producto.unidad)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-sm font-medium text-gray-500">Precio:</span>
                                                <span className="text-sm text-gray-900">{typeof producto.precio === 'number' ? producto.precio.toFixed(2) : producto.precio}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-sm font-medium text-gray-500">Stock:</span>
                                                <span className="text-sm text-gray-900">{typeof producto.stock === 'number' ? producto.stock.toString() : producto.stock}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-sm font-medium text-gray-500">Proveedor:</span>
                                                <span className="text-sm text-gray-900">{getNombreProveedor(producto.idproveedor)}</span>
                                            </div>
                                        </div>
                                    </div>
                                )) : (
                                    <div className="text-center py-12 text-gray-500">
                                        <FaBox className="mx-auto text-4xl text-gray-300 mb-3" />
                                        <p className="text-sm font-medium">No hay productos registrados</p>
                                    </div>
                                )}
                            </div>
                            <div className="flex justify-center items-center py-4 space-x-2 mt-4">
                                <button
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className={`px-3 py-1 rounded-md border ${currentPage === 1 ? 'bg-gray-200 text-gray-400' : 'bg-white text-blue-600 hover:bg-blue-50'}`}
                                >
                                    Anterior
                                </button>
                                <span className="px-2 text-sm text-gray-700">
                                    Página {currentPage} de {totalPaginas}
                                </span>
                                <button
                                    onClick={() => setCurrentPage((p) => Math.min(totalPaginas, p + 1))}
                                    disabled={currentPage === totalPaginas || totalPaginas === 0}
                                    className={`px-3 py-1 rounded-md border ${currentPage === totalPaginas || totalPaginas === 0 ? 'bg-gray-200 text-gray-400' : 'bg-white text-blue-600 hover:bg-blue-50'}`}
                                >
                                    Siguiente
                                </button>
                            </div>
                        </div>
                    </div>

                    <Footer />
                </div>
            </div>

            {/* Modal de Agregar Producto */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-lg max-w-md w-full max-h-screen overflow-y-auto">
                        <div className="flex items-center justify-between px-6 py-4 border-b">
                            <h3 className="text-lg font-medium text-gray-900">Agregar Producto</h3>
                            <button
                                onClick={() => {
                                    if (hasChanges()) {
                                        setShowCancelConfirmModal(true);
                                    } else {
                                        setShowAddModal(false);
                                    }
                                }}
                                className="text-gray-400 hover:text-gray-500"
                                aria-label="Cerrar"
                            >
                                <FaClose className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="px-6 py-4">
                            <form onSubmit={handleSaveNewProduct}>
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="nombre">
                                        Nombre del Producto *
                                    </label>
                                    <input
                                        type="text"
                                        id="nombre"
                                        name="nombre"
                                        value={formData.nombre}
                                        onChange={handleNombreChange}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        required
                                        maxLength={LIMITES.NOMBRE}
                                    />
                                    {nombreError && <p className="text-red-500 text-sm mt-1">{nombreError}</p>}
                                    <p className="text-xs text-gray-500 mt-1">{formData.nombre.length}/{LIMITES.NOMBRE} caracteres</p>
                                </div>

                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="codigo">
                                        Código *
                                    </label>
                                    <input
                                        type="text"
                                        id="codigo"
                                        name="codigo"
                                        value={formData.codigo}
                                        onChange={handleCodigoChange}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        required
                                        maxLength={LIMITES.CODIGO}
                                    />
                                    {codigoError && <p className="text-red-500 text-sm mt-1">{codigoError}</p>}
                                    <p className="text-xs text-gray-500 mt-1">{formData.codigo.length}/{LIMITES.CODIGO} caracteres</p>
                                </div>
                                
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="codigo_barras">
                                        Código de Barra
                                    </label>
                                    <input
                                        type="text"
                                        id="codigo_barras"
                                        name="codigo_barras"
                                        value={formData.codigo_barras ?? ""}
                                        onChange={handleBarcodeChange}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        placeholder="Ingrese el código de barras"
                                        maxLength={LIMITES.CODIGO_BARRAS}
                                    />
                                    {barcodeError && <p className="text-red-500 text-sm mt-1">{barcodeError}</p>}
                                    <p className="text-xs text-gray-500 mt-1">{formData.codigo_barras?.length || 0}/{LIMITES.CODIGO_BARRAS} caracteres</p>
                                </div>

                                <div className="mb-4">
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            id="es_servicio"
                                            name="es_servicio"
                                            checked={formData.es_servicio}
                                            onChange={(e) => setFormData({ ...formData, es_servicio: e.target.checked })}
                                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                        />
                                        <label htmlFor="es_servicio" className="ml-2 block text-sm text-gray-900">
                                            ¿Es un servicio?
                                        </label>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Marque esta casilla si está agregando un servicio en lugar de un producto físico.
                                    </p>
                                </div>

                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="unidad">
                                        Unidad *
                                    </label>
                                    <select
                                        id="unidad"
                                        name="unidad"
                                        value={selectedUnidad}
                                        onChange={(e) => setSelectedUnidad(e.target.value)}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        required
                                    >
                                        <option value="">Seleccione una unidad</option>
                                        {unidades.map((unidad) => (
                                            <option key={unidad.codigo} value={unidad.codigo}>
                                                {unidad.nombre}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="proveedor">
                                        Proveedor
                                    </label>
                                    <select
                                        id="proveedor"
                                        name="proveedor"
                                        value={selectedProveedor}
                                        onChange={(e) => setSelectedProveedor(e.target.value)}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    >
                                        <option value="">Seleccione un proveedor</option>
                                        {Array.isArray(proveedores) && proveedores.length > 0 ? proveedores.map((proveedor) => (
                                            <option key={proveedor.id} value={proveedor.id}>
                                                {proveedor.nombre} ({proveedor.codigo})
                                            </option>
                                        )) : null}
                                    </select>
                                </div>

                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="precio">
                                        Precio Venta *
                                    </label>
                                    <input
                                        type="number"
                                        id="precio"
                                        name="precio"
                                        value={formData.precio}
                                        onChange={handleNumberChange}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        required
                                        step="any"
                                        min="0"
                                    />
                                </div>
                                
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="precio_costo">
                                        Precio Costo
                                    </label>
                                    <input
                                        type="number"
                                        id="precio_costo"
                                        name="precio_costo"
                                        value={formData.precio_costo}
                                        onChange={handleNumberChange}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        step="any"
                                        min="0"
                                    />
                                </div>

                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="stock">
                                        Stock *
                                    </label>
                                    <input
                                        type="number"
                                        id="stock"
                                        name="stock"
                                        value={formData.stock}
                                        onChange={handleStockChange}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        required
                                        min="0"
                                        step="any"
                                    />
                                </div>

                                <div className="flex justify-end gap-3 mt-6">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (hasChanges()) {
                                                setShowCancelConfirmModal(true);
                                            } else {
                                                setShowAddModal(false);
                                            }
                                        }}
                                        className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-md transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={!!barcodeError}
                                        className={`px-4 py-2 rounded-md transition-colors ${barcodeError ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
                                    >
                                        Guardar
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Editar Producto */}
            {showEditModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-lg max-w-md w-full max-h-screen overflow-y-auto">
                        <div className="flex items-center justify-between px-6 py-4 border-b">
                            <h3 className="text-lg font-medium text-gray-900">Editar Producto</h3>
                            <button
                                onClick={() => {
                                    if (hasChanges()) {
                                        setShowCancelConfirmModal(true);
                                    } else {
                                        setShowEditModal(false);
                                    }
                                }}
                                className="text-gray-400 hover:text-gray-500"
                                aria-label="Cerrar"
                            >
                                <FaClose className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="px-6 py-4">
                            <form onSubmit={handleUpdateProduct}>
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="nombre">
                                        Nombre del Producto *
                                    </label>
                                    <input
                                        type="text"
                                        id="nombre"
                                        name="nombre"
                                        value={formData.nombre}
                                        onChange={handleNombreChange}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        required
                                        maxLength={LIMITES.NOMBRE}
                                    />
                                    {nombreError && <p className="text-red-500 text-sm mt-1">{nombreError}</p>}
                                    <p className="text-xs text-gray-500 mt-1">{formData.nombre.length}/{LIMITES.NOMBRE} caracteres</p>
                                </div>

                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="codigo">
                                        Código *
                                    </label>
                                    <input
                                        type="text"
                                        id="codigo"
                                        name="codigo"
                                        value={formData.codigo}
                                        onChange={handleCodigoChange}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        required
                                        maxLength={LIMITES.CODIGO}
                                    />
                                    {codigoError && <p className="text-red-500 text-sm mt-1">{codigoError}</p>}
                                    <p className="text-xs text-gray-500 mt-1">{formData.codigo.length}/{LIMITES.CODIGO} caracteres</p>
                                </div>
                                
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="codigo_barras">
                                        Código de Barra
                                    </label>
                                    <input
                                        type="text"
                                        id="codigo_barras"
                                        name="codigo_barras"
                                        value={formData.codigo_barras || ""}
                                        onChange={handleBarcodeChange}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        maxLength={LIMITES.CODIGO_BARRAS}
                                    />
                                    {barcodeError && <p className="text-red-500 text-sm mt-1">{barcodeError}</p>}
                                    <p className="text-xs text-gray-500 mt-1">{formData.codigo_barras?.length || 0}/{LIMITES.CODIGO_BARRAS} caracteres</p>
                                </div>
                                
                                <div className="mb-4">
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            id="es_servicio_edit"
                                            name="es_servicio"
                                            checked={formData.es_servicio}
                                            onChange={(e) => setFormData({ ...formData, es_servicio: e.target.checked })}
                                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                        />
                                        <label htmlFor="es_servicio_edit" className="ml-2 block text-sm text-gray-900">
                                            ¿Es un servicio?
                                        </label>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Marque esta casilla si es un servicio en lugar de un producto físico.
                                    </p>
                                </div>
                                
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="unidad">
                                        Unidad *
                                    </label>
                                    <select
                                        id="unidad"
                                        name="unidad"
                                        value={selectedUnidad}
                                        onChange={(e) => setSelectedUnidad(e.target.value)}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        required
                                    >
                                        <option value="">Seleccione una unidad</option>
                                        {unidades.map((unidad) => (
                                            <option key={unidad.codigo} value={unidad.codigo}>
                                                {unidad.nombre}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="proveedor">
                                        Proveedor
                                    </label>
                                    <select
                                        id="proveedor"
                                        name="proveedor"
                                        value={selectedProveedor}
                                        onChange={(e) => setSelectedProveedor(e.target.value)}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    >
                                        <option value="">Seleccione un proveedor</option>
                                        {Array.isArray(proveedores) && proveedores.length > 0 ? proveedores.map((proveedor) => (
                                            <option key={proveedor.id} value={proveedor.id}>
                                                {proveedor.nombre} ({proveedor.codigo})
                                            </option>
                                        )) : null}
                                    </select>
                                </div>
                                
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="precio">
                                        Precio Venta *
                                    </label>
                                    <input
                                        type="number"
                                        id="precio"
                                        name="precio"
                                        value={formData.precio}
                                        onChange={handleNumberChange}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        required
                                        step="any"
                                        min="0"
                                    />
                                </div>
                                
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="precio_costo">
                                        Precio Costo
                                    </label>
                                    <input
                                        type="number"
                                        id="precio_costo"
                                        name="precio_costo"
                                        value={formData.precio_costo || 0}
                                        onChange={handleNumberChange}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        step="any"
                                        min="0"
                                    />
                                </div>

                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="stock">
                                        Stock *
                                    </label>
                                    <input
                                        type="number"
                                        id="stock"
                                        name="stock"
                                        value={formData.stock}
                                        onChange={handleStockChange}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        required
                                        min="0"
                                        step="any"
                                    />
                                </div>
                                
                                <div className="flex justify-end gap-3 mt-6">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (hasChanges()) {
                                                setShowCancelConfirmModal(true);
                                            } else {
                                                setShowEditModal(false);
                                            }
                                        }}
                                        className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-md transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={!!barcodeError}
                                        className={`px-4 py-2 rounded-md transition-colors ${barcodeError ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
                                    >
                                        Guardar Cambios
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Añadir Stock */}
            {showStockModal && selectedProduct && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
                        <div className="flex items-center justify-between px-6 py-4 border-b">
                            <h3 className="text-lg font-medium text-gray-900">Añadir Stock</h3>
                            <button
                                onClick={() => setShowStockModal(false)}
                                className="text-gray-400 hover:text-gray-500"
                                aria-label="Cerrar"
                            >
                                <FaClose className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="px-6 py-4">
                            <div className="mb-4">
                                <p className="text-sm text-gray-700 mb-2">
                                    Producto: <span className="font-medium">{selectedProduct.nombre}</span>
                                </p>
                                <p className="text-sm text-gray-700 mb-2">
                                    Código: <span className="font-medium">{selectedProduct.codigo}</span>
                                </p>
                                <p className="text-sm text-gray-700 mb-4">
                                    Stock actual: <span className="font-medium">{typeof selectedProduct.stock === 'number' ? selectedProduct.stock.toString() : selectedProduct.stock}</span>
                                </p>
                            </div>
                            <form onSubmit={handleIncrementStock}>
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="cantidad">
                                        Cantidad a añadir
                                    </label>
                                    <input
                                        type="number"
                                        id="cantidad"
                                        name="cantidad"
                                        value={stockIncrement}
                                        onChange={(e) => {
                                            const value = e.target.value.replace(',', '.');
                                            setStockIncrement(value);
                                        }}
                                        className="text-black w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        required
                                        min="0.0001"
                                        step="any"
                                    />
                                </div>
                                <div className="mb-4">
                                    <p className="text-sm text-gray-700">
                                        Nuevo stock: <span className="font-medium">{parseFloat(selectedProduct.stock) + (parseFloat(stockIncrement) || 0)}</span>
                                    </p>
                                </div>
                                <div className="flex justify-end gap-3 mt-6">
                                    <button
                                        type="button"
                                        onClick={() => setShowStockModal(false)}
                                        className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-md transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md transition-colors"
                                    >
                                        Añadir Stock
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Confirmar Eliminación */}
            {showDeleteConfirmModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
                        <div className="flex items-center justify-between px-6 py-4 border-b">
                            <h3 className="text-lg font-medium text-gray-900">Confirmar Eliminación</h3>
                            <button
                                onClick={() => setShowDeleteConfirmModal(false)}
                                className="text-gray-400 hover:text-gray-500"
                                aria-label="Cerrar"
                            >
                                <FaClose className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="px-6 py-4">
                            <p className="text-gray-700 mb-4">
                                ¿Estás seguro de que deseas eliminar este producto? Esta acción no se puede revertir.
                            </p>
                            <div className="flex justify-end gap-3">
                                <button
                                    onClick={() => setShowDeleteConfirmModal(false)}
                                    className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-md transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={() => {
                                        handleDeleteProduct(productToDelete);
                                        setShowDeleteConfirmModal(false);
                                    }}
                                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
                                >
                                    Eliminar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Confirmar Cancelación */}
            {showCancelConfirmModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
                        <div className="flex items-center justify-between px-6 py-4 border-b">
                            <h3 className="text-lg font-medium text-gray-900">Confirmar Cancelación</h3>
                            <button
                                onClick={() => setShowCancelConfirmModal(false)}
                                className="text-gray-400 hover:text-gray-500"
                                aria-label="Cerrar"
                            >
                                <FaClose className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="px-6 py-4">
                            <p className="text-gray-700 mb-4">
                                Tienes cambios sin guardar. ¿Estás seguro de que deseas cancelar?
                            </p>
                            <div className="flex justify-end gap-3">
                                <button
                                    onClick={() => setShowCancelConfirmModal(false)}
                                    className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-md transition-colors"
                                >
                                    Continuar Editando
                                </button>
                                <button
                                    onClick={() => {
                                        setShowCancelConfirmModal(false);
                                        setShowAddModal(false);
                                        setShowEditModal(false);
                                        setFormData({
                                            id: null,
                                            nombre: "",
                                            codigo: "",
                                            codigo_barras: "",
                                            unidad: "",
                                            precio: 0,
                                            precio_costo: 0,
                                            stock: 0,
                                            es_servicio: false,
                                            idproveedor: ""
                                        });
                                        setSelectedUnidad("");
                                        setSelectedProveedor("");
                                        setBarcodeError("");
                                    }}
                                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
                                >
                                    Confirmar Cancelación
                                </button>
                            </div>
                        </div>
                    </div>
    </div>
            )}

            {/* Modal de Error */}
            {showErrorModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
                        <div className="flex items-center justify-between px-6 py-4 border-b">
                            <h3 className="text-lg font-medium text-gray-900">Error</h3>
                            <button
                                onClick={() => setShowErrorModal(false)}
                                className="text-gray-400 hover:text-gray-500"
                                aria-label="Cerrar"
                            >
                                <FaClose className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="px-6 py-4">
                            <p className="text-gray-700 mb-4">{errorMessage}</p>
                            <div className="flex justify-end">
                                <button
                                    onClick={() => setShowErrorModal(false)}
                                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors"
                                >
                                    Cerrar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Resultados de Búsqueda */}
            {showSearchResultsModal && ( 
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full max-h-screen overflow-y-auto">
                        <div className="flex items-center justify-between px-6 py-4 border-b">
                            <h3 className="text-lg font-medium text-gray-900">Resultados de la Búsqueda</h3>
                            <button
                                onClick={() => setShowSearchResultsModal(false)}
                                className="text-gray-400 hover:text-gray-500"
                                aria-label="Cerrar"
                            >
                                <FaClose className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="px-6 py-4">
                            {filteredProductos && Array.isArray(filteredProductos) && filteredProductos.length > 0 ? (
                                <div className="space-y-4">
                                    {filteredProductos.map((producto) => (
                                        <div key={producto.id} className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
                                            <div className="flex justify-between items-start">
                                                <h3 className="text-lg font-medium text-gray-900">{producto.nombre}</h3>
                                            </div>
                                            <div className="mt-4 space-y-2">
                                                <div className="flex justify-between">
                                                    <span className="text-sm font-medium text-gray-500">Código:</span>
                                                    <span className="text-sm text-gray-900">{producto.codigo}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-sm font-medium text-gray-500">Unidad:</span>
                                                    <span className="text-sm text-gray-900">{getNombreUnidad(producto.unidad)}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-sm font-medium text-gray-500">Precio:</span>
                                                    <span className="text-sm text-gray-900">{typeof producto.precio === 'number' ? producto.precio.toFixed(2) : producto.precio}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-sm font-medium text-gray-500">Stock:</span>
                                                    <span className="text-sm text-gray-900">{typeof producto.stock === 'number' ? producto.stock.toString() : producto.stock}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-sm font-medium text-gray-500">Proveedor:</span>
                                                    <span className="text-sm text-gray-900">{getNombreProveedor(producto.idproveedor)}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-gray-700">No se encontraron resultados.</p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {openScanner && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl p-6 w-[1000px] max-w-[95%]">
                        <h2 className="text-2xl font-bold mb-4">
                            Escanear Código de Barras
                        </h2>

                        <div className="flex gap-6">
                            <div className="w-1/2">
                                <BarcodeScanner
                                    onDetected={(codigo) => {
                                        manejarCodigoEscaneado(codigo);
                                    }}
                                />
                            </div>

                            <div className="w-1/2">
                                {!productoEscaneado && (
                                    <p className="text-gray-500">
                                        Escanea un producto...
                                    </p>
                                )}

                                {productoEscaneado && (
                                    <div className="border p-4 rounded-lg shadow">
                                        <h3 className="font-bold text-lg mb-3">
                                            {productoEscaneado.existe
                                                ? "Producto encontrado"
                                                : "Nuevo producto"}
                                        </h3>

                                        <p className="text-sm text-gray-500">Código:</p>
                                        <p className="font-mono mb-2">
                                            {productoEscaneado.codigo}
                                        </p>

                                        <input
                                            type="text"
                                            placeholder="Nombre del producto"
                                            value={productoEscaneado.nombre}
                                            onChange={(e) =>
                                                setProductoEscaneado({
                                                    ...productoEscaneado,
                                                    nombre: e.target.value,
                                                })
                                            }
                                            className="w-full border p-2 rounded mb-3"
                                        />

                                        <input
                                            type="number"
                                            placeholder="Precio Venta"
                                            value={productoEscaneado.precio}
                                            onChange={(e) => {
                                                const value = e.target.value.replace(',', '.');
                                                setProductoEscaneado({
                                                    ...productoEscaneado,
                                                    precio: value,
                                                });
                                            }}
                                            className="w-full border p-2 rounded mb-3"
                                            step="any"
                                        />
                                        
                                        <select
                                            value={productoEscaneado.idproveedor || ""}
                                            onChange={(e) =>
                                                setProductoEscaneado({
                                                    ...productoEscaneado,
                                                    idproveedor: e.target.value,
                                                })
                                            }
                                            className="w-full border p-2 rounded mb-3"
                                        >
                                            <option value="">Seleccione proveedor</option>
                                            {Array.isArray(proveedores) &&
                                                proveedores.map((prov) => (
                                                    <option key={prov.id} value={prov.id}>
                                                        {prov.nombre}
                                                    </option>
                                                ))}
                                        </select>
                                        
                                        {productoEscaneado.existe && (
                                            <p className="text-sm mb-2">
                                                Stock actual:{" "}
                                                <strong>{typeof productoEscaneado.stock === 'number' ? productoEscaneado.stock.toString() : productoEscaneado.stock}</strong>
                                            </p>
                                        )}

                                        <input
                                            type="number"
                                            placeholder="Cantidad"
                                            value={stockEscaneo}
                                            onChange={(e) => {
                                                const value = e.target.value.replace(',', '.');
                                                setStockEscaneo(value);
                                            }}
                                            className="w-full border p-2 rounded mb-3"
                                            step="any"
                                            min="0"
                                        />

                                        <button
                                            onClick={async () => {
                                                try {
                                                    const response = productoEscaneado.existe
                                                        ? await fetch(`${API_BASE_URL}/productos/incrementStock/${productoEscaneado.id}`, {
                                                            method: "PUT",
                                                            headers: { "Content-Type": "application/json" },
                                                            credentials: "include",
                                                            body: JSON.stringify({ cantidad: parseFloat(stockEscaneo) }),
                                                        })
                                                        : await fetch(`${API_BASE_URL}/productos/addPro`, {
                                                            method: "POST",
                                                            headers: { "Content-Type": "application/json" },
                                                            credentials: "include",
                                                            body: JSON.stringify({
                                                                nombre: productoEscaneado.nombre,
                                                                codigo: productoEscaneado.codigo,
                                                                codigo_barras: productoEscaneado.codigo,
                                                                precio: parseFloat(productoEscaneado.precio),
                                                                precio_costo: 0,
                                                                stock: parseFloat(stockEscaneo),
                                                                unidad: "59",
                                                                es_servicio: false,
                                                                idproveedor: productoEscaneado.idproveedor || null,
                                                            }),
                                                        });

                                                    if (!response.ok) {
                                                        const errorData = await response.json().catch(() => ({}));
                                                        const message = errorData.detalle
                                                            ? `${errorData.message || errorData.error || "Error al guardar"}: ${errorData.detalle}`
                                                            : errorData.message || errorData.error || "No se pudo guardar el producto.";
                                                        throw new Error(message);
                                                    }

                                                    addToast("Guardado ✅");
                                                    setProductoEscaneado(null);
                                                    setStockEscaneo("");
                                                    fetchProductos();
                                                } catch (error) {
                                                    setErrorMessage(error.message || "No se pudo guardar el producto.");
                                                    setShowErrorModal(true);
                                                }
                                            }}
                                            className="w-full bg-blue-900 text-white py-2 rounded-lg"
                                        >
                                            {productoEscaneado.existe
                                                ? "Agregar Stock"
                                                : "Crear Producto"}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        <button
                            onClick={() => setOpenScanner(false)}
                            className="mt-4 bg-red-500 text-white px-4 py-2 rounded-lg"
                        >
                            Cerrar
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
