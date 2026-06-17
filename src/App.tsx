import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Wrench, 
  Database, 
  Copy, 
  Check, 
  FileText, 
  Plus, 
  RefreshCw, 
  Search, 
  Send, 
  CheckCircle2, 
  AlertTriangle, 
  ChevronRight, 
  Info, 
  ExternalLink, 
  FileSpreadsheet, 
  Download, 
  Undo,
  Sliders,
  Sparkles,
  User,
  Hash,
  Layers,
  HelpCircle,
  Trash2
} from "lucide-react";

import { InventarioItem, SolicitudItem, HistorialItem, EntradaItem } from "./types";
import { 
  INVENTARIO_INICIAL, 
  SOLICITUDES_INICIALES, 
  HISTORIAL_INICIAL, 
  ENTRADAS_INICIALES,
  CODIGO_GS_CONTENT, 
  INDEX_HTML_CONTENT 
} from "./data";
import { jsPDF } from "jspdf";
import "jspdf-autotable";
import TableroControl from "./components/TableroControl";

const normalizeUnidad = (val: string): string => {
  if (!val) return "";
  let clean = val.trim().toLowerCase();
  clean = clean.replace(/^(unidad|unid|und|u|vehículo|vehiculo|equipo|no|num|n°|nro|n)[. - _]*/g, "");
  clean = clean.replace(/[^a-z0-9]/g, "");
  return clean.trim();
};

export default function App() {
  // State for mock database simulating Google Sheets
  const [inventario, setInventario] = useState<InventarioItem[]>(() => {
    const saved = localStorage.getItem("taller_inventario");
    return saved ? JSON.parse(saved) : INVENTARIO_INICIAL;
  });

  const [panelAlmacen, setPanelAlmacen] = useState<SolicitudItem[]>(() => {
    const saved = localStorage.getItem("taller_panel_almacen");
    return saved ? JSON.parse(saved) : SOLICITUDES_INICIALES;
  });

  const [historialSalidas, setHistorialSalidas] = useState<HistorialItem[]>(() => {
    const saved = localStorage.getItem("taller_historial");
    return saved ? JSON.parse(saved) : HISTORIAL_INICIAL;
  });

  const [entradasAlmacen, setEntradasAlmacen] = useState<EntradaItem[]>(() => {
    const saved = localStorage.getItem("taller_entradas");
    return saved ? JSON.parse(saved) : ENTRADAS_INICIALES;
  });

  // Active top-level mode: 'simulador' vs 'codigo'
  const [activeModule, setActiveModule] = useState<"simulador" | "codigo">("simulador");

  // Client Web App inside simulator: Active subtab / view ('solicitar' | 'entradas' | 'almacen' | 'historial')
  const [activeClientTab, setActiveClientTab] = useState<"solicitar" | "entradas" | "almacen" | "historial">("solicitar");

  // Backend simulated Google Sheet selected view ('inventario' | 'entradas' | 'almacen' | 'historial' | 'unidades')
  const [activeSheetTab, setActiveSheetTab] = useState<"inventario" | "entradas" | "almacen" | "historial" | "unidades">("inventario");

  // Code Viewer selected file ('gs' | 'html')
  const [activeCodeFile, setActiveCodeFile] = useState<"gs" | "html">("gs");

  // Client App Form Inputs
  const [formProducto, setFormProducto] = useState("");
  const [formCantidad, setFormCantidad] = useState("");
  const [formUnidad, setFormUnidad] = useState("");
  const [formAutorizado, setFormAutorizado] = useState("");
  const [itemsSolicitados, setItemsSolicitados] = useState<{ producto: string; cantidad: number }[]>([]);

  // Client App Entrada Form Inputs
  const [formEntradaProducto, setFormEntradaProducto] = useState("");
  const [formEntradaCantidad, setFormEntradaCantidad] = useState("");
  const [formEntradaPrecio, setFormEntradaPrecio] = useState("");
  const [formEntradaProveedor, setFormEntradaProveedor] = useState("");
  const [formEntradaRecibido, setFormEntradaRecibido] = useState("");

  // Fleet Search input & result
  const [searchUnidad, setSearchUnidad] = useState("");
  const [searchedHistorial, setSearchedHistorial] = useState<HistorialItem[] | null>(null);
  const [searchedQuery, setSearchedQuery] = useState("");
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");

  // Notification overlays
  const [notification, setNotification] = useState<{
    show: boolean;
    type: "success" | "error" | "warning" | "info";
    title: string;
    text: string;
  } | null>(null);

  // Copy status
  const [copiedGs, setCopiedGs] = useState(false);
  const [copiedHtml, setCopiedHtml] = useState(false);

  // New item creators for Simulated Google Sheet directly
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [newProdCode, setNewProdCode] = useState("");
  const [newProdName, setNewProdName] = useState("");
  const [newProdStock, setNewProdStock] = useState("");
  const [newProdPrecio, setNewProdPrecio] = useState("");

  // Custom Fleet Units state for dropdown lists
  const [unidadesFlota, setUnidadesFlota] = useState<string[]>(() => {
    const saved = localStorage.getItem("taller_unidades_flota");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return ["FORD-350", "CHEVY-12", "TRACTO-08"];
  });
  const [showAddUnitModal, setShowAddUnitModal] = useState(false);
  const [newUnitCode, setNewUnitCode] = useState("");

  // Persist State to localstorage immediately when changes happen
  useEffect(() => {
    localStorage.setItem("taller_inventario", JSON.stringify(inventario));
  }, [inventario]);

  useEffect(() => {
    localStorage.setItem("taller_panel_almacen", JSON.stringify(panelAlmacen));
  }, [panelAlmacen]);

  useEffect(() => {
    localStorage.setItem("taller_historial", JSON.stringify(historialSalidas));
  }, [historialSalidas]);

  useEffect(() => {
    localStorage.setItem("taller_entradas", JSON.stringify(entradasAlmacen));
  }, [entradasAlmacen]);

  useEffect(() => {
    localStorage.setItem("taller_unidades_flota", JSON.stringify(unidadesFlota));
  }, [unidadesFlota]);

  // Handle client-side search query when DB modifies to keep reports fresh
  useEffect(() => {
    if (searchedQuery) {
      const queryNorm = normalizeUnidad(searchedQuery);
      const queryLower = searchedQuery.toLowerCase();
      const results = historialSalidas.filter(item => {
        const dbLower = item.unidadFlota.toLowerCase();
        const dbNorm = normalizeUnidad(item.unidadFlota);
        
        const matchesExact = dbLower === queryLower;
        const matchesNorm = queryNorm !== "" && dbNorm === queryNorm;
        const matchesPart = queryLower.length >= 2 && dbLower.includes(queryLower);
        const matchesNormPart = queryNorm.length >= 2 && dbNorm.includes(queryNorm);
        
        return matchesExact || matchesNorm || matchesPart || matchesNormPart;
      });
      setSearchedHistorial(results);
    }
  }, [historialSalidas, searchedQuery]);

  // Computed filtered history based on date range inputs
  const filteredHistorial = React.useMemo(() => {
    if (!searchedHistorial) return null;
    return searchedHistorial.filter(item => {
      // item.fecha is "YYYY-MM-DD HH:MM:SS"
      const itemDateOnly = item.fecha ? item.fecha.substring(0, 10) : "";
      if (filterStartDate && itemDateOnly < filterStartDate) return false;
      if (filterEndDate && itemDateOnly > filterEndDate) return false;
      return true;
    });
  }, [searchedHistorial, filterStartDate, filterEndDate]);

  // Dynamic products dropdown loader helpers
  const availableProductNames = inventario.map(item => item.producto).sort();

  // Custom sweetalert triggers
  const triggerNotification = (type: "success" | "error" | "warning" | "info", title: string, text: string) => {
    setNotification({ show: true, type, title, text });
    setTimeout(() => {
      setNotification(prev => prev ? { ...prev, show: false } : null);
    }, 4500);
  };

  // Helpers for multi-item sub-form
  const handleAddSolicitadoItem = () => {
    if (!formProducto) {
      triggerNotification("warning", "Falta Repuesto", "Por favor selecciona un repuesto en la lista.");
      return;
    }
    const cant = parseInt(formCantidad, 10);
    if (isNaN(cant) || cant <= 0) {
      triggerNotification("warning", "Cantidad Inválida", "La cantidad debe ser mayor a 0.");
      return;
    }

    // Check if duplicate
    const index = itemsSolicitados.findIndex(i => i.producto === formProducto);
    if (index !== -1) {
      setItemsSolicitados(prev => {
        const copy = [...prev];
        copy[index].cantidad += cant;
        return copy;
      });
    } else {
      setItemsSolicitados(prev => [...prev, { producto: formProducto, cantidad: cant }]);
    }

    setFormProducto("");
    setFormCantidad("");
    triggerNotification("success", "Agregado", `Se añadió ${cant} unidad(es) de "${formProducto}" a la lista de esta solicitud.`);
  };

  const handleRemoveSolicitadoItem = (indexToRemove: number) => {
    setItemsSolicitados(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // 1. Submit Request function (simulates google.script.run.registrarSolicitud)
  const handleClientSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formUnidad || !formAutorizado) {
      triggerNotification("warning", "Campos Incompletos", "Por favor completa la Unidad de Flota y quién Autoriza.");
      return;
    }

    // Process leftover fields: if they filled in product and qty but did not click "+ Add"
    let itemsToSubmit = [...itemsSolicitados];
    if (formProducto && formCantidad) {
      const q = parseInt(formCantidad, 10);
      if (!isNaN(q) && q > 0) {
        const existingIdx = itemsToSubmit.findIndex(it => it.producto === formProducto);
        if (existingIdx !== -1) {
          itemsToSubmit[existingIdx].cantidad += q;
        } else {
          itemsToSubmit.push({ producto: formProducto, cantidad: q });
        }
      }
    }

    if (itemsToSubmit.length === 0) {
      triggerNotification("warning", "Lista Vacía", "Por favor selecciona un repuesto e ingresa su cantidad para agregarlo a la solicitud.");
      return;
    }

    const now = new Date();
    const fechaStr = now.toISOString().slice(0, 10) + " " + now.toTimeString().slice(0, 8);

    const nuevasSolicitudes: SolicitudItem[] = itemsToSubmit.map((item, idx) => {
      const nextId = (panelAlmacen.length + 2 + idx).toString();
      return {
        id: nextId,
        fecha: fechaStr,
        producto: item.producto,
        cantidad: item.cantidad,
        unidadFlota: formUnidad.trim().toUpperCase(),
        autorizadoPor: formAutorizado.trim(),
        estatus: "PENDIENTE" as const
      };
    });

    setPanelAlmacen(prev => [...prev, ...nuevasSolicitudes]);
    
    // Clear Form fields
    setFormProducto("");
    setFormCantidad("");
    setFormUnidad("");
    setFormAutorizado("");
    setItemsSolicitados([]);

    triggerNotification(
      "success",
      "¡Solicitudes Enviadas!",
      `Se registraron con éxito ${itemsToSubmit.length} repuestos para el vehículo ${formUnidad.trim().toUpperCase()}.`
    );
  };

  // 2. Dispatch Request function (simulates google.script.run.entregarPedido)
  const handleClientDispatch = (id: string) => {
    const solicitud = panelAlmacen.find(item => item.id === id);
    if (!solicitud) return;

    // A. Check inventory
    const productInInv = inventario.find(p => p.producto === solicitud.producto);
    if (!productInInv) {
      triggerNotification(
        "error",
        "Error de Inventario",
        `El repuesto "${solicitud.producto}" no existe registrado en la pestaña Inventario.`
      );
      return;
    }

    if (productInInv.stock < solicitud.cantidad) {
      triggerNotification(
        "error",
        "Stock Insuficiente",
        `No se puede despachar esta orden. Stock disponible de "${solicitud.producto}": ${productInInv.stock} unidades. Requerido: ${solicitud.cantidad}.`
      );
      return;
    }

    // B. Perform Transaction (simulate Google script server block lock)
    // 1 - Subtract from inventory
    setInventario(prev =>
      prev.map(p => {
        if (p.producto === solicitud.producto) {
          return { ...p, stock: p.stock - solicitud.cantidad };
        }
        return p;
      })
    );

    // 2 - Change status to ENTREGADO in Panel Almacen
    setPanelAlmacen(prev =>
      prev.map(item => {
        if (item.id === id) {
          return { ...item, estatus: "ENTREGADO" };
        }
        return item;
      })
    );

    // 3 - Add to Historial de Salidas
    const now = new Date();
    const fechaSalidaStr = now.toISOString().slice(0, 10) + " " + now.toTimeString().slice(0, 8);
    const mes = String(now.getMonth() + 1).padStart(2, "0");
    const anio = now.getFullYear();
    const mesAnioStr = `${mes}/${anio}`;

    const precioUnit = productInInv.precio || 0;
    const precioTot = solicitud.cantidad * precioUnit;

    const nuevaSalida: HistorialItem = {
      fecha: fechaSalidaStr,
      codigo: productInInv.codigo,
      producto: solicitud.producto,
      cantidad: solicitud.cantidad,
      unidadFlota: solicitud.unidadFlota,
      autorizadoPor: solicitud.autorizadoPor,
      mesAnio: mesAnioStr,
      precioUnitario: precioUnit,
      precioTotal: precioTot
    };

    setHistorialSalidas(prev => [nuevaSalida, ...prev]);

    triggerNotification(
      "success",
      "¡Pedido Entregado!",
      `Se despacharon con éxito ${solicitud.cantidad} unidades de "${solicitud.producto}" al vehículo ${solicitud.unidadFlota}.`
    );
  };

  // 3. Search history function (simulates google.script.run.consultarHistorialUnidad)
  const handleClientSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchUnidad.trim()) {
      triggerNotification("warning", "Búsqueda Vacía", "Por favor ingresa un identificador de unidad.");
      return;
    }

    const query = searchUnidad.trim().toLowerCase();
    const queryNorm = normalizeUnidad(searchUnidad);
    setSearchedQuery(query);

    // Generar variaciones de búsqueda para admitir números de un dígito completados con "0" (ej: "1" busca "1" y "01")
    const queryVariations = [query];
    if (/^\d$/.test(query)) {
      queryVariations.push("0" + query);
    }
    if (/^0\d$/.test(query)) {
      queryVariations.push(query.substring(1));
    }

    const matches = historialSalidas.filter(item => {
      const dbLower = item.unidadFlota.toLowerCase();
      const dbNorm = normalizeUnidad(item.unidadFlota);
      
      // Comprobar coincidencia parcial con cualquiera de las variaciones
      let matched = false;
      for (let v = 0; v < queryVariations.length; v++) {
        const term = queryVariations[v];
        if (term !== "" && (dbLower.includes(term) || dbNorm.includes(term))) {
          matched = true;
          break;
        }
      }
      return matched;
    });

    setSearchedHistorial(matches);

    if (matches.length === 0) {
      triggerNotification("info", "Sin Asignaciones", `No se encontraron salidas para la unidad "${searchUnidad.toUpperCase()}".`);
    } else {
      triggerNotification("success", "Historial Encontrado", `Trajimos ${matches.length} entregas de material para esta unidad.`);
    }
  };

  const handleDownloadPDF = () => {
    const dataToExport = filteredHistorial || [];
    if (dataToExport.length === 0) {
      triggerNotification("warning", "Sin Datos", "No hay datos en el rango de fechas seleccionado para exportar.");
      return;
    }
    
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });
      
      const queryUpper = searchedQuery.toUpperCase();
      
      // Header background
      doc.setFillColor(30, 64, 175); // #1E40AF (Performance Blue)
      doc.rect(0, 0, 210, 38, "F");
      
      // Title text inside colored header
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text("REPORTE DE AUDITORÍA DE FLOTA", 14, 16);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(249, 194, 26); // #F9C21A (Accent color)
      
      let subtitle = `HISTORIAL DE ASIGNACIONES - VEHÍCULO: ${queryUpper}`;
      if (filterStartDate || filterEndDate) {
        subtitle += ` [Filtro: ${filterStartDate || "Inicios"} a ${filterEndDate || "Hoy"}]`;
      }
      doc.text(subtitle, 14, 23);
      
      doc.setTextColor(255, 255, 255);
      doc.text(`Generado el: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 14, 30);
      
      // Table data
      const headers = [["Fecha", "Código", "Producto", "Cant", "P. Unitario", "P. Total", "Autorizado Por"]];
      const rows = dataToExport.map(item => [
        item.fecha ? item.fecha.split(" ")[0] : "",
        item.codigo || "",
        item.producto || "",
        item.cantidad || 0,
        `$${(item.precioUnitario ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        `$${(item.precioTotal ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        item.autorizadoPor || ""
      ]);
      
      // Add autoTable
      (doc as any).autoTable({
        startY: 45,
        head: headers,
        body: rows,
        theme: "striped",
        headStyles: {
          fillColor: [30, 64, 175],
          textColor: [255, 255, 255],
          fontStyle: "bold"
        },
        alternateRowStyles: {
          fillColor: [243, 244, 246]
        },
        styles: {
          fontSize: 9,
          cellPadding: 3
        },
        columnStyles: {
          0: { cellWidth: 24 }, // Fecha
          1: { cellWidth: 20 }, // Código
          2: { cellWidth: 55 }, // Producto
          3: { cellWidth: 12, halign: "center" }, // Cantidad
          4: { cellWidth: 22, halign: "right" }, // P. Unitario
          5: { cellWidth: 22, halign: "right" }, // P. Total
          6: { cellWidth: 25 }  // Autorizado Por
        },
        didDrawPage: (data: any) => {
          // Footer
          doc.setFontSize(8);
          doc.setTextColor(156, 163, 175);
          doc.text(
            `Página ${data.pageNumber}`,
            14,
            doc.internal.pageSize.height - 10
          );
          doc.text(
            "Sistema Avanzado de Gestión de Almacén e Inventario de Flota",
            doc.internal.pageSize.width - 105,
            doc.internal.pageSize.height - 10
          );
        }
      });
      
      // Calculate totals
      const totalPiezas = dataToExport.reduce((sum, item) => sum + item.cantidad, 0);
      const totalPrecio = dataToExport.reduce((sum, item) => sum + (item.precioTotal ?? 0), 0);
      
      let finalY = (doc as any).lastAutoTable.finalY + 10;
      
      // Prevent page overflow for summary card
      if (finalY > doc.internal.pageSize.height - 40) {
        doc.addPage();
        finalY = 20;
      }
      
      // Draw totals card
      doc.setFillColor(243, 244, 246);
      doc.rect(14, finalY, 182, 22, "F");
      doc.setDrawColor(30, 64, 175);
      doc.setLineWidth(0.5);
      doc.line(14, finalY, 14, finalY + 22);
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(31, 41, 55);
      doc.text("RESUMEN DE AUDITORÍA", 20, finalY + 7);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(75, 85, 99);
      doc.text(`Total Piezas Entregadas: ${totalPiezas} piezas`, 20, finalY + 14);
      
      doc.setFont("helvetica", "bold");
      doc.setTextColor(22, 101, 52); // Dark Green
      doc.text(`Inversión Total Acumulada: $${totalPrecio.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 100, finalY + 14);
      
      doc.save(`Reporte_Auditoria_${queryUpper}_${new Date().toISOString().substring(0, 10)}.pdf`);
      triggerNotification("success", "PDF Generado", `Se descargó el reporte de auditoría en formato PDF.`);
    } catch (error) {
      console.error(error);
      triggerNotification("error", "Error PDF", "Hubo un problema al crear el reporte de auditoría en PDF.");
    }
  };

  // Functions to edit/reset Simulated Google Sheets directly
  const handleResetSimulatorData = () => {
    if (confirm("¿Estás seguro de restablecer los datos de simulación? Esto limpiará cualquier cambio de stock u órdenes nuevas que hayas ingresado en el juego de datos.")) {
      setInventario(INVENTARIO_INICIAL);
      setPanelAlmacen(SOLICITUDES_INICIALES);
      setHistorialSalidas(HISTORIAL_INICIAL);
      setEntradasAlmacen(ENTRADAS_INICIALES);
      setSearchedHistorial(null);
      setSearchedQuery("");
      setSearchUnidad("");
      triggerNotification("success", "Datos Restablecidos", "El simulador de Google Sheets ha vuelto a su estado de fábrica.");
    }
  };

  const handleAddNewUnitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUnit = newUnitCode.trim().toUpperCase();
    if (!cleanUnit) {
      triggerNotification("warning", "Campo Vacío", "Por favor ingresa un código de unidad.");
      return;
    }
    if (unidadesFlota.some(u => u.toUpperCase() === cleanUnit)) {
      triggerNotification("warning", "Unidad Duplicada", `La unidad "${cleanUnit}" ya existe en el listado.`);
      return;
    }
    
    // Add to list e.g. state
    setUnidadesFlota(prev => [...prev, cleanUnit]);
    
    // Set form text so it defaults to this new unit
    setFormUnidad(cleanUnit);
    
    setShowAddUnitModal(false);
    setNewUnitCode("");
    triggerNotification("success", "Unidad Agregada", `Se añadió "${cleanUnit}" a la lista de unidades de la flota.`);
  };

  const handleAddNewProductDB = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdCode || !newProdName || !newProdStock || !newProdPrecio) {
      alert("Introduce todos los campos del nuevo repuesto.");
      return;
    }

    const stockNum = parseInt(newProdStock, 10);
    if (isNaN(stockNum) || stockNum < 0) {
      alert("El stock inicial debe ser de 0 o superior.");
      return;
    }

    const precioNum = parseFloat(newProdPrecio);
    if (isNaN(precioNum) || precioNum < 0) {
      alert("El precio del repuesto debe ser de 0 o superior.");
      return;
    }

    // Verify duplication
    if (inventario.some(p => p.codigo.trim().toLowerCase() === newProdCode.trim().toLowerCase())) {
      alert("Ya existe un producto registrado con ese mismo Código en la base.");
      return;
    }

    if (inventario.some(p => p.producto.trim().toLowerCase() === newProdName.trim().toLowerCase())) {
      alert("Ya existe un producto con esa descripción exacta en el Inventario.");
      return;
    }

    const nuevoItem: InventarioItem = {
      codigo: newProdCode.toUpperCase().trim(),
      producto: newProdName.trim(),
      stock: stockNum,
      precio: precioNum
    };

    setInventario(prev => [...prev, nuevoItem]);
    setNewProdCode("");
    setNewProdName("");
    setNewProdStock("");
    setNewProdPrecio("");
    setShowAddProductModal(false);
    triggerNotification("success", "Material Guardado", `Agregaste "${nuevoItem.producto}" con ${stockNum} de stock al Inventario Simulado.`);
  };

  // Handler for Client Incoming Shipments (Entradas)
  const handleClientSubmitEntrada = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formEntradaProducto || !formEntradaCantidad || !formEntradaPrecio || !formEntradaRecibido) {
      triggerNotification("warning", "Campos Incompletos", "Por favor completa todos los campos requeridos del formulario de entrada.");
      return;
    }

    const cantidadNum = parseInt(formEntradaCantidad, 10);
    if (isNaN(cantidadNum) || cantidadNum <= 0) {
      triggerNotification("warning", "Cantidad Inválida", "La cantidad de entrada debe ser mayor a 0.");
      return;
    }

    const precioNum = parseFloat(formEntradaPrecio);
    if (isNaN(precioNum) || precioNum < 0) {
      triggerNotification("warning", "Precio Inválida", "El precio unitario debe ser de 0 o superior.");
      return;
    }

    const now = new Date();
    const fechaStr = now.toISOString().slice(0, 10) + " " + now.toTimeString().slice(0, 8);
    const nextId = (entradasAlmacen.length + 2).toString();

    const nuevaEntrada: EntradaItem = {
      id: nextId,
      fecha: fechaStr,
      producto: formEntradaProducto,
      cantidad: cantidadNum,
      precioUnitario: precioNum,
      proveedor: formEntradaProveedor.trim() || "Proveedor General",
      recibidoPor: formEntradaRecibido.trim()
    };

    // A. Register entry
    setEntradasAlmacen(prev => [...prev, nuevaEntrada]);

    // B. Automatically increase stock and update unit price in inventory!
    setInventario(prev =>
      prev.map(p => {
        if (p.producto === formEntradaProducto) {
          return { 
            ...p, 
            stock: p.stock + cantidadNum,
            precio: precioNum
          };
        }
        return p;
      })
    );

    // Clear form
    setFormEntradaProducto("");
    setFormEntradaCantidad("");
    setFormEntradaPrecio("");
    setFormEntradaProveedor("");
    setFormEntradaRecibido("");

    triggerNotification(
      "success",
      "¡Entrada Registrada!",
      `Cargadas con éxito ${cantidadNum} unidades de "${formEntradaProducto}" al inventario.`
    );
  };

  // Copy helpers
  const handleCopyCode = (file: "gs" | "html") => {
    const content = file === "gs" ? CODIGO_GS_CONTENT : INDEX_HTML_CONTENT;
    navigator.clipboard.writeText(content).then(() => {
      if (file === "gs") {
        setCopiedGs(true);
        setTimeout(() => setCopiedGs(false), 2000);
      } else {
        setCopiedHtml(true);
        setTimeout(() => setCopiedHtml(false), 2000);
      }
    });
  };

  const pendingCount = panelAlmacen.filter(item => item.estatus === "PENDIENTE").length;

  return (
    <div id="main-frame" className="min-h-screen bg-[#E4E3E0] text-[#1E40AF] font-sans antialiased flex flex-col selection:bg-[#F9C21A] selection:text-[#1E40AF]">
      
      {/* Top Header Panel (App Branding & Tabs) */}
      <header className="border-b-4 border-[#1E40AF] bg-[#1E40AF] text-[#E4E3E0] sticky top-0 z-40 px-4 sm:px-6 py-4 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          {/* Logo Brand */}
          <div className="flex items-center space-x-3.5" id="brand-header">
            <div className="bg-[#F9C21A] text-[#1E40AF] p-2.5 border-2 border-[#1E40AF] flex items-center justify-center">
              <Wrench className="w-5 h-5 text-[#1E40AF]" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 text-[8px] font-black bg-[#F9C21A] text-[#1E40AF] uppercase tracking-widest">
                  Google Apps Script
                </span>
                <span className="text-[10px] text-[#F9C21A] font-mono font-bold flex items-center gap-1 uppercase tracking-tight">
                  <Sparkles className="w-3 h-3" /> Sheets Connected
                </span>
              </div>
              <h1 className="text-2xl font-black-italic text-white">Performance <span className="text-[#F9C21A]">Industrias</span></h1>
            </div>
          </div>

          {/* Module Selector tabs */}
          <div className="flex border-2 border-[#E4E3E0] p-0.5 bg-[#1E40AF] self-start md:self-auto rounded-none">
            <button
              onClick={() => setActiveModule("simulador")}
              className={`flex items-center space-x-2 px-4 py-2.5 rounded-none text-xs font-black uppercase tracking-widest transition-all cursor-pointer ${
                activeModule === "simulador"
                  ? "bg-[#F9C21A] text-[#1E40AF]"
                  : "text-[#E4E3E0] hover:text-[#F9C21A]"
              }`}
              id="btn-module-sim"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>1. Simulador</span>
            </button>
            <button
              onClick={() => setActiveModule("codigo")}
              className={`flex items-center space-x-2 px-4 py-2.5 rounded-none text-xs font-black uppercase tracking-widest transition-all cursor-pointer ${
                activeModule === "codigo"
                  ? "bg-[#F9C21A] text-[#1E40AF]"
                  : "text-[#E4E3E0] hover:text-[#F9C21A]"
              }`}
              id="btn-module-code"
            >
              <FileText className="w-4 h-4" />
              <span>2. Código & Guía</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Core Space of Dashboard */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8" id="main-content-dashboard">
        {/* Animated Main switcher */}
        <AnimatePresence mode="wait">
          {activeModule === "simulador" ? (
            <motion.div
              key="simulador"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-8"
            >
              
              {/* Simulator Dashboard Banner */}
              <div className="bg-white border-4 border-[#1E40AF] p-6 relative overflow-hidden shadow-[4px_4px_0_0_#1E40AF]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                  <div className="space-y-2 text-[#1E40AF]">
                    <span className="font-mono text-xs opacity-60">00. CONTEXTO DE DESARROLLO</span>
                    <h2 className="text-2xl font-black-italic text-[#1E40AF] flex items-center gap-2">
                      <Sparkles className="text-[#F9C21A] w-5 h-5" /> Entorno de Pruebas Autónomo
                    </h2>
                    <p className="text-[#1E40AF] text-xs max-w-3xl leading-relaxed font-semibold">
                      Este simulador recrea el comportamiento exacto de <strong className="text-[#F9C21A]">Google Sheets como base de datos</strong> y el <strong className="text-[#F9C21A]">Web App cliente</strong>. Pruébalo agregando repuestos en las tablas, realizando solicitudes abajo e interactuando como almacenista para ver el stock actualizarse en tiempo real de forma reactiva.
                    </p>
                  </div>
                  <button
                    onClick={handleResetSimulatorData}
                    className="self-start md:self-center px-4 py-2.5 bg-[#1E40AF] hover:bg-[#F9C21A] text-[#E4E3E0] hover:text-[#1E40AF] rounded-none font-black text-xs uppercase tracking-widest border-2 border-[#1E40AF] transition-colors cursor-pointer"
                    id="btn-reset-simulator"
                  >
                    <span>Restaurar Base de Datos</span>
                  </button>
                </div>
              </div>

              {/* Two-Side Split Workbench */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* COLUMN LEFT: CLIENT SIDE WEB APP PREVIEW (MOCKS INDEX.HTML) */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-2 text-xs font-mono font-bold text-[#1E40AF]">
                      <span className="h-3 w-3 bg-[#F9C21A] animate-pulse"></span>
                      <span>PREVISTA ACTIVA: INTERFAZ CLIENTE (Index.html)</span>
                    </span>
                    <span className="text-[10px] bg-[#1E40AF] px-2.5 py-1 text-[#E4E3E0] font-mono font-bold border border-[#1E40AF]">
                      VISTA DE CONTROL
                    </span>
                  </div>

                  {/* Simulated Mobile/Desktop Window of the Web App */}
                  <div className="bg-white rounded-none border-4 border-[#1E40AF] shadow-[8px_8px_0px_0px_#1E40AF] overflow-hidden flex flex-col min-h-[580px] text-[#1E40AF]">
                    
                    {/* Simulated App Header */}
                    <div className="bg-[#E4E3E0] border-b-2 border-[#1E40AF] px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        {/* Logo Area */}
                      <div className="flex items-center space-x-2.5">
                        <div className="bg-[#1E40AF] text-[#E4E3E0] p-2 rounded-none border border-[#1E40AF] flex items-center justify-center">
                          <Wrench className="w-4 h-4 text-[#F9C21A]" />
                        </div>
                        <div>
                          <h3 className="text-sm font-black uppercase italic tracking-tighter text-[#1E40AF]">Performance Industrias</h3>
                          <span className="text-[10px] text-[#F9C21A] font-black uppercase tracking-wider block">Portal de Almacén</span>
                        </div>
                      </div>

                      {/* Tab Buttons (Dynamic matching requested views) */}
                      <div className="flex flex-wrap gap-1 bg-white border-2 border-[#1E40AF] p-1 rounded-none">
                        <button
                          onClick={() => setActiveClientTab("solicitar")}
                          className={`px-3 py-1.5 text-xs font-black uppercase rounded-none transition-all cursor-pointer ${
                            activeClientTab === "solicitar"
                              ? "bg-[#1E40AF] text-[#E4E3E0]"
                              : "text-[#1E40AF]/60 hover:text-[#1E40AF] hover:bg-[#F9C21A]/10"
                          }`}
                          id="client-tab-req"
                        >
                          1. Pedido
                        </button>
                        <button
                          onClick={() => setActiveClientTab("entradas")}
                          className={`px-3 py-1.5 text-xs font-black uppercase rounded-none transition-all cursor-pointer ${
                            activeClientTab === "entradas"
                              ? "bg-[#1E40AF] text-[#E4E3E0]"
                              : "text-[#1E40AF]/60 hover:text-[#1E40AF] hover:bg-[#F9C21A]/10"
                          }`}
                          id="client-tab-entradas"
                        >
                          2. Entrada
                        </button>
                        <button
                          onClick={() => setActiveClientTab("almacen")}
                          className={`px-3 py-1.5 text-xs font-black uppercase rounded-none transition-all cursor-pointer flex items-center space-x-1.5 ${
                            activeClientTab === "almacen"
                              ? "bg-[#1E40AF] text-[#E4E3E0]"
                              : "text-[#1E40AF]/60 hover:text-[#1E40AF] hover:bg-[#F9C21A]/10"
                          }`}
                          id="client-tab-disp"
                        >
                          <span>3. Despacho</span>
                          {pendingCount > 0 && (
                            <span className="bg-[#F9C21A] text-[#1E40AF] text-[9px] font-black px-1.5 py-0.5 rounded-none select-none">
                              {pendingCount}
                            </span>
                          )}
                        </button>
                        <button
                          onClick={() => setActiveClientTab("historial")}
                          className={`px-3 py-1.5 text-xs font-black uppercase rounded-none transition-all cursor-pointer ${
                            activeClientTab === "historial"
                              ? "bg-[#1E40AF] text-[#E4E3E0]"
                              : "text-[#1E40AF]/60 hover:text-[#1E40AF] hover:bg-[#F9C21A]/10"
                          }`}
                          id="client-tab-hist"
                        >
                          4. Historial
                        </button>
                      </div>
                    </div>

                    {/* App Window Body Container */}
                    <div className="flex-1 p-5 sm:p-6 overflow-y-auto">
                      <AnimatePresence mode="wait">
                        
                        {/* VISTA 1: FORMULARIO DE SOLICITUD */}
                        {activeClientTab === "solicitar" && (
                          <motion.div
                            key="solicitar"
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            transition={{ duration: 0.15 }}
                            className="max-w-md mx-auto"
                          >
                            <div className="bg-white rounded-none border-2 border-[#1E40AF] overflow-hidden">
                              <div className="bg-[#1E40AF] p-5 text-[#E4E3E0] border-b border-[#1E40AF]">
                                <span className="font-mono text-xs text-[#F9C21A] block opacity-80 uppercase leading-none mb-1">01. REGISTRO</span>
                                <h4 className="text-xl font-black-italic text-white">Solicitud de Repuesto</h4>
                                <p className="text-[10px] text-[#E4E3E0]/70 uppercase tracking-wider mt-1 font-mono">
                                  REGISTRA NUEVOS REQUERIMIENTOS DE REFACCIONES
                                </p>
                              </div>

                              <form onSubmit={handleClientSubmit} className="p-5 space-y-4 text-left">
                                {/* Selección de repuesto individual */}
                                <div className="p-3 bg-[#1E40AF]/5 border border-[#1E40AF]/20 space-y-3">
                                  <div className="font-mono text-[9px] text-[#1E40AF] font-bold uppercase tracking-wide">
                                    Añadir repuesto a la solicitud:
                                  </div>
                                  <div>
                                    <label className="block text-[9px] font-bold uppercase text-[#1E40AF] mb-1 opacity-70">
                                      Producto / Refacción
                                    </label>
                                    <select
                                      value={formProducto}
                                      onChange={e => setFormProducto(e.target.value)}
                                      className="w-full text-xs h-9 px-2 border border-[#1E40AF] rounded-none text-[#1E40AF] bg-white font-mono font-bold focus:ring-2 focus:ring-[#F9C21A] focus:outline-hidden"
                                      id="form-select-producto"
                                    >
                                      <option value="">-- Selecciona repuesto --</option>
                                      {availableProductNames.map(name => (
                                        <option key={name} value={name}>{name}</option>
                                      ))}
                                    </select>
                                  </div>
                                  <div className="flex gap-2 items-end">
                                    <div className="flex-1">
                                      <label className="block text-[9px] font-bold uppercase text-[#1E40AF] mb-1 opacity-70">
                                        Cantidad
                                      </label>
                                      <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={formCantidad}
                                        onChange={e => setFormCantidad(e.target.value)}
                                        placeholder="Cant"
                                        className="w-full text-xs h-9 px-2 border border-[#1E40AF] rounded-none text-[#1E40AF] bg-white font-mono font-bold focus:ring-2 focus:ring-[#F9C21A] focus:outline-hidden"
                                        id="form-input-cantidad"
                                      />
                                    </div>
                                    <button
                                      type="button"
                                      onClick={handleAddSolicitadoItem}
                                      className="h-9 px-3 bg-[#F9C21A] hover:bg-[#1E40AF] text-[#1E40AF] hover:text-white border border-[#1E40AF] rounded-none font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center space-x-1 cursor-pointer"
                                      id="btn-add-item-list"
                                    >
                                      <Plus className="w-3.5 h-3.5" />
                                      <span>Añadir</span>
                                    </button>
                                  </div>
                                </div>

                                {/* Lista de repuestos cargados */}
                                {itemsSolicitados.length > 0 && (
                                  <div className="border border-[#1E40AF] p-3 bg-white space-y-1.5">
                                    <div className="flex justify-between items-center pb-1 border-b border-[#1E40AF]/20">
                                      <span className="font-mono text-[9px] font-bold uppercase text-[#1E40AF]">
                                        Repuestos en esta solicitud ({itemsSolicitados.length})
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setItemsSolicitados([])}
                                        className="text-[9px] text-red-600 hover:underline font-bold uppercase"
                                      >
                                        Limpiar
                                      </button>
                                    </div>
                                    <div className="max-h-[140px] overflow-y-auto divide-y divide-[#1E40AF]/10">
                                      {itemsSolicitados.map((item, idx) => (
                                        <div key={idx} className="flex justify-between items-center py-1.5 text-xs">
                                          <div className="font-semibold text-slate-800 flex-1 truncate">
                                            {item.producto}
                                          </div>
                                          <div className="flex items-center space-x-3">
                                            <span className="font-mono font-bold text-[#1E40AF] bg-[#1E40AF]/10 px-2 py-0.5">
                                              {item.cantidad} pzs
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveSolicitadoItem(idx)}
                                              className="text-red-500 hover:text-red-700 transition cursor-pointer"
                                              title="Eliminar del despacho"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Datos de Identificación (Flota y Autorizante) */}
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#1E40AF] mb-1 opacity-70">
                                      Unidad de Flota *
                                    </label>
                                    <div className="flex gap-1">
                                      <select
                                        value={formUnidad}
                                        onChange={e => setFormUnidad(e.target.value)}
                                        required
                                        className="flex-1 text-xs h-11 px-2 border border-[#1E40AF] rounded-none text-[#1E40AF] bg-white font-mono font-bold uppercase focus:ring-2 focus:ring-[#F9C21A] focus:outline-hidden"
                                        id="form-input-flota"
                                      >
                                        <option value="" disabled>-- Selecciona --</option>
                                        {unidadesFlota.map(unit => (
                                          <option key={unit} value={unit}>{unit}</option>
                                        ))}
                                      </select>
                                      <button
                                        type="button"
                                        onClick={() => setShowAddUnitModal(true)}
                                        title="Agregar nueva unidad de flota"
                                        className="h-11 px-3.5 bg-[#1E40AF] text-[#E4E3E0] hover:bg-[#F9C21A] hover:text-[#1E40AF] transition-all flex items-center justify-center cursor-pointer border border-[#1E40AF]"
                                      >
                                        <Plus className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#1E40AF] mb-1 opacity-70">
                                      Autorizado Por *
                                    </label>
                                    <input
                                      type="text"
                                      value={formAutorizado}
                                      onChange={e => setFormAutorizado(e.target.value)}
                                      required
                                      placeholder="Supervisor"
                                      className="w-full text-xs h-11 px-3 border border-[#1E40AF] rounded-none text-[#1E40AF] bg-white font-mono font-bold focus:ring-2 focus:ring-[#F9C21A] focus:outline-hidden"
                                      id="form-input-autorizador"
                                    />
                                  </div>
                                </div>

                                {/* Enviar Solicitud button */}
                                <button
                                  type="submit"
                                  className="w-full h-12 mt-2 bg-[#1E40AF] hover:bg-[#F9C21A] text-[#E4E3E0] hover:text-[#1E40AF] font-black uppercase text-xs tracking-wider border-2 border-[#1E40AF] rounded-none transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
                                  id="btn-submit-solicitud"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>{itemsSolicitados.length > 0 ? `Enviar ${itemsSolicitados.length} solicitud(es)` : 'Enviar Solicitud'}</span>
                                </button>
                              </form>
                            </div>
                          </motion.div>
                        )}

                        {/* VISTA 1.5: FORMULARIO DE ENTRADA AL ALMACÉN */}
                        {activeClientTab === "entradas" && (
                          <motion.div
                            key="entradas"
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            transition={{ duration: 0.15 }}
                            className="max-w-md mx-auto"
                          >
                            <div className="bg-white rounded-none border-2 border-[#1E40AF] overflow-hidden">
                              <div className="bg-[#1E40AF] p-5 text-[#E4E3E0] border-b border-[#1E40AF]">
                                <span className="font-mono text-xs text-[#F9C21A] block opacity-80 uppercase leading-none mb-1">01.5 ENTRADAS</span>
                                <h4 className="text-xl font-black-italic text-white">Entrada de Almacén</h4>
                                <p className="text-[10px] text-[#E4E3E0]/70 uppercase tracking-wider mt-1 font-mono">
                                  REGISTRA CARGAS Y REABASTECIMIENTO DE REPUESTOS
                                </p>
                              </div>

                              <form onSubmit={handleClientSubmitEntrada} className="p-5 space-y-4 text-left">
                                {/* Dropdown Producto select */}
                                <div>
                                  <label className="block text-[10px] font-bold uppercase tracking-widest text-[#1E40AF] mb-1 opacity-70">
                                    Producto / Refacción a Ingresar *
                                  </label>
                                  <select
                                    value={formEntradaProducto}
                                    onChange={e => setFormEntradaProducto(e.target.value)}
                                    required
                                    className="w-full text-xs h-11 px-3 border border-[#1E40AF] rounded-none text-[#1E40AF] bg-white font-mono font-bold focus:ring-2 focus:ring-[#F9C21A] focus:outline-hidden"
                                    id="form-entrada-select-producto"
                                  >
                                    <option value="" disabled>-- Selecciona repuesto --</option>
                                    {availableProductNames.map(name => {
                                      const currentItem = inventario.find(p => p.producto === name);
                                      const currentStock = currentItem ? currentItem.stock : 0;
                                      return (
                                        <option key={name} value={name}>
                                          {name} (Stock act: {currentStock})
                                        </option>
                                      );
                                    })}
                                  </select>
                                </div>

                                {/* Cantidad and unit cost */}
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#1E40AF] mb-1 opacity-70">
                                      Cantidad *
                                    </label>
                                    <input
                                      type="number"
                                      min="1"
                                      step="1"
                                      value={formEntradaCantidad}
                                      onChange={e => setFormEntradaCantidad(e.target.value)}
                                      required
                                      placeholder="Pzs"
                                      className="w-full text-xs h-11 px-3 border border-[#1E40AF] rounded-none text-[#1E40AF] bg-white font-mono font-bold focus:ring-2 focus:ring-[#F9C21A] focus:outline-hidden"
                                      id="form-entrada-input-cantidad"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#1E40AF] mb-1 opacity-70">
                                      Precio Unitario ($) *
                                    </label>
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={formEntradaPrecio}
                                      onChange={e => setFormEntradaPrecio(e.target.value)}
                                      required
                                      placeholder="Precio"
                                      className="w-full text-xs h-11 px-3 border border-[#1E40AF] rounded-none text-[#1E40AF] bg-white font-mono font-bold focus:ring-2 focus:ring-[#F9C21A] focus:outline-hidden"
                                      id="form-entrada-input-precio"
                                    />
                                  </div>
                                </div>

                                {/* Proveedor */}
                                <div>
                                  <label className="block text-[10px] font-bold uppercase tracking-widest text-[#1E40AF] mb-1 opacity-70">
                                    Proveedor / Origen
                                  </label>
                                  <input
                                    type="text"
                                    value={formEntradaProveedor}
                                    onChange={e => setFormEntradaProveedor(e.target.value)}
                                    placeholder="Ej: Distribuidor Central S.A."
                                    className="w-full text-xs h-11 px-3 border border-[#1E40AF] rounded-none text-[#1E40AF] bg-white font-mono font-bold focus:ring-2 focus:ring-[#F9C21A] focus:outline-hidden"
                                    id="form-entrada-input-proveedor"
                                  />
                                </div>

                                {/* Recibido por */}
                                <div>
                                  <label className="block text-[10px] font-bold uppercase tracking-widest text-[#1E40AF] mb-1 opacity-70">
                                    Recibido y Cargado Por *
                                  </label>
                                  <input
                                    type="text"
                                    value={formEntradaRecibido}
                                    onChange={e => setFormEntradaRecibido(e.target.value)}
                                    required
                                    placeholder="Nombre del almacenista"
                                    className="w-full text-xs h-11 px-3 border border-[#1E40AF] rounded-none text-[#1E40AF] bg-white font-mono font-bold focus:ring-2 focus:ring-[#F9C21A] focus:outline-hidden"
                                    id="form-entrada-input-recibido"
                                  />
                                </div>

                                {/* Registrar Entrada Button */}
                                <button
                                  type="submit"
                                  className="w-full h-12 mt-2 bg-[#1E40AF] hover:bg-[#F9C21A] text-[#E4E3E0] hover:text-[#1E40AF] font-black uppercase text-xs tracking-wider border-2 border-[#1E40AF] rounded-none transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
                                  id="btn-submit-entrada"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Cargar a Inventario</span>
                                </button>
                              </form>
                            </div>
                          </motion.div>
                        )}

                        {/* VISTA 2: PANEL DEL ALMACENISTA */}
                        {activeClientTab === "almacen" && (
                          <motion.div
                            key="almacen"
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            className="space-y-4"
                          >
                            <div className="bg-white rounded-none border-2 border-[#1E40AF] overflow-hidden text-left">
                              <div className="bg-[#1E40AF] text-[#E4E3E0] p-5 flex justify-between items-center border-b border-[#1E40AF]">
                                <div>
                                  <span className="font-mono text-xs text-[#F9C21A] block opacity-80 uppercase leading-none mb-1">02. ALMACÉN</span>
                                  <h4 className="text-xl font-black-italic text-white">Despacho de Pedidos</h4>
                                  <p className="text-[10px] text-[#E4E3E0]/70 uppercase tracking-wider mt-1 font-mono">
                                    Pedidos de repuestos pendientes de entrega
                                  </p>
                                </div>
                                <span className="bg-[#F9C21A] text-[#1E40AF] text-[10px] font-mono font-bold px-3 py-1 rounded-none uppercase">
                                  {panelAlmacen.filter(x => x.estatus === "PENDIENTE").length} pendientes
                                </span>
                              </div>

                              {/* Pending requests table */}
                              <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-[#1E40AF]/20">
                                  <thead className="bg-[#E4E3E0] border-b border-[#1E40AF]">
                                    <tr>
                                      <th className="px-4 py-3 text-left text-[10px] uppercase tracking-widest font-mono font-bold text-[#1E40AF]">
                                        Producto / Cantidad
                                      </th>
                                      <th className="px-4 py-3 text-left text-[10px] uppercase tracking-widest font-mono font-bold text-[#1E40AF]">
                                        Unidad
                                      </th>
                                      <th className="px-4 py-3 text-center text-[10px] uppercase tracking-widest font-mono font-bold text-[#1E40AF]">
                                        Autorizó
                                      </th>
                                      <th className="px-4 py-3 text-right text-[10px] uppercase tracking-widest font-mono font-bold text-[#1E40AF]">
                                        Acción
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#1E40AF]/10 bg-white">
                                    {panelAlmacen.filter(item => item.estatus === "PENDIENTE").length === 0 ? (
                                      <tr>
                                        <td colSpan={4} className="px-4 py-12 text-center text-xs text-gray-400 font-mono uppercase font-bold">
                                          🎉 ¡Sin solicitudes pendientes! Todos los repuestos han sido despachados.
                                        </td>
                                      </tr>
                                    ) : (
                                      panelAlmacen
                                        .filter(item => item.estatus === "PENDIENTE")
                                        .map(item => {
                                          const stockItem = inventario.find(p => p.producto === item.producto);
                                          const stock = stockItem?.stock ?? 0;
                                          return (
                                            <tr key={item.id} className="text-xs hover:bg-[#F9C21A]/10 transition-colors">
                                              <td className="px-4 py-3.5">
                                                <div className="font-extrabold text-[#1E40AF] text-sm uppercase">{item.producto}</div>
                                                <div className="text-[#1E40AF]/70 flex items-center space-x-2 mt-0.5 font-mono text-[11px]">
                                                  <span>Pedido: <strong className="text-[#1E40AF] font-bold">{item.cantidad}</strong></span>
                                                  <span>•</span>
                                                  <span className={`${stock < item.cantidad ? "text-red-700 font-bold underline" : "text-emerald-700 font-bold"}`}>
                                                    Stock: {stock}
                                                  </span>
                                                </div>
                                              </td>
                                              <td className="px-4 py-3.5 whitespace-nowrap text-[#F9C21A] font-extrabold font-mono text-sm">
                                                {item.unidadFlota}
                                              </td>
                                              <td className="px-4 py-3.5 text-center text-[#1E40AF]/80 font-mono uppercase text-xs font-semibold whitespace-nowrap">
                                                {item.autorizadoPor}
                                              </td>
                                              <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                <button
                                                  onClick={() => handleClientDispatch(item.id)}
                                                  className="px-3 py-1.5 bg-[#1E40AF] hover:bg-[#F9C21A] text-[#E4E3E0] hover:text-[#1E40AF] font-black text-[10px] uppercase border border-[#1E40AF] rounded-none transition-all cursor-pointer inline-flex items-center space-x-1"
                                                >
                                                  <Check className="w-3 h-3" />
                                                  <span>Entregar</span>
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
                          </motion.div>
                        )}

                        {/* VISTA 3: HISTORIAL POR VEHÍCULO */}
                        {activeClientTab === "historial" && (
                          <motion.div
                            key="historial"
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            className="space-y-6"
                          >
                            {/* Search vehicle bar */}
                            <div className="bg-white p-4 border-2 border-[#1E40AF] rounded-none">
                              <form onSubmit={handleClientSearch} className="flex gap-2">
                                <div className="relative flex-1">
                                  <select
                                    value={searchUnidad}
                                    onChange={e => {
                                      const u = e.target.value;
                                      setSearchUnidad(u);
                                      if (u) {
                                        setSearchedQuery(u);
                                        const queryLower = u.toLowerCase();
                                        const queryNorm = normalizeUnidad(u);
                                        const matches = historialSalidas.filter(item => {
                                          const dbLower = item.unidadFlota.toLowerCase();
                                          const dbNorm = normalizeUnidad(item.unidadFlota);
                                          
                                          const matchesExact = dbLower === queryLower;
                                          const matchesNorm = queryNorm !== "" && dbNorm === queryNorm;
                                          const matchesPart = queryLower.length >= 2 && dbLower.includes(queryLower);
                                          const matchesNormPart = queryNorm.length >= 2 && dbNorm.includes(queryNorm);
                                          
                                          return matchesExact || matchesNorm || matchesPart || matchesNormPart;
                                        });
                                        setSearchedHistorial(matches);
                                        if (matches.length > 0) {
                                          triggerNotification("success", "Historial Encontrado", `Trajimos ${matches.length} entregas de material para esta unidad.`);
                                        } else {
                                          triggerNotification("info", "Contenedor Vacío", `No se encontraron registros de salidas en el historial para esta unidad.`);
                                        }
                                      } else {
                                        setSearchedQuery("");
                                        setSearchedHistorial(null);
                                      }
                                    }}
                                    required
                                    className="w-full text-xs h-11 pl-9 pr-3 border border-[#1E40AF] rounded-none focus:ring-2 focus:ring-[#F9C21A] focus:outline-hidden text-[#1E40AF] uppercase font-mono font-bold bg-white"
                                    id="search-input-unit"
                                  >
                                    <option value="">-- Selecciona Vehículo / Unidad --</option>
                                    {unidadesFlota.map(unit => (
                                      <option key={unit} value={unit}>{unit}</option>
                                    ))}
                                  </select>
                                  <Search className="w-4 h-4 text-[#1E40AF] absolute left-3 top-3.5 pointer-events-none" />
                                </div>
                                <button
                                  type="submit"
                                  className="bg-[#1E40AF] hover:bg-[#F9C21A] text-[#E4E3E0] hover:text-[#1E40AF] font-black uppercase text-xs px-5 border border-[#1E40AF] rounded-none active:scale-95 transition-all cursor-pointer"
                                  id="btn-search-hist"
                                >
                                  Buscar
                                </button>
                              </form>
                              <div className="mt-2.5 flex items-center space-x-2">
                                <span className="text-[10px] text-[#1E40AF] font-mono font-bold uppercase">UNIDADES RECIENTES:</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {(Array.from(new Set(historialSalidas.map(x => x.unidadFlota))) as string[]).slice(0, 3).map((u: string) => (
                                    <button
                                      key={u}
                                      onClick={() => {
                                        setSearchUnidad(u);
                                        setSearchedQuery(u);
                                        const queryLower = u.toLowerCase();
                                        const queryNorm = normalizeUnidad(u);
                                        const matches = historialSalidas.filter(item => {
                                          const dbLower = item.unidadFlota.toLowerCase();
                                          const dbNorm = normalizeUnidad(item.unidadFlota);
                                          
                                          const matchesExact = dbLower === queryLower;
                                          const matchesNorm = queryNorm !== "" && dbNorm === queryNorm;
                                          const matchesPart = queryLower.length >= 2 && dbLower.includes(queryLower);
                                          const matchesNormPart = queryNorm.length >= 2 && dbNorm.includes(queryNorm);
                                          
                                          return matchesExact || matchesNorm || matchesPart || matchesNormPart;
                                        });
                                        setSearchedHistorial(matches);
                                      }}
                                      className="text-[9px] bg-[#E4E3E0] hover:bg-[#F9C21A] text-[#1E40AF] border border-[#1E40AF] px-2 py-1 rounded-none uppercase font-mono font-bold cursor-pointer"
                                    >
                                      {u}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* Date Range Selectors */}
                              <div className="mt-3 pt-3 border-t border-dashed border-[#1E40AF]/30 flex flex-wrap items-center gap-4">
                                <div className="flex items-center space-x-2">
                                  <span className="text-[10px] text-[#1E40AF] font-mono font-bold uppercase">Desde:</span>
                                  <input
                                    type="date"
                                    value={filterStartDate}
                                    onChange={e => setFilterStartDate(e.target.value)}
                                    className="text-xs h-8 px-2 border border-[#1E40AF] bg-[#E4E3E0] font-mono font-bold text-[#1E40AF] focus:ring-1 focus:ring-[#F9C21A] focus:outline-hidden"
                                    id="react-filter-start-date"
                                  />
                                </div>
                                <div className="flex items-center space-x-2">
                                  <span className="text-[10px] text-[#1E40AF] font-mono font-bold uppercase">Hasta:</span>
                                  <input
                                    type="date"
                                    value={filterEndDate}
                                    onChange={e => setFilterEndDate(e.target.value)}
                                    className="text-xs h-8 px-2 border border-[#1E40AF] bg-[#E4E3E0] font-mono font-bold text-[#1E40AF] focus:ring-1 focus:ring-[#F9C21A] focus:outline-hidden"
                                    id="react-filter-end-date"
                                  />
                                </div>
                                {(filterStartDate || filterEndDate) && (
                                  <button
                                    onClick={() => { setFilterStartDate(""); setFilterEndDate(""); }}
                                    className="text-[9px] bg-red-600 hover:bg-red-700 text-[#E4E3E0] font-mono font-black uppercase px-2.5 py-1.5 border border-[#1E40AF]/20 rounded-none shadow-[2px_2px_0_0_rgba(30,64,175,0.25)] hover:shadow-none transition-all cursor-pointer"
                                    id="react-btn-clear-dates"
                                  >
                                    Limpiar Fechas
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Reports visualization */}
                            {searchedHistorial !== null && searchedQuery ? (
                              <div className="bg-white rounded-none border-2 border-[#1E40AF] overflow-hidden text-left shadow-[4px_4px_0_0_#1E40AF]">
                                <div className="bg-[#1E40AF] text-[#E4E3E0] p-4 flex justify-between items-center border-b border-[#1E40AF]">
                                  <div>
                                    <span className="text-[9px] bg-[#F9C21A] text-[#1E40AF] px-1.5 py-0.5 rounded-none font-black uppercase tracking-wider">
                                      REPORTE DE SALIDA
                                    </span>
                                    <h5 className="font-black italic text-sm mt-0.5 uppercase tracking-tight text-white">
                                      Nota de Asignación de Piezas
                                    </h5>
                                  </div>
                                  <div className="flex items-center gap-4">
                                    {filteredHistorial && filteredHistorial.length > 0 && (
                                      <button 
                                        id="btn-download-pdf-react"
                                        onClick={handleDownloadPDF}
                                        className="h-9 px-3 bg-[#F9C21A] hover:bg-[#F9C21A]/80 text-[#1E40AF] font-bold text-xs rounded-none border border-white shadow-[2px_2px_0_0_#FFF] transition-all active:scale-[0.97] flex items-center gap-1.5 cursor-pointer"
                                        title="Exportar auditoría a PDF"
                                      >
                                        <Download className="w-3.5 h-3.5" />
                                        <span>Exportar PDF</span>
                                      </button>
                                    )}
                                    <div className="text-right">
                                      <span className="text-[10px] text-[#E4E3E0]/70 block font-mono">VEHÍCULO</span>
                                      <span className="text-sm font-black text-[#F9C21A] font-mono uppercase">{searchedQuery}</span>
                                    </div>
                                  </div>
                                </div>

                                <div className="p-4 space-y-4">
                                  <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-[#1E40AF]/20 text-[11px]">
                                      <thead>
                                        <tr className="border-b border-[#1E40AF] text-left text-[10px] uppercase font-mono font-bold text-[#1E40AF] tracking-wider">
                                          <th className="py-2 text-left font-bold uppercase">Fecha</th>
                                          <th className="py-2 text-left font-bold uppercase">Código</th>
                                          <th className="py-2 text-left font-bold uppercase">Producto</th>
                                          <th className="py-2 text-center font-bold uppercase">Cant</th>
                                          <th className="py-2 text-right font-bold uppercase">Precio U.</th>
                                          <th className="py-2 text-right font-bold uppercase">Total ($)</th>
                                          <th className="py-2 text-right font-bold uppercase">Aprobó</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-[#1E40AF]/10 text-[#1E40AF]">
                                        {!filteredHistorial || filteredHistorial.length === 0 ? (
                                          <tr>
                                            <td colSpan={7} className="py-10 text-center font-sans">
                                              <div className="max-w-md mx-auto space-y-3.5 p-4">
                                                <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto animate-bounce" />
                                                <p className="text-xs font-black uppercase text-[#1E40AF]">
                                                  Sin Reportes de Salida Surtidos
                                                </p>
                                                <p className="text-[11px] text-[#1E40AF]/75 font-mono leading-relaxed">
                                                  No existen registros de entregas finalizadas para la unidad seleccionada <strong className="text-[#1E40AF] font-bold">"{searchedQuery.toUpperCase()}"</strong> en el historial.
                                                </p>
                                                {panelAlmacen.some(item => {
                                                  const dbLower = item.unidadFlota.toLowerCase();
                                                  const dbNorm = normalizeUnidad(item.unidadFlota);
                                                  const qLower = searchedQuery.toLowerCase();
                                                  const qNorm = normalizeUnidad(searchedQuery);
                                                  return (dbLower === qLower || (qNorm !== "" && dbNorm === qNorm)) && item.estatus === "PENDIENTE";
                                                }) ? (
                                                  <div className="bg-[#F9C21A]/10 border-2 border-dashed border-[#F9C21A] p-3 text-xs text-[#1E40AF] font-mono rounded-none text-left space-y-1.5 shadow-[3px_3px_0_0_#F9C21A]">
                                                    <span className="font-extrabold text-[#1E40AF] block text-[10px]">⚠️ SOLICITUD PENDIENTE EN COLA:</span>
                                                    <span className="block text-[10px] leading-snug">
                                                      Esta unidad tiene repuestos solicitados en estado <span className="bg-[#F9C21A] text-[#1E40AF] px-1 font-black">"PENDIENTE"</span> dentro del <strong className="font-bold">Panel Almacén</strong>.
                                                    </span>
                                                    <span className="block pt-1 font-bold text-[10.5px] border-t border-[#F9C21A]/30">
                                                      👉 Para generar este reporte de entrega, ve a la pestaña "Panel Almacen" del simulador Google Sheets y haz clic en el botón "Despachar" para surtir el repuesto.
                                                    </span>
                                                  </div>
                                                ) : (
                                                  <p className="text-[10px] text-amber-600 font-mono bg-[#F9C21A]/5 p-2 border border-[#F9C21A]/15">
                                                    Sugerencia: Solicita piezas para esta unidad en la sección "Solicitud de Repuestos" y luego despáchalas en el Panel de Almacén.
                                                  </p>
                                                )}
                                              </div>
                                            </td>
                                          </tr>
                                        ) : (
                                          filteredHistorial.map((row, i) => (
                                            <tr key={i} className="hover:bg-[#F9C21A]/5">
                                              <td className="py-2.5 text-[#1E40AF]/70 font-mono whitespace-nowrap">{row.fecha.substring(0, 16)}</td>
                                              <td className="py-2.5 text-[#1E40AF] font-mono font-semibold">{row.codigo}</td>
                                              <td className="py-2.5 font-bold uppercase">{row.producto}</td>
                                              <td className="py-2.5 text-center font-bold text-[#F9C21A] font-mono">{row.cantidad}</td>
                                              <td className="py-2.5 text-right font-mono text-[#1E40AF]/80">
                                                ${(row.precioUnitario ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                              </td>
                                              <td className="py-2.5 text-right font-mono font-bold text-[#1E40AF]">
                                                ${(row.precioTotal ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                              </td>
                                              <td className="py-2.5 text-right font-semibold uppercase">{row.autorizadoPor}</td>
                                            </tr>
                                          ))
                                        )}
                                      </tbody>
                                    </table>
                                  </div>

                                  {/* Stats details */}
                                  {filteredHistorial && filteredHistorial.length > 0 && (
                                    <div className="pt-3 border-t border-[#1E40AF] flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                      <span className="text-[10px] text-[#1E40AF]/70 font-mono">
                                        Despachado del almacén central bajo regulaciones de flota interna.
                                      </span>
                                      <div className="flex gap-3 w-full md:w-auto">
                                        <div className="bg-[#E4E3E0] border border-[#1E40AF] rounded-none p-2.5 min-w-[130px] text-right flex-1 md:flex-initial">
                                          <div className="text-[9px] text-[#1E40AF]/65 uppercase font-mono font-bold">Total Despachado:</div>
                                          <div className="text-sm font-black text-[#1E40AF] font-mono uppercase">
                                            {filteredHistorial.reduce((sum, item) => sum + item.cantidad, 0)} piezas
                                          </div>
                                        </div>
                                        <div className="bg-[#1E40AF] text-[#E4E3E0] border border-[#1E40AF] rounded-none p-2.5 min-w-[150px] text-right flex-1 md:flex-initial">
                                          <div className="text-[9px] text-[#E4E3E0]/65 uppercase font-mono font-bold">Costo Total ($):</div>
                                          <div className="text-sm font-black text-[#F9C21A] font-mono uppercase">
                                            ${filteredHistorial.reduce((sum, item) => sum + (item.precioTotal ?? 0), 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div className="bg-white border-2 border-dashed border-[#1E40AF] rounded-none p-10 text-center">
                                <FileText className="w-8 h-8 text-[#1E40AF] mx-auto mb-2 opacity-40 animate-pulse" />
                                <p className="text-xs font-black uppercase text-[#1E40AF]">Por favor realiza una consulta</p>
                                <p className="text-[10px] text-[#1E40AF]/70 uppercase font-mono mt-1">
                                  Coloca el identificador de un vehículo arriba para traer su historial de consumos.
                                </p>
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* App Window Footer */}
                    <div className="bg-[#E4E3E0] border-t-2 border-[#1E40AF] px-4 py-3 text-center text-[10px] text-[#1E40AF] font-black uppercase tracking-widest">
                      <span>Simulated Live Workshop Client v1.3</span>
                    </div>
                  </div>
                </div>

                {/* COLUMN RIGHT: SIMULATED GOOGLE SHEETS (DATABASE VISUALIZER) */}
                <div className="lg:col-span-12 xl:col-span-5 space-y-6">
                  
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-2 text-xs font-mono font-bold text-[#1E40AF]">
                      <Database className="w-4 h-4 text-[#F9C21A] animate-pulse" />
                      <span>HACE ENLACE CON: GOOGLE SPREADSHEETS (BD)</span>
                    </span>
                    <span className="text-[10px] text-[#E4E3E0] bg-[#1E40AF] px-2.5 py-1 font-mono font-bold border border-[#1E40AF]">
                      SOPORTE GOOGLE SHEETS ASYNC
                    </span>
                  </div>

                  <div className="bg-white rounded-none border-4 border-[#1E40AF] shadow-[8px_8px_0px_0px_#1E40AF] overflow-hidden flex flex-col min-h-[580px]">
                    
                    {/* Fake Excel Tabs */}
                    <div className="bg-[#E4E3E0] text-[#1E40AF] text-xs font-mono flex flex-wrap border-b-2 border-b-[#1E40AF]">
                      <button
                        onClick={() => setActiveSheetTab("inventario")}
                        className={`px-4 py-3 border-r border-[#1E40AF] flex items-center space-x-2 font-black transition-colors cursor-pointer ${
                          activeSheetTab === "inventario"
                            ? "bg-white text-[#1E40AF] border-b-2 border-b-[#F9C21A]"
                            : "hover:bg-[#1E40AF]/15 text-[#1E40AF]/70"
                        }`}
                        id="sheet-tab-inv"
                      >
                        <span className="bg-[#1E40AF] w-2 h-2"></span>
                        <span>📄 Inventario</span>
                      </button>
                      <button
                        onClick={() => setActiveSheetTab("entradas")}
                        className={`px-4 py-3 border-r border-[#1E40AF] flex items-center space-x-2 font-black transition-colors cursor-pointer ${
                          activeSheetTab === "entradas"
                            ? "bg-white text-[#1E40AF] border-b-2 border-b-[#F9C21A]"
                            : "hover:bg-[#1E40AF]/15 text-[#1E40AF]/70"
                        }`}
                        id="sheet-tab-entradas"
                      >
                        <span className="bg-[#1E40AF] w-2 h-2"></span>
                        <span>📄 Entradas Recientes</span>
                      </button>
                      <button
                        onClick={() => setActiveSheetTab("almacen")}
                        className={`px-4 py-3 border-r border-[#1E40AF] flex items-center space-x-2 font-black transition-colors cursor-pointer ${
                          activeSheetTab === "almacen"
                            ? "bg-white text-[#1E40AF] border-b-2 border-b-[#F9C21A]"
                            : "hover:bg-[#1E40AF]/15 text-[#1E40AF]/70"
                        }`}
                        id="sheet-tab-almacen"
                      >
                        <span className="bg-[#F9C21A] w-2 h-2"></span>
                        <span>📄 Panel Almacen</span>
                      </button>
                      <button
                        onClick={() => setActiveSheetTab("historial")}
                        className={`px-4 py-3 border-r border-[#1E40AF] flex items-center space-x-2 font-black transition-colors cursor-pointer ${
                          activeSheetTab === "historial"
                            ? "bg-white text-[#1E40AF] border-b-2 border-b-[#F9C21A]"
                            : "hover:bg-[#1E40AF]/15 text-[#1E40AF]/70"
                        }`}
                        id="sheet-tab-hist"
                      >
                        <span className="bg-[#1E40AF] w-2 h-2"></span>
                        <span>📄 Historial</span>
                      </button>
                      <button
                        onClick={() => setActiveSheetTab("unidades")}
                        className={`px-4 py-3 flex items-center space-x-2 font-black transition-colors cursor-pointer ${
                          activeSheetTab === "unidades"
                            ? "bg-white text-[#1E40AF] border-b-2 border-b-[#F9C21A]"
                            : "hover:bg-[#1E40AF]/15 text-[#1E40AF]/70"
                        }`}
                        id="sheet-tab-unidades"
                      >
                        <span className="bg-[#F9C21A] w-2 h-2"></span>
                        <span>📄 Unidades de Flota</span>
                      </button>
                    </div>

                    {/* Sheet Controls Actions */}
                    <div className="p-3 bg-[#E4E3E0] border-b-2 border-[#1E40AF] flex items-center justify-between text-xs">
                      <div className="text-[#1E40AF] font-mono font-bold uppercase text-[9px]">
                        {activeSheetTab === "inventario" && `Columnas: [Código, Producto, Stock Actual, Precio Unitario ($)]`}
                        {activeSheetTab === "entradas" && `Columnas: [ID, Fecha, Producto, Cantidad, Precio Unitario, Proveedor, Almacenista]`}
                        {activeSheetTab === "almacen" && `Columnas: [Fecha, Producto, Cantidad, Unidad_Flota, Autorizado_Por, Estatus]`}
                        {activeSheetTab === "historial" && `Columnas: [Fecha, Código, Producto, Cantidad, Unidad_Flota, Autorizado_Por, Mes_Anio, Precio_Unit, Precio_Total]`}
                        {activeSheetTab === "unidades" && `Columnas: [Unidad de Flota]`}
                      </div>

                      {activeSheetTab === "inventario" && (
                        <button
                          onClick={() => setShowAddProductModal(true)}
                          className="px-2.5 py-1.5 bg-[#1E40AF] hover:bg-[#F9C21A] text-[#E4E3E0] hover:text-[#1E40AF] rounded-none font-mono font-black text-[10px] flex items-center space-x-1 cursor-pointer transition-all border border-[#1E40AF] uppercase"
                          id="btn-add-product-db"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Agregar Pieza</span>
                        </button>
                      )}

                      {activeSheetTab === "unidades" && (
                        <button
                          onClick={() => setShowAddUnitModal(true)}
                          className="px-2.5 py-1.5 bg-[#1E40AF] hover:bg-[#F9C21A] text-[#E4E3E0] hover:text-[#1E40AF] rounded-none font-mono font-black text-[10px] flex items-center space-x-1 cursor-pointer transition-all border border-[#1E40AF] uppercase"
                          id="btn-add-unit-db"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Agregar Unidad</span>
                        </button>
                      )}
                    </div>

                    {/* Simulated Sheets rows mapping */}
                    <div className="flex-1 overflow-auto p-4 font-mono text-xs bg-white text-[#1E40AF]">
                      
                      {activeSheetTab === "inventario" && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-12 gap-2 text-[10px] font-black text-[#1E40AF] uppercase border-b-2 border-[#1E40AF] pb-2">
                            <div className="col-span-1">Fila</div>
                            <div className="col-span-3">Código</div>
                            <div className="col-span-3">Producto</div>
                            <div className="col-span-2 text-right">Precio ($)</div>
                            <div className="col-span-3 text-right">Stock Actual</div>
                          </div>
                          
                          {inventario.map((row, index) => (
                            <div
                              key={row.codigo}
                              className="grid grid-cols-12 gap-2 text-[#1E40AF] py-2 border-b border-[#1E40AF]/10 items-center hover:bg-[#F9C21A]/5 px-1 rounded-none transition-colors"
                            >
                              <div className="col-span-1 text-[#1E40AF]/55 font-black">{index + 2}</div>
                              <div className="col-span-3 text-[#1E40AF] font-black">{row.codigo}</div>
                              <div className="col-span-3 font-bold uppercase text-[#1E40AF] truncate">{row.producto}</div>
                              <div className="col-span-2 text-right">
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={row.precio ?? 0}
                                  onChange={e => {
                                    const val = parseFloat(e.target.value);
                                    setInventario(prev =>
                                      prev.map((item, idx) =>
                                        idx === index ? { ...item, precio: isNaN(val) ? 0 : val } : item
                                      )
                                    );
                                  }}
                                  className="w-16 h-8 px-1 bg-white text-[#1E40AF] font-bold border border-[#1E40AF] rounded-none focus:ring-1 focus:ring-[#F9C21A] focus:outline-hidden text-right font-mono"
                                />
                              </div>
                              <div className="col-span-3 text-right">
                                <input
                                  type="number"
                                  value={row.stock}
                                  onChange={e => {
                                    const val = parseInt(e.target.value, 10);
                                    setInventario(prev =>
                                      prev.map((item, idx) =>
                                        idx === index ? { ...item, stock: isNaN(val) ? 0 : val } : item
                                      )
                                    );
                                  }}
                                  className="w-16 h-8 px-1.5 bg-white text-[#1E40AF] font-bold border border-[#1E40AF] rounded-none focus:ring-1 focus:ring-[#F9C21A] focus:outline-hidden text-right font-mono"
                                />
                              </div>
                            </div>
                          ))}
                          <p className="text-[10px] text-[#1E40AF]/70 font-mono pt-3 border-t border-[#1E40AF]/10 mt-3 leading-relaxed">
                            💡 *Tip de simulador*: Puedes editar la columna de stock o de precio anterior directamente o agregar nuevos registros relevantes.
                          </p>
                        </div>
                      )}

                      {activeSheetTab === "entradas" && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-12 gap-2 text-[10px] font-black text-[#1E40AF] uppercase border-b-2 border-b-[#1E40AF] pb-2 text-left">
                            <div className="col-span-1">Fila</div>
                            <div className="col-span-3">Fecha</div>
                            <div className="col-span-3">Producto / Cantidad</div>
                            <div className="col-span-2 text-right">Costo U.</div>
                            <div className="col-span-3 text-right">Proveedor / Recibe</div>
                          </div>

                          {entradasAlmacen.length === 0 ? (
                            <div className="text-center py-10 text-[#1E40AF]/70 font-mono uppercase text-[10px]">
                              Pestaña "Entradas" vacía. Registra entradas en el panel de control.
                            </div>
                          ) : (
                            entradasAlmacen.map((row, index) => (
                              <div
                                key={index}
                                className="grid grid-cols-12 gap-2 text-[#1E40AF] py-2 border-b border-[#1E40AF]/10 items-baseline hover:bg-[#F9C21A]/5 px-1 rounded-none text-[11px] font-mono text-left"
                              >
                                <div className="col-span-1 text-[#1E40AF]/50 font-black">{index + 2}</div>
                                <div className="col-span-3 text-[#1E40AF]/70 font-semibold">{row.fecha.substring(5, 16)}</div>
                                <div className="col-span-3">
                                  <div className="font-black text-[#1E40AF] uppercase truncate">{row.producto}</div>
                                  <div className="text-[#F9C21A] text-[10px] font-bold uppercase">Cant: {row.cantidad} pzs</div>
                                </div>
                                <div className="col-span-2 text-right font-black">
                                  ${row.precioUnitario.toFixed(2)}
                                </div>
                                <div className="col-span-3 text-right text-[10px]/tight truncate">
                                  <div className="font-bold text-[#1E40AF] uppercase">{row.proveedor}</div>
                                  <div className="text-emerald-700 font-semibold">{row.recibidoPor}</div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}


                      {activeSheetTab === "almacen" && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-12 gap-2 text-[10px] font-black text-[#1E40AF] uppercase border-b-2 border-b-[#1E40AF] pb-2">
                            <div className="col-span-1">Fila</div>
                            <div className="col-span-3">Fecha</div>
                            <div className="col-span-4">Producto / Cant</div>
                            <div className="col-span-2">Unidad</div>
                            <div className="col-span-2 text-right">Estatus</div>
                          </div>

                          {panelAlmacen.length === 0 ? (
                            <div className="text-center py-10 text-[#1E40AF]/70 font-mono uppercase text-[10px]">
                              Pestaña "Panel Almacen" vacía.
                            </div>
                          ) : (
                            panelAlmacen.map((row, index) => (
                              <div
                                key={index}
                                className="grid grid-cols-12 gap-2 text-[#1E40AF] py-2 border-b border-[#1E40AF]/10 items-baseline hover:bg-[#F9C21A]/5 px-1 rounded-none text-[11px] font-mono"
                              >
                                <div className="col-span-1 text-[#1E40AF]/50 font-black">{index + 2}</div>
                                <div className="col-span-3 text-[#1E40AF]/70 font-semibold">{row.fecha.substring(5, 16)}</div>
                                <div className="col-span-4">
                                  <div className="font-black text-[#1E40AF] uppercase truncate">{row.producto}</div>
                                  <div className="text-[#F9C21A] text-[10px] font-bold uppercase">Cantidad: {row.cantidad}</div>
                                </div>
                                <div className="col-span-2 font-black text-[#1E40AF] uppercase block truncate">{row.unidadFlota}</div>
                                <div className="col-span-2 text-right">
                                  <span
                                    className={`px-1.5 py-0.5 border text-[9px] font-black uppercase ${
                                      row.estatus === "PENDIENTE"
                                        ? "bg-[#F9C21A]/10 text-[#F9C21A] border-[#F9C21A]"
                                        : "bg-[#1E40AF] text-[#E4E3E0] border-[#1E40AF]"
                                    }`}
                                  >
                                    {row.estatus}
                                  </span>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}


                      {activeSheetTab === "historial" && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-12 gap-2 text-[10px] font-black text-[#1E40AF] uppercase border-b-2 border-b-[#1E40AF] pb-2">
                            <div className="col-span-1">Fila</div>
                            <div className="col-span-3">Fecha / Mes</div>
                            <div className="col-span-2">Código</div>
                            <div className="col-span-4">Producto</div>
                            <div className="col-span-2 text-right">Unidad / Cant</div>
                          </div>

                          {historialSalidas.length === 0 ? (
                            <div className="text-center py-10 text-[#1E40AF]/70 font-mono uppercase text-[10px]">
                              Pestaña "Historial de Salidas" vacía.
                            </div>
                          ) : (
                            historialSalidas.map((row, index) => (
                              <div
                                key={index}
                                className="grid grid-cols-12 gap-2 text-[#1E40AF] py-2 border-b border-[#1E40AF]/10 items-baseline hover:bg-[#F9C21A]/5 px-1 rounded-none text-[11px] font-mono"
                              >
                                <div className="col-span-1 text-[#1E40AF]/50 font-black">{index + 2}</div>
                                <div className="col-span-3">
                                  <div className="text-[#1E40AF] font-semibold">{row.fecha.substring(5, 16)}</div>
                                  <div className="text-[#1E40AF]/50 text-[9px] font-black">{row.mesAnio}</div>
                                </div>
                                <div className="col-span-2 text-[#1E40AF] font-black">{row.codigo}</div>
                                <div className="col-span-4 font-black text-[#1E40AF]/90 uppercase block truncate">{row.producto}</div>
                                <div className="col-span-2 text-right">
                                  <div className="text-[#1E40AF] font-black uppercase">{row.unidadFlota}</div>
                                  <div className="text-[10px] text-[#F9C21A] font-bold">Pzs: {row.cantidad}</div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}


                      {activeSheetTab === "unidades" && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-12 gap-2 text-[10px] font-black text-[#1E40AF] uppercase border-b-2 border-b-[#1E40AF] pb-2">
                            <div className="col-span-2">Fila</div>
                            <div className="col-span-7">Código Unidad vehicular (Placa)</div>
                            <div className="col-span-3 text-right">Acción</div>
                          </div>

                          {unidadesFlota.length === 0 ? (
                            <div className="text-center py-10 text-[#1E40AF]/70 font-mono uppercase text-[10px]">
                              Pestaña "Unidades de Flota" vacía.
                            </div>
                          ) : (
                            unidadesFlota.map((unit, index) => (
                              <div
                                key={index}
                                className="grid grid-cols-12 gap-2 text-[#1E40AF] py-2 border-b border-[#1E40AF]/10 items-center hover:bg-[#F9C21A]/5 px-1 rounded-none text-[11px] font-mono"
                              >
                                <div className="col-span-2 text-[#1E40AF]/50 font-black">{index + 2}</div>
                                <div className="col-span-7 text-[#1E40AF] font-bold uppercase tracking-wider">{unit}</div>
                                <div className="col-span-3 text-right">
                                  <button
                                    onClick={() => {
                                      if (confirm(`¿Eliminar la unidad ${unit} del listado?`)) {
                                        setUnidadesFlota(prev => prev.filter(u => u !== unit));
                                      }
                                    }}
                                    className="px-1.5 py-0.5 bg-red-600 hover:bg-red-700 text-white font-sans text-[9px] font-bold uppercase rounded-none cursor-pointer transition-all border border-red-700 active:scale-95"
                                  >
                                    Eliminar
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}

                    </div>

                    
                    {/* Simulated Sheets Footer bar */}
                    <div className="bg-[#E4E3E0] p-3 h-11 border-t-2 border-[#1E40AF] flex items-center justify-between font-mono text-[9px] text-[#1E40AF] font-bold uppercase tracking-wider">
                      <span>Google Sheets DB Engine v1.0.4 API Sim</span>
                      <span>UTF-8 • Latam Standard</span>
                    </div>

                  </div>
                </div>

              </div>

              {/* Tablero de Control de Consumo (D3 Chart Analítico) */}
              <div className="mt-10" id="tablero-control-container">
                <TableroControl historial={historialSalidas} />
              </div>

            </motion.div>
          ) : (
            <motion.div
              key="codigo"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              {/* Short Instructions Info Banner */}
              <div className="bg-white p-6 border-4 border-[#1E40AF] shadow-[8px_8px_0_0_#1E40AF] rounded-none text-[#1E40AF]">
                <h3 className="text-base font-black uppercase text-[#1E40AF] flex items-center gap-2 italic tracking-tight">
                  <Sliders className="text-[#F9C21A] w-5 h-5" /> ¿Cómo implementar en tu cuenta de Google Sheets?
                </h3>
                <p className="text-xs text-[#1E40AF]/80 mt-2 font-mono leading-relaxed uppercase">
                  Google Sheets utiliza <strong className="font-bold underline text-[#1E40AF]">Google Apps Script</strong> para albergar códigos de servidor e interactuar con archivos HTML en su nube gratuita. La integración toma menos de 5 minutos: sigue la guía paso a paso y copia el código correspondiente.
                </p>
                
                {/* Step List */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5 mt-5">
                  <div className="bg-[#E4E3E0] p-3.5 border-2 border-[#1E40AF] rounded-none text-[#1E40AF]">
                    <span className="text-xs text-[#F9C21A] font-black block mb-1 font-mono uppercase">PASO 1</span>
                    <p className="text-[11px] font-black uppercase text-[#1E40AF]">Crear la Planilla</p>
                    <span className="text-[10px] text-[#1E40AF]/70 block mt-2 font-mono leading-snug">
                      Crea un Google Sheet y añade exactamente las 4 pestañas: <strong className="text-[#1E40AF] font-bold uppercase">"Inventario"</strong>, <strong className="text-[#1E40AF] font-bold uppercase">"Panel Almacen"</strong>, <strong className="text-[#1E40AF] font-bold uppercase">"Historial de Salidas"</strong> y <strong className="text-[#1E40AF] font-bold uppercase">"Entradas de Almacen"</strong>.
                    </span>
                  </div>
                  <div className="bg-[#E4E3E0] p-3.5 border-2 border-[#1E40AF] rounded-none text-[#1E40AF]">
                    <span className="text-xs text-[#F9C21A] font-black block mb-1 font-mono uppercase">PASO 2</span>
                    <p className="text-[11px] font-black uppercase text-[#1E40AF]">Abrir Editor Script</p>
                    <span className="text-[10px] text-[#1E40AF]/70 block mt-2 font-mono leading-snug">
                      En el menú superior de la hoja, ve a <strong className="text-[#1E40AF] font-bold uppercase">Extensiones &gt; Apps Script</strong>. Se abrirá el editor en blanco.
                    </span>
                  </div>
                  <div className="bg-[#E4E3E0] p-3.5 border-2 border-[#1E40AF] rounded-none text-[#1E40AF]">
                    <span className="text-xs text-[#F9C21A] font-black block mb-1 font-mono uppercase">PASO 3</span>
                    <p className="text-[11px] font-black uppercase text-[#1E40AF]">Copiar Código.gs</p>
                    <span className="text-[10px] text-[#1E40AF]/70 block mt-2 font-mono leading-snug">
                      Modifica el archivo default <code className="text-[#1E40AF] font-bold">Código.gs</code> del editor, pega las líneas de código del servidor completas que te proporcionamos abajo y guarda.
                    </span>
                  </div>
                  <div className="bg-[#E4E3E0] p-3.5 border-2 border-[#1E40AF] rounded-none text-[#1E40AF]">
                    <span className="text-xs text-[#F9C21A] font-black block mb-1 font-mono uppercase">PASO 4</span>
                    <p className="text-[11px] font-black uppercase text-[#1E40AF]">Crear Index.html</p>
                    <span className="text-[10px] text-[#1E40AF]/70 block mt-2 font-mono leading-snug">
                      En el editor de Apps Script, presiona <strong className="text-[#1E40AF] font-bold uppercase">(+)</strong>, selecciona <strong className="text-[#1E40AF] font-bold uppercase">HTML</strong>, ponle <code className="text-[#1E40AF] font-bold">Index</code> y copia el código de nuestra interfaz.
                    </span>
                  </div>
                  <div className="bg-[#E4E3E0] p-3.5 border-2 border-[#1E40AF] rounded-none text-[#1E40AF]">
                    <span className="text-xs text-[#F9C21A] font-black block mb-1 font-mono uppercase">PASO 5</span>
                    <p className="text-[11px] font-black uppercase text-[#1E40AF]">Implementación web</p>
                    <span className="text-[10px] text-[#1E40AF]/70 block mt-2 font-mono leading-snug">
                      Presiona <strong className="text-[#1E40AF] font-bold uppercase">Implementar &gt; Nueva implementación</strong>, selecciona "Aplicación web", configúrala con acceso para "Cualquiera" y copia tu URL resulting.
                    </span>
                  </div>
                </div>
              </div>

              {/* Code viewer split */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* File Switcher on left */}
                <div className="lg:col-span-12 xl:col-span-3 space-y-4">
                  <div className="bg-white rounded-none border-2 border-[#1E40AF] p-3.5 space-y-2">
                    <span className="text-[10px] text-[#1E40AF] font-black block mb-2 uppercase tracking-wide">Archivos del Script</span>
                    
                    <button
                      onClick={() => setActiveCodeFile("gs")}
                      className={`w-full flex items-center justify-between p-3 rounded-none text-xs font-mono text-left transition-colors cursor-pointer ${
                        activeCodeFile === "gs"
                          ? "bg-[#1E40AF] text-[#E4E3E0] font-black border border-[#1E40AF]"
                          : "bg-[#E4E3E0] text-[#1E40AF]/80 hover:bg-[#F9C21A] hover:text-[#1E40AF] border border-[#1E40AF] font-bold"
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-[10px] bg-[#F9C21A] text-[#1E40AF] px-1.5 py-0.5 rounded-none">GS</span>
                        <span>Código.gs</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => setActiveCodeFile("html")}
                      className={`w-full flex items-center justify-between p-3 rounded-none text-xs font-mono text-left transition-colors cursor-pointer ${
                        activeCodeFile === "html"
                          ? "bg-[#1E40AF] text-[#E4E3E0] font-black border border-[#1E40AF]"
                          : "bg-[#E4E3E0] text-[#1E40AF]/80 hover:bg-[#F9C21A] hover:text-[#1E40AF] border border-[#1E40AF] font-bold"
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-[10px] bg-sky-500 text-white px-1.5 py-0.5 rounded-none">HTML</span>
                        <span>Index.html</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Excel Sheet structure requirement reference */}
                  <div className="bg-white rounded-none border-2 border-[#1E40AF] p-4 space-y-3.5">
                    <span className="text-[10px] text-[#1E40AF] font-black block uppercase tracking-wide">Estructuras de Pestaña Requeridas</span>
                    
                    <div className="space-y-3 font-mono text-[10px]">
                      <div className="p-2.5 bg-[#E4E3E0]/30 rounded-none border-l-4 border-l-[#1E40AF]">
                        <span className="font-black text-[#1E40AF] block text-[11px] mb-0.5">1. Inventario</span>
                        <span className="text-[#1E40AF]/60">Fila 1 (Cabeceras):</span>
                        <span className="text-[#F9C21A] block font-black mt-1">[Código, Producto, Stock Actual, Precio Unitario ($)]</span>
                      </div>
                      <div className="p-2.5 bg-[#E4E3E0]/30 rounded-none border-l-4 border-l-[#F9C21A]">
                        <span className="font-black text-[#1E40AF] block text-[11px] mb-0.5">2. Panel Almacen</span>
                        <span className="text-[#1E40AF]/60">Fila 1 (Cabeceras):</span>
                        <span className="text-[#1E40AF] block font-black mt-1">[Fecha, Producto, Cantidad, Unidad_Flota, Autorizado_Por, Estatus]</span>
                      </div>
                      <div className="p-2.5 bg-[#E4E3E0]/30 rounded-none border-l-4 border-l-[#1E40AF]">
                        <span className="font-black text-[#1E40AF] block text-[11px] mb-0.5">3. Historial de Salidas</span>
                        <span className="text-[#1E40AF]/60">Fila 1 (Cabeceras):</span>
                        <span className="text-[#F9C21A] block font-black mt-1">[Fecha, Código, Producto, Cantidad, Unidad_Flota, Autorizado_Por, Mes_Anio, Precio_Unit, Precio_Total]</span>
                      </div>
                      <div className="p-2.5 bg-[#E4E3E0]/30 rounded-none border-l-4 border-l-[#F9C21A]">
                        <span className="font-black text-[#1E40AF] block text-[11px] mb-0.5">4. Entradas de Almacen</span>
                        <span className="text-[#1E40AF]/60">Fila 1 (Cabeceras):</span>
                        <span className="text-[#1E40AF] block font-black mt-1">[Fecha, Producto, Cantidad, Precio Unitario, Proveedor, Recibido Por]</span>
                      </div>
                      <div className="p-2.5 bg-[#E4E3E0]/30 rounded-none border-l-4 border-l-[#1E40AF]">
                        <span className="font-black text-[#1E40AF] block text-[11px] mb-0.5">5. Unidades de Flota</span>
                        <span className="text-[#1E40AF]/60">Fila 1 (Cabeceras):</span>
                        <span className="text-[#F9C21A] block font-black mt-1">[Unidad de Flota]</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Code Window Editor right */}
                <div className="lg:col-span-12 xl:col-span-9 space-y-4">
                  <div className="bg-white rounded-none border-4 border-[#1E40AF] shadow-[8px_8px_0_0_#1E40AF] overflow-hidden flex flex-col">
                    
                    {/* Fake Editor Header */}
                    <div className="bg-[#1E40AF] px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-2 border-b-[#1E40AF]">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-0.5 rounded-none text-[10px] font-black uppercase ${
                            activeCodeFile === "gs" ? "bg-[#F9C21A] text-[#1E40AF]" : "bg-sky-500 text-white"
                          }`}>
                            {activeCodeFile === "gs" ? "LADO SERVIDOR (Apps Script)" : "INTERFAZ CLIENTE (HTML5 + Tailwind)"}
                          </span>
                        </div>
                        <h4 className="text-base font-black italic uppercase tracking-tight text-white mt-1.5">
                          {activeCodeFile === "gs" ? "Código.gs" : "Index.html"}
                        </h4>
                      </div>

                      {/* Copy actions inside header */}
                      <div className="flex items-center space-x-3 self-start sm:self-auto">
                        <button
                          onClick={() => handleCopyCode(activeCodeFile)}
                          className="px-4 py-2 bg-[#F9C21A] hover:bg-[#E4E3E0] text-[#1E40AF] border border-[#1E40AF] font-black uppercase text-xs rounded-none flex items-center space-x-1.5 transition-all cursor-pointer"
                          id="btn-copy-code"
                        >
                          {activeCodeFile === "gs" ? (
                            copiedGs ? <Check className="w-4 h-4 text-[#1E40AF]" /> : <Copy className="w-4 h-4 text-[#1E40AF]" />
                          ) : (
                            copiedHtml ? <Check className="w-4 h-4 text-[#1E40AF]" /> : <Copy className="w-4 h-4 text-[#1E40AF]" />
                          )}
                          <span>
                            {activeCodeFile === "gs" 
                              ? (copiedGs ? "¡Copiado!" : "Copiar Código") 
                              : (copiedHtml ? "¡Copiado!" : "Copiar Código")
                            }
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Preformated code block */}
                    <div className="p-6 bg-[#111C3D] overflow-auto max-h-[600px] text-xs font-mono text-[#E4E3E0]/90 leading-relaxed">
                      <pre className="text-white">
                        <code>
                          {activeCodeFile === "gs" ? CODIGO_GS_CONTENT : INDEX_HTML_CONTENT}
                        </code>
                      </pre>
                    </div>

                    {/* Footer bar */}
                    <div className="bg-[#E4E3E0] px-6 py-3.5 border-t-2 border-[#1E40AF] text-[10px] text-[#1E40AF] font-bold uppercase tracking-wider flex justify-between items-center">
                      <span>Proporcionado completo sin recortes para evitar errores de compilación web.</span>
                      <span>100% Gratuito</span>
                    </div>

                  </div>
                </div>

              </div>

            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* FOOTER GENERAL BANNER */}
      <footer className="bg-[#1E40AF] border-t-4 border-[#F9C21A] py-8 text-center text-xs text-[#E4E3E0] mt-auto px-4">
        <div className="max-w-7xl mx-auto space-y-2">
          <p className="font-black text-[#F9C21A] uppercase tracking-wide">
            Performance Industrias • Aplicación Web de Google Sheets con Estándares Modernos HTML5 & Tailwind
          </p>
          <p className="text-[11px] text-[#E4E3E0]/70 font-mono uppercase">
            Toda la lógica de inventario, stock control, mes/año actual, estatus PENDIENTE/ENTREGADO y layouts son simulados localmente en React y listos para implementar de forma gratuita en tu Google Drive.
          </p>
        </div>
      </footer>

      {/* SWEETALERT SIMULATOR TOAST OVERLAYS (Highly Premium customized styles) */}
      <AnimatePresence>
        {notification && notification.show && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-white rounded-none border-3 border-[#1E40AF] shadow-[6px_6px_0_0_#1E40AF] overflow-hidden text-[#1E40AF]"
            id="simulated-notification-toast"
          >
            <div className="p-4 flex items-start space-x-3.5">
              <div className="mt-0.5">
                {notification.type === "success" && (
                  <div className="bg-[#E4E3E0] p-2 border border-[#1E40AF] rounded-none">
                    <CheckCircle2 className="w-5 h-5 text-[#1E40AF]" />
                  </div>
                )}
                {notification.type === "error" && (
                  <div className="bg-[#F9C21A]/15 p-2 border border-[#F9C21A] rounded-none">
                    <AlertTriangle className="w-5 h-5 text-[#F9C21A]" />
                  </div>
                )}
                {notification.type === "warning" && (
                  <div className="bg-[#E4E3E0] p-2 border border-[#1E40AF] rounded-none">
                    <Info className="w-5 h-5 text-[#1E40AF]" />
                  </div>
                )}
                {notification.type === "info" && (
                  <div className="bg-[#E4E3E0] p-2 border border-[#1E40AF] rounded-none">
                    <Info className="w-5 h-5 text-[#1E40AF]" />
                  </div>
                )}
              </div>
              <div className="flex-1 text-left space-y-1">
                <span className="text-[10px] text-[#1E40AF]/65 block font-mono font-bold uppercase tracking-wider">
                  Notificación (SweetAlert2 Sim)
                </span>
                <h5 className="font-black text-sm text-[#1E40AF] uppercase leading-tight">
                  {notification.title}
                </h5>
                <p className="text-[11px] text-[#1E40AF]/80 leading-normal font-mono">
                  {notification.text}
                </p>
              </div>
            </div>
            {/* Countdown visual element */}
            <motion.div
              initial={{ width: "100%" }}
              animate={{ width: "0%" }}
              transition={{ duration: 4.5, ease: "linear" }}
              className={`h-2 ${
                notification.type === "success"
                  ? "bg-[#1E40AF]"
                  : notification.type === "error"
                  ? "bg-[#F9C21A]"
                  : "bg-[#1E40AF]"
              }`}
            ></motion.div>
          </motion.div>
        )}
      </AnimatePresence>


      {/* GOOGLE SPREADSHEETS ADD PRODUCT POPUP MODAL */}
      <AnimatePresence>
        {showAddProductModal && (
          <div className="fixed inset-0 z-50 bg-[#1E40AF]/85 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border-4 border-[#1E40AF] shadow-[12px_12px_0_0_#1E40AF] rounded-none p-6 max-w-md w-full space-y-5 text-left text-[#1E40AF]"
              id="sheet-add-product-modal"
            >
              <div className="flex justify-between items-center pb-2 border-b-2 border-[#1E40AF]">
                <div className="space-y-0.5">
                  <h4 className="font-black italic uppercase text-base text-[#1E40AF]">Ingresar Nuevo Repuesto</h4>
                  <p className="text-[10px] text-[#1E40AF]/65 uppercase tracking-widest font-mono font-bold">Simulación Fila de Excel</p>
                </div>
              </div>

              <form onSubmit={handleAddNewProductDB} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-black text-[#1E40AF] uppercase tracking-wider mb-1 font-mono">
                    Código de Repuesto *
                  </label>
                  <input
                    type="text"
                    required
                    value={newProdCode}
                    onChange={e => setNewProdCode(e.target.value)}
                    placeholder="Ej: REP-109 / BUJ-04"
                    className="w-full text-xs h-11 px-3.5 bg-white border-2 border-[#1E40AF] rounded-none text-[#1E40AF] focus:ring-1 focus:ring-[#F9C21A] focus:outline-hidden uppercase font-mono font-bold"
                    id="modal-input-code"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black text-[#1E40AF] uppercase tracking-wider mb-1 font-mono">
                    Nombre o Descripción del Producto *
                  </label>
                  <input
                    type="text"
                    required
                    value={newProdName}
                    onChange={e => setNewProdName(e.target.value)}
                    placeholder="Ej: Balatas Traseras ABS"
                    className="w-full text-xs h-11 px-3.5 bg-white border-2 border-[#1E40AF] rounded-none text-[#1E40AF] focus:ring-1 focus:ring-[#F9C21A] focus:outline-hidden font-bold uppercase"
                    id="modal-input-name"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-black text-[#1E40AF] uppercase tracking-wider mb-1 font-mono">
                      Stock Inicial *
                    </label>
                    <input
                      type="number"
                      required
                      value={newProdStock}
                      onChange={e => setNewProdStock(e.target.value)}
                      placeholder="Stock"
                      min="0"
                      className="w-full text-xs h-11 px-3.5 bg-white border-2 border-[#1E40AF] rounded-none text-[#1E40AF] focus:ring-1 focus:ring-[#F9C21A] focus:outline-hidden font-mono font-bold"
                      id="modal-input-stock"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black text-[#1E40AF] uppercase tracking-wider mb-1 font-mono">
                      Costo Unitario ($) *
                    </label>
                    <input
                      type="number"
                      required
                      value={newProdPrecio}
                      onChange={e => setNewProdPrecio(e.target.value)}
                      placeholder="Precio"
                      min="0"
                      step="0.01"
                      className="w-full text-xs h-11 px-3.5 bg-white border-2 border-[#1E40AF] rounded-none text-[#1E40AF] focus:ring-1 focus:ring-[#F9C21A] focus:outline-hidden font-mono font-bold"
                      id="modal-input-price"
                    />
                  </div>
                </div>

                {/* Confirm Cancel actions */}
                <div className="pt-3 flex space-x-3 justify-end text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setShowAddProductModal(false)}
                    className="px-5 py-2.5 bg-[#E4E3E0] hover:bg-[#1E40AF]/15 text-[#1E40AF] border border-[#1E40AF] rounded-none transition-all uppercase cursor-pointer font-black"
                    id="btn-modal-cancel"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#1E40AF] hover:bg-[#F9C21A] text-[#E4E3E0] hover:text-[#1E40AF] border border-[#1E40AF] rounded-none transition-all uppercase cursor-pointer font-black"
                    id="btn-modal-submit"
                  >
                    Guardar Repuesto
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* GOOGLE SPREADSHEETS ADD VEHICLE UNIT POPUP MODAL */}
      <AnimatePresence>
        {showAddUnitModal && (
          <div className="fixed inset-0 z-50 bg-[#1E40AF]/85 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border-4 border-[#1E40AF] shadow-[12px_12px_0_0_#1E40AF] rounded-none p-6 max-w-sm w-full space-y-5 text-left text-[#1E40AF]"
              id="sheet-add-unit-modal"
            >
              <div className="flex justify-between items-center pb-2 border-b-2 border-[#1E40AF]">
                <div className="space-y-0.5">
                  <h4 className="font-black italic uppercase text-base text-[#1E40AF]">Agregar Unidad de Flota</h4>
                  <p className="text-[10px] text-[#1E40AF]/65 uppercase tracking-widest font-mono font-bold">Nueva Unidad Vehicular</p>
                </div>
              </div>

              <form onSubmit={handleAddNewUnitSubmit} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-black text-[#1E40AF] uppercase tracking-wider mb-1 font-mono">
                    Código / Placa de la Unidad *
                  </label>
                  <input
                    type="text"
                    required
                    value={newUnitCode}
                    onChange={e => setNewUnitCode(e.target.value)}
                    placeholder="Ej: FORD-350, TRACTO-11, etc."
                    className="w-full text-xs h-11 px-3.5 bg-white border-2 border-[#1E40AF] rounded-none text-[#1E40AF] focus:ring-1 focus:ring-[#F9C21A] focus:outline-hidden uppercase font-mono font-bold"
                    id="unit-modal-input-code"
                  />
                </div>

                <div className="pt-3 flex space-x-3 justify-end text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => { setShowAddUnitModal(false); setNewUnitCode(""); }}
                    className="px-5 py-2.5 bg-[#E4E3E0] hover:bg-[#1E40AF]/15 text-[#1E40AF] border border-[#1E40AF] rounded-none transition-all uppercase cursor-pointer font-black"
                    id="btn-unit-cancel"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#1E40AF] hover:bg-[#F9C21A] text-[#E4E3E0] hover:text-[#1E40AF] border border-[#1E40AF] rounded-none transition-all uppercase cursor-pointer font-black"
                    id="btn-unit-submit"
                  >
                    Agregar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
