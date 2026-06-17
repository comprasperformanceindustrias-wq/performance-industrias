import { InventarioItem, SolicitudItem, HistorialItem, EntradaItem } from "./types";

export const INVENTARIO_INICIAL: InventarioItem[] = [
  { codigo: "REP-101", producto: "Balatas Delanteras FR-45", stock: 15, precio: 35.00 },
  { codigo: "REP-102", producto: "Aceite de Motor Castrol 5W30 (1L)", stock: 48, precio: 12.50 },
  { codigo: "REP-103", producto: "Filtro de Aire Champion", stock: 12, precio: 18.00 },
  { codigo: "REP-104", producto: "Bujía Iridium Bosch (Set)", stock: 24, precio: 22.00 },
  { codigo: "REP-105", producto: "Llantas Michelin 205/55 R16", stock: 8, precio: 120.00 },
  { codigo: "REP-106", producto: "Líquido de Frenos DOT4 (500ml)", stock: 30, precio: 8.50 },
  { codigo: "REP-107", producto: "Amortiguador Delantero Monroe", stock: 6, precio: 75.00 },
  { codigo: "REP-108", producto: "Filtro de Aceite Fram", stock: 18, precio: 9.50 }
];

export const SOLICITUDES_INICIALES: SolicitudItem[] = [
  {
    id: "2", // row 2
    fecha: "2026-06-15 10:15:20",
    producto: "Aceite de Motor Castrol 5W30 (1L)",
    cantidad: 4,
    unidadFlota: "TRACTO-08",
    autorizadoPor: "Ing. Carlos Mendoza",
    estatus: "PENDIENTE"
  },
  {
    id: "3", // row 3
    fecha: "2026-06-15 11:42:10",
    producto: "Balatas Delanteras FR-45",
    cantidad: 2,
    unidadFlota: "FORD-350",
    autorizadoPor: "Mtro. Juan Martínez",
    estatus: "PENDIENTE"
  },
  {
    id: "4", // row 4
    fecha: "2026-06-15 12:05:00",
    producto: "Filtro de Aire Champion",
    cantidad: 1,
    unidadFlota: "FORD-350",
    autorizadoPor: "Mtro. Juan Martínez",
    estatus: "PENDIENTE"
  }
];

export const HISTORIAL_INICIAL: HistorialItem[] = [
  {
    fecha: "2026-06-14 09:30:15",
    codigo: "REP-108",
    producto: "Filtro de Aceite Fram",
    cantidad: 2,
    unidadFlota: "FORD-350",
    autorizadoPor: "Mtro. Juan Martínez",
    mesAnio: "06/2026",
    precioUnitario: 9.50,
    precioTotal: 19.00
  },
  {
    fecha: "2026-06-14 14:15:00",
    codigo: "REP-106",
    producto: "Líquido de Frenos DOT4 (500ml)",
    cantidad: 1,
    unidadFlota: "CHEVY-12",
    autorizadoPor: "Ing. Carlos Mendoza",
    mesAnio: "06/2026",
    precioUnitario: 8.50,
    precioTotal: 8.50
  },
  {
    fecha: "2026-06-13 16:50:33",
    codigo: "REP-104",
    producto: "Bujía Iridium Bosch (Set)",
    cantidad: 2,
    unidadFlota: "TRACTO-08",
    autorizadoPor: "Ing. Carlos Mendoza",
    mesAnio: "06/2026",
    precioUnitario: 22.00,
    precioTotal: 44.00
  }
];

export const ENTRADAS_INICIALES: EntradaItem[] = [
  {
    id: "2",
    fecha: "2026-06-12 10:00:00",
    producto: "Aceite de Motor Castrol 5W30 (1L)",
    cantidad: 20,
    precioUnitario: 12.50,
    proveedor: "Distribuidora Castro S.A.",
    recibidoPor: "Eduardo López"
  },
  {
    id: "3",
    fecha: "2026-06-11 15:30:00",
    producto: "Balatas Delanteras FR-45",
    cantidad: 10,
    precioUnitario: 35.00,
    proveedor: "Repuestos Industriales del Norte",
    recibidoPor: "Eduardo López"
  }
];


export const CODIGO_GS_CONTENT = `/**
 * Servidor de la Aplicación Web de Performance Industrias.
 * Desarrollado con Google Apps Script.
 */

// Deja vacío si el script está vinculado nativamente al Google Sheet.
// De lo contrario, pon el ID de tu hoja entre comillas: "ID_DE_TU_HOJA"
const SPREADSHEET_ID = ""; 

function getSpreadsheet() {
  if (SPREADSHEET_ID && SPREADSHEET_ID !== "") {
    return SpreadsheetApp.openById(SPREADSHEET_ID);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

/**
 * Sirve la interfaz web HTML al acceder a la dirección URL de la Aplicación Web.
 */
function doGet() {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Performance Industrias')
    .setFaviconUrl('https://www.gstatic.com/images/branding/product/1x/sheets_2020q4_48dp.png')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Carga la lista de nombres de productos disponibles en "Inventario" (para el select dropdown).
 */
function obtenerProductos() {
  try {
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName("Inventario");
    if (!sheet) throw new Error("No se encontró la pestaña 'Inventario'");
    
    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) return []; // Solo cabecera o vacía
    
    const productos = [];
    // La columna 1 (segunda columna) es 'Producto'
    for (let i = 1; i < values.length; i++) {
      const prod = values[i][1];
      if (prod && productos.indexOf(prod) === -1) {
        productos.push(prod);
      }
    }
    return productos.sort();
  } catch (error) {
    throw new Error("Error al obtener productos: " + error.message);
  }
}

/**
 * Obtiene la lista unificada de todas las unidades de flota registradas en la pestaña "Unidades de Flota",
 * mezclándola con los valores por defecto si la base de datos está vacía.
 */
function obtenerUnidadesDeFlota() {
  try {
    var ss = getSpreadsheet();
    var unidadesSet = {};
    var defaults = ["FORD-350", "CHEVY-12", "TRACTO-08"];
    
    // 1. Intentar cargar del tab dedicado "Unidades de Flota"
    var sheetUnidades = ss.getSheetByName("Unidades de Flota");
    if (!sheetUnidades) {
      // Si no existe la pestaña, intentamos crearla con los valores por defecto
      try {
        sheetUnidades = ss.insertSheet("Unidades de Flota");
        sheetUnidades.appendRow(["Unidad de Flota"]);
        for (var d = 0; d < defaults.length; d++) {
          sheetUnidades.appendRow([defaults[d]]);
        }
      } catch (e) {
        // Ignorar si falla por falta de permisos o modo de solo lectura
      }
    }
    
    // Leer del tab si existe
    if (sheetUnidades) {
      var valuesUnidades = sheetUnidades.getDataRange().getValues();
      if (valuesUnidades.length > 1) {
        for (var u = 1; u < valuesUnidades.length; u++) {
          var un = String(valuesUnidades[u][0]).trim().toUpperCase();
          if (un && un !== "UNIDAD DE FLOTA" && un !== "UNIDAD") {
            unidadesSet[un] = true;
          }
        }
      }
    }
    
    // Si la lista sigue vacía por cualquier motivo, cargar los valores por defecto
    if (Object.keys(unidadesSet).length === 0) {
      for (var i = 0; i < defaults.length; i++) {
        unidadesSet[defaults[i].toUpperCase()] = true;
      }
    }
    
    // 2. Adicionalmente, escaneamos "Panel Almacen" y "Historial de Salidas" para no perder unidades retroactivas
    var sheetAlmacen = ss.getSheetByName("Panel Almacen");
    if (sheetAlmacen) {
      var values = sheetAlmacen.getDataRange().getValues();
      if (values.length > 1) {
        var headers = values[0].map(function(h) { return String(h).trim().toLowerCase(); });
        var colUnidad = findVehicleColumn(headers, 3);
        for (var j = 1; j < values.length; j++) {
          var val = String(values[j][colUnidad] || "").trim().toUpperCase();
          if (val && val !== "UNIDAD_FLOTA" && val !== "UNIDAD/FLOTA" && val !== "UNIDAD DE FLOTA") {
            unidadesSet[val] = true;
          }
        }
      }
    }
    
    var sheetHistorial = ss.getSheetByName("Historial de Salidas");
    if (sheetHistorial) {
      var valuesHist = sheetHistorial.getDataRange().getValues();
      if (valuesHist.length > 1) {
        var headersHist = valuesHist[0].map(function(h) { return String(h).trim().toLowerCase(); });
        var colUnidadHist = findVehicleColumn(headersHist, 4);
        for (var k = 1; k < valuesHist.length; k++) {
          var valHist = String(valuesHist[k][colUnidadHist] || "").trim().toUpperCase();
          if (valHist && valHist !== "UNIDAD_FLOTA" && valHist !== "UNIDAD/FLOTA" && valHist !== "UNIDAD DE FLOTA") {
            unidadesSet[valHist] = true;
          }
        }
      }
    }
    
    var listaUnidades = Object.keys(unidadesSet);
    return listaUnidades.sort();
  } catch (error) {
    return ["FORD-350", "CHEVY-12", "TRACTO-08"];
  }
}

/**
 * Guarda una nueva unidad vehicular en la pestaña "Unidades de Flota" de la base de datos de Google Sheets.
 */
function registrarNuevaUnidadFlota(unidad) {
  if (!unidad) return { exito: false, mensaje: "El código de unidad está vacío." };
  var cleanUnit = String(unidad).trim().toUpperCase();
  if (!cleanUnit) return { exito: false, mensaje: "El código de unidad es inválido." };
  
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000); // Bloquear para prevenir concurrencias
    var ss = getSpreadsheet();
    var sheet = ss.getSheetByName("Unidades de Flota");
    
    // Si no existe, crear la pestaña y colocar cabeceras
    if (!sheet) {
      sheet = ss.insertSheet("Unidades de Flota");
      sheet.appendRow(["Unidad de Flota"]);
    }
    
    // Evitar duplicados en el listado de la pestaña
    var values = sheet.getDataRange().getValues();
    var yaExiste = false;
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0]).trim().toUpperCase() === cleanUnit) {
        yaExiste = true;
        break;
      }
    }
    
    if (!yaExiste) {
      sheet.appendRow([cleanUnit]);
      return { exito: true, mensaje: "Unidad '" + cleanUnit + "' guardada con éxito en Google Sheets." };
    } else {
      return { exito: true, mensaje: "La unidad '" + cleanUnit + "' ya estaba registrada." };
    }
  } catch (error) {
    return { exito: false, mensaje: "Fallo al registrar en Google Sheets: " + error.message };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Registra una nueva solicitud en la pestaña "Panel Almacen" con estatus "PENDIENTE".
 */
function registrarSolicitud(datos) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000); // Esperar hasta 10 segundos para evitar colisiones
    
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName("Panel Almacen");
    if (!sheet) throw new Error("No se encontró la pestaña 'Panel Almacen'");
    
    // Formato de fecha actual local
    const fechaActualStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");
    
    // Si contiene múltiples items, los procesamos uno por uno en la misma transacción
    if (datos.items && Array.isArray(datos.items) && datos.items.length > 0) {
      for (var i = 0; i < datos.items.length; i++) {
        var item = datos.items[i];
        sheet.appendRow([
          fechaActualStr,
          item.producto,
          Number(item.cantidad),
          datos.unidadFlota,
          datos.autorizadoPor,
          "PENDIENTE"
        ]);
      }
    } else {
      // Panel Almacen: [Fecha, Producto, Cantidad, Unidad_Flota, Autorizado_Por, Estatus]
      sheet.appendRow([
        fechaActualStr,
        datos.producto,
        Number(datos.cantidad),
        datos.unidadFlota,
        datos.autorizadoPor,
        "PENDIENTE"
      ]);
    }
    
    return { exito: true, mensaje: "Solicitud(es) registrada(s) con éxito" };
  } catch (error) {
    return { exito: false, mensaje: "Error al registrar solicitud: " + error.message };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Retorna la lista de solicitudes con estatus "PENDIENTE" en el "Panel Almacen".
 */
function obtenerSolicitudesPendientes() {
  try {
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName("Panel Almacen");
    if (!sheet) throw new Error("No se encontró la pestaña 'Panel Almacen'");
    
    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) return [];
    
    const pendientes = [];
    // Columnas: [Fecha, Producto, Cantidad, Unidad_Flota, Autorizado_Por, Estatus]
    for (let i = 1; i < values.length; i++) {
      const estatus = values[i][5];
      if (estatus === "PENDIENTE") {
        pendientes.push({
          fila: i + 1, // Número de fila real para despachar
          fecha: values[i][0] instanceof Date ? Utilities.formatDate(values[i][0], Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss") : values[i][0],
          producto: values[i][1],
          cantidad: Number(values[i][2]),
          unidadFlota: values[i][3],
          autorizadoPor: values[i][4],
          estatus: estatus
        });
      }
    }
    return pendientes;
  } catch (error) {
    throw new Error("Error al obtener solicitudes pendientes: " + error.message);
  }
}

/**
 * Procesa la entrega del producto:
 * 1. Verifica stock actual en 'Inventario' y obtiene su código único.
 * 2. Resta la cantidad del inventario si hay stock suficiente.
 * 3. Registra una fila en 'Historial de Salidas'.
 * 4. Cambia el estatus en 'Panel Almacen' a 'ENTREGADO'.
 */
function entregarPedido(numeroFila) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000); // 15 segundos máximo en concurrencia
    
    const ss = getSpreadsheet();
    
    // 1. Obtener la solicitud desde Panel Almacen
    const sheetPanel = ss.getSheetByName("Panel Almacen");
    if (!sheetPanel) throw new Error("No se encontró la pestaña 'Panel Almacen'");
    
    const controlFila = Number(numeroFila);
    const rowRange = sheetPanel.getRange(controlFila, 1, 1, 6);
    const rowValues = rowRange.getValues()[0];
    
    const producto = rowValues[1];
    const cantidad = Number(rowValues[2]);
    const unidadFlota = rowValues[3];
    const autorizadoPor = rowValues[4];
    const estatus = rowValues[5];
    
    if (estatus !== "PENDIENTE") {
      throw new Error("Esta solicitud ya no se encuentra PENDIENTE.");
    }
    
    // 2. Buscar el producto en Inventario para validar Stock, Código y Precio
    const sheetInventario = ss.getSheetByName("Inventario");
    if (!sheetInventario) throw new Error("No se encontró la pestaña 'Inventario'");
    
    const invValues = sheetInventario.getDataRange().getValues();
    let filaInventario = -1;
    let codigo = "";
    let stockActual = 0;
    let precioUnitario = 0;
    
    // Inventario: [Código, Producto, Stock Actual, Precio Unitario ($)]
    for (let j = 1; j < invValues.length; j++) {
      if (invValues[j][1] === producto) {
        filaInventario = j + 1;
        codigo = invValues[j][0];
        stockActual = Number(invValues[j][2]);
        precioUnitario = Number(invValues[j][3] || 0);
        break;
      }
    }
    
    if (filaInventario === -1) {
      throw new Error("El producto '" + producto + "' no está registrado en el Inventario.");
    }
    
    if (stockActual < cantidad) {
      throw new Error("Stock insuficiente para '" + producto + "'. Stock actual: " + stockActual + ", Solicitado: " + cantidad);
    }
    
    // 3. Modificar Stock en Inventario (Resta la cantidad)
    const nuevoStock = stockActual - cantidad;
    sheetInventario.getRange(filaInventario, 3).setValue(nuevoStock);
    
    // 4. Agregar al Historial de Salidas con Costos Integrados
    const sheetHistorial = ss.getSheetByName("Historial de Salidas");
    if (!sheetHistorial) throw new Error("No se encontró la pestaña 'Historial de Salidas'");
    
    const fechaActual = new Date();
    const fechaHistStr = Utilities.formatDate(fechaActual, Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");
    
    // Formato de mes y año actual MM/AAAA
    const mes = String(fechaActual.getMonth() + 1).padStart(2, '0');
    const anio = fechaActual.getFullYear();
    const mesAnioStr = mes + "/" + anio;
    const precioTotal = cantidad * precioUnitario;
    
    // Historial: [Fecha, Código, Producto, Cantidad, Unidad_Flota, Autorizado_Por, Mes_Anio, Precio_Unit, Precio_Total]
    sheetHistorial.appendRow([
      fechaHistStr,
      codigo,
      producto,
      cantidad,
      unidadFlota,
      autorizadoPor,
      mesAnioStr,
      precioUnitario,
      precioTotal
    ]);
    
    // 5. Actualizar el estatus en Panel Almacen a ENTREGADO
    sheetPanel.getRange(controlFila, 6).setValue("ENTREGADO");
    
    return { 
      exito: true, 
      mensaje: "Pedido entregado con éxito. Se actualizó el Stock a " + nuevoStock + " unidades y se calculó el costo total por $" + precioTotal.toFixed(2)
    };
    
  } catch (error) {
    return { exito: false, mensaje: error.message };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Registra un reabastecimiento / entrada de material y actualiza el inventario en Google Sheets.
 */
function registrarEntrada(datos) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const ss = getSpreadsheet();
    
    const producto = datos.producto;
    const cantidad = Number(datos.cantidad);
    const precioUnitario = Number(datos.precioUnitario);
    const proveedor = datos.proveedor || "Proveedor General";
    const recibidoPor = datos.recibidoPor;
    
    if (!producto || isNaN(cantidad) || cantidad <= 0 || isNaN(precioUnitario) || precioUnitario < 0) {
      throw new Error("Datos de entrada inválidos o incompletos.");
    }
    
    // 1. Grabar en Entradas de Almacen
    const sheetEntradas = ss.getSheetByName("Entradas de Almacen");
    if (!sheetEntradas) throw new Error("No se encontró la pestaña 'Entradas de Almacen'");
    
    const fechaActualStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");
    
    // Columnas de Entradas: [Fecha, Producto, Cantidad, Precio Unitario, Proveedor, Recibido Por]
    sheetEntradas.appendRow([
      fechaActualStr,
      producto,
      cantidad,
      precioUnitario,
      proveedor,
      recibidoPor
    ]);
    
    // 2. Incrementar Stock y actualizar Precio Unitario en "Inventario"
    const sheetInventario = ss.getSheetByName("Inventario");
    if (!sheetInventario) throw new Error("No se encontró la pestaña 'Inventario'");
    
    const invValues = sheetInventario.getDataRange().getValues();
    let filaInventario = -1;
    let stockActual = 0;
    
    for (let j = 1; j < invValues.length; j++) {
      if (invValues[j][1] === producto) {
        filaInventario = j + 1;
        stockActual = Number(invValues[j][2] || 0);
        break;
      }
    }
    
    if (filaInventario !== -1) {
      sheetInventario.getRange(filaInventario, 3).setValue(stockActual + cantidad);
      sheetInventario.getRange(filaInventario, 4).setValue(precioUnitario); // Columna 4 para el Precio
    } else {
      // Si el producto no existiera, se da de alta con un código automático
      const nuevoCodigo = "REP-" + (invValues.length + 100);
      sheetInventario.appendRow([nuevoCodigo, producto, cantidad, precioUnitario]);
    }
    
    return { exito: true, mensaje: "Entrada de Almacén guardada y stock/precio actualizados con éxito." };
  } catch (error) {
    return { exito: false, mensaje: "Error al cargar entrada: " + error.message };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Busca de forma flexible el índice de una columna comparando con un conjunto de palabras clave.
 */
function findColumnIndex(headers, possibleNames, defaultIndex) {
  for (var c = 0; c < headers.length; c++) {
    var h = String(headers[c]).trim().toLowerCase();
    for (var p = 0; p < possibleNames.length; p++) {
      var possible = possibleNames[p].toLowerCase();
      if (h === possible || h.indexOf(possible) !== -1 || possible.indexOf(h) !== -1) {
        return c;
      }
    }
  }
  return defaultIndex;
}

/**
 * Busca de forma extremadamente robusta e inteligente la columna que representa
 * la unidad de flota o vehiculo, previniendo falsos positivos de columnas como "Unidad de Medida" / "Unidad".
 */
function findVehicleColumn(headers, defaultIndex) {
  var normHeaders = headers.map(function(h) { 
    return String(h || "").toString().toLowerCase().trim(); 
  });
  
  // 1. Prioridad 1: Coincidencia exacta con términos inequívocos de vehículos/flota/máquinas
  var exactVehicleTerms = [
    "maquina / unidad", "maquina/unidad", "maquina", "unidad o maquina", "unidad/maquina",
    "unidad_flota", "unidad de flota", "unidad flota", "unidad/flota", 
    "unidadflota", "vehiculo", "vehículo", "flota", "placa", "placas", 
    "economico", "económico", "carro", "unidad anterior", "unidades de flota", 
    "unidad de transporte", "unidad asignada", "vehiculo asignado", "unidad_vehiculo",
    "unidad vehicular", "unidad-flota"
  ];
  for (var i = 0; i < normHeaders.length; i++) {
    if (exactVehicleTerms.indexOf(normHeaders[i]) !== -1) {
      return i;
    }
  }
  
  // 2. Prioridad 2: COINCIDENCIA PARCIAL con términos fuertes de vehículo (evita "unidad" general)
  var partialVehicleKeywords = ["flota", "vehic", "placa", "economi", "carro", "transporte"];
  for (var i = 0; i < normHeaders.length; i++) {
    var h = normHeaders[i];
    for (var k = 0; k < partialVehicleKeywords.length; k++) {
      if (h.indexOf(partialVehicleKeywords[k]) !== -1) {
        return i;
      }
    }
  }
  
  // 3. Prioridad 3: Contiene "unidad", pero NO contiene términos de unidad de medida
  for (var i = 0; i < normHeaders.length; i++) {
    var h = normHeaders[i];
    if (h.indexOf("unidad") !== -1) {
      var isUnitOfMeasure = h.indexOf("medida") !== -1 || 
                             h.indexOf("um") !== -1 || 
                             h.indexOf("u.m") !== -1 || 
                             h.indexOf("presenta") !== -1 || 
                             h.indexOf("cant") !== -1 || 
                             h.indexOf("paq") !== -1 ||
                             h.indexOf("emb") !== -1 ||
                             h.indexOf("tipo") !== -1;
      if (!isUnitOfMeasure) {
        return i;
      }
    }
  }
  
  // 4. Prioridad 4: Si no hay mejor opción, buscar el índice exacto de "unidad"
  var idxUnidad = normHeaders.indexOf("unidad");
  if (idxUnidad !== -1) {
    return idxUnidad;
  }
  
  // 5. Fallback por defecto pasado por parámetro
  return defaultIndex !== undefined ? defaultIndex : 4;
}

/**
 * Normaliza los identificadores de unidades de flota de forma extremadamente robusta.
 * Quita prefijos comunes (unidad, u, und, nro, num, no, equipo) y remueve caracteres no-alfanuméricos
 * para tolerar variaciones tipo "FORD-350" vs "FORD 350" vs "FORD350", "U.14" vs "U-14" vs "14".
 */
function normalizeUnidad(val) {
  if (!val) return "";
  var clean = String(val).trim().toLowerCase();
  clean = clean.replace(/^(unidad|unid|und|u|vehículo|vehiculo|equipo|no|num|n°|nro|n)[. - _]*/g, "");
  clean = clean.replace(/[^a-z0-9]/g, "");
  return clean.trim();
}

/**
 * Consulta el historial de salidas para una unidad de flota.
 */
function consultarHistorialUnidad(unidadFlota) {
  try {
    const ss = getSpreadsheet();
    // Soporta tanto "Historial De Salidas" como "Historial de Salidas"
    const sheet = ss.getSheetByName("Historial De Salidas") || ss.getSheetByName("Historial de Salidas");
    if (!sheet) {
      return {
        historial: [],
        pendientesCount: 0,
        error: true,
        mensaje: "No se encontró la pestaña 'Historial De Salidas'"
      };
    }
    
    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) {
      return {
        historial: [],
        pendientesCount: 0
      };
    }
    
    // Normalizar cabeceras a minúsculas, quitándole espacios en blanco
    const headers = values[0].map(function(h) { 
      return String(h || "").toString().toLowerCase().trim(); 
    });
    
    // 1. BÚSQUEDA DINÁMICA POR NOMBRE DE COLUMNA (Evita error de índices de forma extremadamente robusta):
    let colUnidad = findVehicleColumn(headers, 4);
    
    // Buscar los índices de las demás columnas de manera flexible
    const colFecha = findColumnIndex(headers, ["fecha", "date", "timestamp", "día", "dia", "registro"], 0);
    const colCodigo = findColumnIndex(headers, ["código", "codigo", "id", "cod", "cód", "parte", "referencia"], 1);
    const colProducto = findColumnIndex(headers, ["producto", "repuesto", "material", "artículo", "articulo", "descripción", "descripcion", "item"], 2);
    const colCantidad = findColumnIndex(headers, ["cantidad", "cant", "piezas", "qty"], 3);
    const colAutorizado = findColumnIndex(headers, ["autorizado_por", "autorizado por", "autorizado", "aprobó", "aprobo", "firma"], 5);
    const colMesAnio = findColumnIndex(headers, ["mes_anio", "mes/año", "mes-año", "mes", "período", "periodo"], 6);
    const colPrecioUnit = findColumnIndex(headers, ["precio_unit", "precio unitario", "precio_unitario", "precio u", "p. unit", "p. u"], 7);
    const colPrecioTotal = findColumnIndex(headers, ["precio_total", "precio total", "total", "importe", "monto", "p. total"], 8);

    // 2. TOLERANCIA ABSOLUTA EN TEXTO (Coincidencia parcial e inteligente):
    const busqueda = String(unidadFlota || "").toString().toLowerCase().trim();
    const busquedaNorm = normalizeUnidad(unidadFlota); // Normalización inteligente para guiones y espacios
    
    // Generar variaciones de búsqueda para admitir números de un dígito completados con "0" (ej: "1" busca "1" y "01")
    const variacionesBusqueda = [busqueda];
    if (/^\d$/.test(busqueda)) {
      variacionesBusqueda.push("0" + busqueda);
    }
    if (/^0\d$/.test(busqueda)) {
      variacionesBusqueda.push(busqueda.substring(1));
    }
    
    const historial = [];
    
    for (let i = 1; i < values.length; i++) {
      if (colUnidad >= values[i].length) continue;
      
      const dbValRaw = values[i][colUnidad];
      const dbValStr = String(dbValRaw || "").toString().toLowerCase().trim();
      const dbValNorm = normalizeUnidad(dbValRaw);
      
      // Comprobar coincidencia parcial inteligente
      let matches = false;
      for (let v = 0; v < variacionesBusqueda.length; v++) {
        const term = variacionesBusqueda[v];
        if (term !== "" && (dbValStr.indexOf(term) !== -1 || dbValNorm.indexOf(term) !== -1)) {
          matches = true;
          break;
        }
      }
      
      if (matches) {
        let fechaFormatted = "";
        try {
          if (values[i][colFecha] instanceof Date) {
            fechaFormatted = Utilities.formatDate(values[i][colFecha], Session.getScriptTimeZone() || "GMT-6", "yyyy-MM-dd HH:mm:ss");
          } else {
            fechaFormatted = String(values[i][colFecha] || "");
          }
        } catch(e) {
          fechaFormatted = String(values[i][colFecha] || "");
        }

        historial.push({
          fecha: fechaFormatted,
          codigo: values[i][colCodigo] || "",
          producto: values[i][colProducto] || "",
          cantidad: Number(values[i][colCantidad] || 0),
          autorizadoPor: values[i][colAutorizado] || "",
          mesAnio: values[i][colMesAnio] || "",
          precioUnitario: Number(values[i][colPrecioUnit] || 0),
          precioTotal: Number(values[i][colPrecioTotal] || 0)
        });
      }
    }
    
    // Cuenta pendientes en Panel de Almacen con la misma lógica dinámica e inteligente de coincidencia
    let pendientesCount = 0;
    const sheetPanel = ss.getSheetByName("Panel Almacen") || ss.getSheetByName("Panel Almacén");
    if (sheetPanel) {
      const panelValues = sheetPanel.getDataRange().getValues();
      if (panelValues.length > 0) {
        const panelHeaders = panelValues[0].map(function(h) { 
          return String(h || "").toString().toLowerCase().trim(); 
        });
        
        let pColUnidad = findVehicleColumn(panelHeaders, 3);
        const pColEstatus = findColumnIndex(panelHeaders, ["estatus", "estado", "status"], 5);
        
        for (let k = 1; k < panelValues.length; k++) {
          if (pColUnidad >= panelValues[k].length) continue;
          
          const dbPanelValRaw = panelValues[k][pColUnidad];
          const dbPanelLower = String(dbPanelValRaw || "").toString().toLowerCase().trim();
          const dbPanelNorm = normalizeUnidad(dbPanelValRaw);
          
          const estatusVal = pColEstatus < panelValues[k].length ? panelValues[k][pColEstatus] : "";
          const estatus = String(estatusVal || "").trim().toUpperCase();
          
          let matchesPanel = false;
          for (let v = 0; v < variacionesBusqueda.length; v++) {
            const term = variacionesBusqueda[v];
            if (term !== "" && (dbPanelLower.indexOf(term) !== -1 || dbPanelNorm.indexOf(term) !== -1)) {
              matchesPanel = true;
              break;
            }
          }
          
          if (matchesPanel && estatus === "PENDIENTE") {
            pendientesCount++;
          }
        }
      }
    }
    
    console.log("=== REGISTRO DE CONSULTA (consultarHistorialUnidad) ===");
    console.log("Unidad Consultada por el Frontend: " + unidadFlota);
    console.log("Búsquedas intentadas: " + JSON.stringify(variacionesBusqueda) + ", normalizada: '" + busquedaNorm + "'");
    console.log("Columna Unidad elegida: Índice [" + colUnidad + "] (Nombre en cabecera: '" + (values[0][colUnidad] || "N/A") + "')");
    console.log("Registros de salidas encontrados en el rango total: " + historial.length);
    console.log("Pendientes en Panel Almacen: " + pendientesCount);
    console.log("=======================================================");
    
    return {
      historial: (historial && historial.length > 0) ? historial : [],
      pendientesCount: pendientesCount
    };
      pendientesCount: pendientesCount
    };
  } catch (e) {
    Logger.log(e.toString());
    throw new Error("Error en servidor: " + e.message);
  }
}

/**
 * Retorna las últimas 15 entradas registradas en la pestaña "Entradas de Almacen".
 */
function obtenerEntradasRecientes() {
  try {
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName("Entradas de Almacen");
    if (!sheet) return [];
    
    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) return [];
    
    const entradas = [];
    const inicio = Math.max(1, values.length - 15);
    for (let i = values.length - 1; i >= inicio; i--) {
      entradas.push({
        fecha: values[i][0] instanceof Date ? Utilities.formatDate(values[i][0], Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss") : values[i][0],
        producto: values[i][1],
        cantidad: Number(values[i][2]),
        precioUnitario: Number(values[i][3] || 0),
        proveedor: values[i][4] || "Proveedor General",
        recibidoPor: values[i][5] || ""
      });
    }
    return entradas;
  } catch (error) {
    throw new Error("Error al obtener entradas recientes: " + error.message);
  }
}`;

export const INDEX_HTML_CONTENT = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Almacén - Performance Industrias</title>
  <!-- Tailwind CSS -->
  <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
  <!-- Google Fonts -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
  <!-- SweetAlert2 -->
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/sweetalert2@11/dist/sweetalert2.min.css">
  <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
  <!-- jsPDF -->
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js"></script>
  <style>
    body {
      font-family: 'Inter', sans-serif;
    }
    .font-mono-custom {
      font-family: 'JetBrains Mono', monospace;
    }
  </style>
</head>
<body class="bg-gray-50 text-gray-800 min-h-screen flex flex-col">

  <!-- Cabecera / Barra de Navegación -->
  <header class="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-xs">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex justify-between items-center h-16">
        <div class="flex items-center space-x-3">
          <div class="bg-blue-600 text-white p-2.5 rounded-lg flex items-center justify-center shadow-md">
            <svg class="w-5 h-5 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
            </svg>
          </div>
          <div>
            <h1 class="text-lg font-bold text-gray-900 tracking-tight leading-none">Performance Industrias</h1>
            <span class="text-xs text-blue-600 font-semibold tracking-wider uppercase">Portal de Almacén</span>
          </div>
        </div>
        
        <!-- Botones de Navegación (Escritorio) -->
        <nav class="hidden md:flex space-x-1">
          <button id="btn-tab-solicitud" onclick="switchTab('tab-solicitud')" class="px-4 py-2 text-sm font-medium rounded-lg text-blue-700 bg-blue-50 transition-colors cursor-pointer">
            Solicitar Repuesto
          </button>
          <button id="btn-tab-entrada" onclick="switchTab('tab-entrada')" class="px-4 py-2 text-sm font-medium rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer">
            Entrada de Material
          </button>
          <button id="btn-tab-almacen" onclick="switchTab('tab-almacen')" class="px-4 py-2 text-sm font-medium rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer relative">
            Panel Almacenista 
            <span id="badge-pendientes" class="ml-1.5 px-2 py-0.5 bg-amber-500 text-white rounded-full text-xs font-bold select-none hidden">0</span>
          </button>
          <button id="btn-tab-historial" onclick="switchTab('tab-historial')" class="px-4 py-2 text-sm font-medium rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer">
            Historial por Vehículo
          </button>
        </nav>
      </div>
    </div>
  </header>

  <!-- Botones de Navegación (Móviles) -->
  <div class="md:hidden bg-white border-b border-gray-200">
    <div class="grid grid-cols-4 text-center">
      <button id="m-btn-tab-solicitud" onclick="switchTab('tab-solicitud')" class="py-3 text-[10px] font-bold border-b-2 border-blue-600 text-blue-600 transition-all">
        Solicitud
      </button>
      <button id="m-btn-tab-entrada" onclick="switchTab('tab-entrada')" class="py-3 text-[10px] font-bold border-b-2 border-transparent text-gray-500 transition-all">
        Entrada
      </button>
      <button id="m-btn-tab-almacen" onclick="switchTab('tab-almacen')" class="py-3 text-[10px] font-bold border-b-2 border-transparent text-gray-500 transition-all relative">
        Almacén 
        <span id="m-badge-pendientes" class="absolute top-1.5 right-1 px-1.5 py-0.5 bg-amber-500 text-white rounded-full text-[8px] font-bold hidden">0</span>
      </button>
      <button id="m-btn-tab-historial" onclick="switchTab('tab-historial')" class="py-3 text-[10px] font-bold border-b-2 border-transparent text-gray-500 transition-all">
        Historial
      </button>
    </div>
  </div>

  <!-- Loading State Overlay / Pantalla de carga integrada -->
  <div id="global-loader" class="fixed inset-0 bg-gray-900/40 backdrop-blur-xs flex flex-col justify-center items-center z-50 transition-opacity duration-200 opacity-0 pointer-events-none">
    <div class="bg-white p-6 rounded-2xl shadow-xl flex flex-col items-center space-y-4 max-w-xs text-center border border-gray-100">
      <div class="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent"></div>
      <div>
        <p id="loader-message" class="text-sm font-semibold text-gray-800">Cargando datos de Google Sheets...</p>
        <p class="text-xs text-gray-400 mt-1">Por favor espera un momento</p>
      </div>
    </div>
  </div>

  <!-- Espacio de Contenido Principal -->
  <main class="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">

    <!-- VISTA 1: FORMULARIO DE SOLICITUD (Uso del personal del taller) -->
    <div id="tab-solicitud" class="tab-content transition-all duration-300">
      <div class="max-w-xl mx-auto">
        <div class="bg-white shadow-sm rounded-2xl border border-gray-200 overflow-hidden">
          <div class="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-5">
            <h2 class="text-lg font-bold text-white">Nueva Solicitud de Repuesto</h2>
            <p class="text-xs text-blue-100 mt-1">Ingresa el pedido. Los despachadores darán salida en cuanto se apruebe.</p>
          </div>
          
          <form id="form-solicitud" onsubmit="enviarSolicitudForm(event)" class="p-6 space-y-5">
            <!-- Selector de Repuestos a la Lista -->
            <div class="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
              <span class="text-xs font-bold text-blue-800 uppercase tracking-wider block">Repuestos a incluir:</span>
              <div>
                <label class="block text-xs font-semibold text-gray-600 mb-1">Producto / Repuesto</label>
                <select id="sol-producto" class="w-full h-10 px-3 border border-gray-300 rounded-lg text-gray-900 bg-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all">
                  <option value="" disabled selected>-- Elige un producto --</option>
                </select>
              </div>
              <div class="flex gap-3 items-end">
                <div class="flex-1">
                  <label class="block text-xs font-semibold text-gray-600 mb-1">Cantidad</label>
                  <input id="sol-cantidad" type="number" min="1" step="1" placeholder="Pzs" class="w-full h-10 px-3 border border-gray-300 rounded-lg text-gray-900 bg-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all" />
                </div>
                <button type="button" onclick="agregarItemListaHTML()" class="h-10 px-4 bg-blue-500 hover:bg-blue-600 text-white font-semibold text-xs rounded-lg transition-all active:scale-95 flex items-center justify-center gap-1 cursor-pointer">
                  <span>+ Agregar repuesto</span>
                </button>
              </div>
            </div>

            <!-- Tabla/Lista de Repuestos Agregados -->
            <div id="html-lista-container" class="hidden border border-gray-200 rounded-xl overflow-hidden bg-white">
              <div class="bg-gray-100 px-3 py-2 border-b border-gray-200 flex justify-between items-center">
                <span class="text-[10px] font-black text-gray-600 uppercase tracking-widest">Repuestos de esta Solicitud</span>
                <button type="button" onclick="limpiarListaHTML()" class="text-[10px] text-red-500 hover:underline font-bold uppercase cursor-pointer">Vaciar</button>
              </div>
              <table class="w-full text-xs">
                <thead class="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th class="px-3 py-1.5 text-left font-semibold">Repuesto</th>
                    <th class="px-3 py-1.5 text-center font-semibold w-24">Cant.</th>
                    <th class="px-3 py-1.5 text-right font-semibold w-12"></th>
                  </tr>
                </thead>
                <tbody id="html-lista-cuerpo" class="divide-y divide-gray-100">
                </tbody>
              </table>
            </div>

            <!-- Identificación del Vehículo y Supervisor -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label for="sol-unidad" class="block text-sm font-semibold text-gray-700 mb-1.5">Unidad / Vehículo de Flota *</label>
                <div class="flex gap-2">
                  <select id="sol-unidad" required class="flex-1 h-11 px-3 border border-gray-300 rounded-lg text-gray-900 bg-white shadow-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm transition-all uppercase font-semibold">
                    <option value="" disabled selected>-- Elige una unidad --</option>
                  </select>
                  <button type="button" onclick="agregarNuevaUnidadSimulada()" class="h-11 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95" title="Agregar Nueva Unidad">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
                  </button>
                </div>
              </div>
              <div>
                <label for="sol-autorizado" class="block text-sm font-semibold text-gray-700 mb-1.5">Autorizado Por *</label>
                <input id="sol-autorizado" type="text" required placeholder="Supervisor" class="w-full h-11 px-3.5 border border-gray-300 rounded-lg text-gray-900 bg-white shadow-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm transition-all" />
              </div>
            </div>

            <!-- Botón Enviar -->
            <div class="pt-2">
              <button type="submit" class="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl shadow-md transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center space-x-2">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
                <span>Enviar Solicitud</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- VISTA 1.5: FORMULARIO DE ENTRADA (Reabastecimiento de repuestos) -->
    <div id="tab-entrada" class="tab-content hidden transition-all duration-300">
      <div class="max-w-4xl mx-auto space-y-6">
        <div class="bg-white shadow-sm rounded-2xl border border-gray-200 overflow-hidden max-w-xl mx-auto">
          <div class="bg-gradient-to-r from-teal-600 to-emerald-600 px-6 py-5">
            <h2 class="text-lg font-bold text-white">Nueva Entrada de Almacén</h2>
            <p class="text-xs text-teal-100 mt-1">Registra la compra o ingreso de material. Esto incrementará automáticamente el stock y actualizará el precio unitario del producto.</p>
          </div>
          
          <form id="form-entrada" onsubmit="enviarEntradaForm(event)" class="p-6 space-y-5">
            <!-- Producto Select -->
            <div>
              <label for="ent-producto" class="block text-sm font-semibold text-gray-700 mb-1.5">Producto / Repuesto *</label>
              <select id="ent-producto" required class="w-full h-11 px-3.5 border border-gray-300 rounded-lg text-gray-900 bg-white shadow-xs focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-all">
                <option value="" disabled selected>-- Elige un producto --</option>
              </select>
            </div>

            <!-- Cantidad y precio u. -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label for="ent-cantidad" class="block text-sm font-semibold text-gray-700 mb-1.5">Cantidad *</label>
                <input id="ent-cantidad" type="number" min="1" step="1" required placeholder="Cantidad de piezas" class="w-full h-11 px-3.5 border border-gray-300 rounded-lg text-gray-900 bg-white shadow-xs focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-all" />
              </div>
              <div>
                <label for="ent-precio" class="block text-sm font-semibold text-gray-700 mb-1.5">Precio Unitario ($) *</label>
                <input id="ent-precio" type="number" min="0" step="0.01" required placeholder="Precio por pieza" class="w-full h-11 px-3.5 border border-gray-300 rounded-lg text-gray-900 bg-white shadow-xs focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-all" />
              </div>
            </div>

            <!-- Proveedor -->
            <div>
              <label for="ent-proveedor" class="block text-sm font-semibold text-gray-700 mb-1.5">Proveedor / Origen</label>
              <input id="ent-proveedor" type="text" placeholder="Ej: Distribuidora Central S.A." class="w-full h-11 px-3.5 border border-gray-300 rounded-lg text-gray-900 bg-white shadow-xs focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-all" />
            </div>

            <!-- Recibido Por -->
            <div>
              <label for="ent-recibido" class="block text-sm font-semibold text-gray-700 mb-1.5">Recibido y Cargado Por *</label>
              <input id="ent-recibido" type="text" required placeholder="Nombre del almacenista que recibe" class="w-full h-11 px-3.5 border border-gray-300 rounded-lg text-gray-900 bg-white shadow-xs focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-all" />
            </div>

            <!-- Botón Enviar -->
            <div class="pt-2">
              <button type="submit" class="w-full h-12 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm rounded-xl shadow-md transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center space-x-2">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                </svg>
                <span>Registrar Entrada</span>
              </button>
            </div>
          </form>
        </div>

        <!-- TABLA DE ENTRADAS RECIENTES -->
        <div class="bg-white shadow-sm rounded-2xl border border-gray-200 overflow-hidden">
          <div class="px-6 py-4 bg-gray-50 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h4 class="text-sm font-bold text-gray-800">Historial de Entradas Recientes</h4>
              <p class="text-xs text-gray-500">Últimos ingresos de repuestos registrados en "Entradas de Almacen" (Últimos 15)</p>
            </div>
            <button type="button" onclick="cargarEntradasRecientes()" class="px-3 py-1.5 text-teal-600 hover:bg-teal-50 rounded-lg font-semibold text-xs transition-colors cursor-pointer flex items-center space-x-1.5 self-start sm:self-auto border border-teal-200 bg-white">
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 4H2.79" />
              </svg>
              <span>Actualizar Tabla</span>
            </button>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-gray-50/50 border-b border-gray-200">
                  <th class="px-6 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Fecha</th>
                  <th class="px-6 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Producto / Repuesto</th>
                  <th class="px-6 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider text-center">Cantidad</th>
                  <th class="px-6 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider text-right">Precio Unit.</th>
                  <th class="px-6 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Proveedor / Origen</th>
                  <th class="px-6 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Cargado Por</th>
                </tr>
              </thead>
              <tbody id="lista-entradas-recientes" class="divide-y divide-gray-100">
                <tr>
                  <td colspan="6" class="px-6 py-8 text-center text-xs text-gray-400 font-medium">Cargando historial de entradas...</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- VISTA 2: PANEL DEL ALMACENISTA (Despacho de Pedidos) -->
    <div id="tab-almacen" class="tab-content hidden transition-all duration-300">
      <div class="bg-white shadow-sm rounded-2xl border border-gray-200 overflow-hidden">
        <div class="px-6 py-5 bg-gradient-to-r from-amber-500 to-orange-600 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold text-white">Pedidos Pendientes de Entrega</h2>
            <p class="text-xs text-amber-100 mt-1">Revisa el stock disponible y presiona entregar para restar del inventario.</p>
          </div>
          <button onclick="cargarSolicitudesPendientes()" class="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-lg flex items-center space-x-1.5 transition-colors cursor-pointer self-start sm:self-auto">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H17" />
            </svg>
            <span>Actualizar Entrada</span>
          </button>
        </div>
        
        <!-- Tabla responsiva -->
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Fecha</th>
                <th class="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Producto Requerido</th>
                <th class="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Cantidad</th>
                <th class="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Vehículo Flota</th>
                <th class="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Autorizó</th>
                <th class="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Estado</th>
                <th class="px-10 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Acción</th>
              </tr>
            </thead>
            <tbody id="lista-pendientes" class="divide-y divide-gray-200 bg-white">
              <!-- Cargado dinámicamente -->
              <tr>
                <td colspan="7" class="px-6 py-10 text-center text-sm text-gray-500">
                  Haz clic en Actualizar para traer las solicitudes pendientes...
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- VISTA 3: HISTORIAL POR VEHÍCULO (Notas de Salida) -->
    <div id="tab-historial" class="tab-content hidden transition-all duration-300">
      <div class="max-w-4xl mx-auto space-y-6">
        <!-- Tarjeta de consulta -->
        <div class="bg-white shadow-sm rounded-2xl border border-gray-200 p-6">
          <h2 class="text-lg font-bold text-gray-900 mb-1">Buscar Consumos de la Flota</h2>
          <p class="text-xs text-gray-500 mb-4">Introduce la matrícula o número económico del vehículo para consultar sus repuestos entregados.</p>
          
          <form onsubmit="buscarHistorialForm(event)" class="flex flex-col gap-3">
            <div class="flex flex-col sm:flex-row gap-3">
              <select id="search-unidad" required class="flex-1 h-11 px-4 border border-gray-300 rounded-lg text-gray-900 bg-white font-semibold text-sm shadow-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 uppercase tracking-wide">
                <option value="" disabled selected>-- Elige unidad para Historial --</option>
              </select>
              <button type="submit" class="h-11 px-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-lg transition-all active:scale-95 flex items-center justify-center space-x-2 cursor-pointer">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <span>Buscar Historial</span>
              </button>
            </div>
            
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-1 pt-3 border-t border-gray-100">
              <div>
                <label class="block text-xs font-bold text-gray-500 uppercase mb-1">Rango Desde (Fecha de Auditoría):</label>
                <input id="search-fecha-inicio" type="date" class="w-full h-10 px-3 border border-gray-300 rounded-lg text-gray-800 bg-white text-sm focus:ring-2 focus:ring-blue-500 font-semibold" />
              </div>
              <div>
                <label class="block text-xs font-bold text-gray-500 uppercase mb-1">Rango Hasta (Fecha de Auditoría):</label>
                <input id="search-fecha-fin" type="date" class="w-full h-10 px-3 border border-gray-300 rounded-lg text-gray-800 bg-white text-sm focus:ring-2 focus:ring-blue-500 font-semibold" />
              </div>
            </div>
          </form>
        </div>

        <!-- Reporte visual estilo factura/nota de entrega -->
        <div id="reporte-contenedor" class="hidden">
          <div class="bg-white shadow-md rounded-2xl border border-gray-200 overflow-hidden">
            <!-- Encabezado de Reporte -->
            <div class="bg-slate-800 text-white p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-700">
              <div>
                <span class="px-2 py-0.5 bg-blue-600 text-white rounded text-[10px] font-bold tracking-wider uppercase">REPORTE OFICIAL</span>
                <h3 class="text-xl font-bold tracking-tight mt-1">Nota de Salida e Historial</h3>
                <p class="text-xs text-slate-300">Asignación de repuestos y herramientas al parque vehicular</p>
              </div>
              <div class="flex flex-col sm:flex-row sm:items-center gap-4 sm:text-right">
                <button onclick="descargarPDF()" id="btn-download-pdf-html" class="h-9 px-3 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-lg shadow-sm hover:shadow-md transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-1.5 self-start sm:self-auto">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>Descargar PDF</span>
                </button>
                <div class="text-left sm:text-right">
                  <div class="text-xs text-slate-400 font-medium">Unidad Consultado:</div>
                  <div id="rep-unidad-lbl" class="text-2xl font-black text-blue-400 font-mono-custom uppercase tracking-wide">FORD-350</div>
                </div>
              </div>
            </div>

            <!-- Tabla de Filas -->
            <div class="p-6 space-y-6">
              <div class="overflow-x-auto">
                <table class="min-w-full divide-y divide-gray-200">
                  <thead>
                    <tr class="border-b border-gray-200">
                      <th class="py-3 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Fecha</th>
                      <th class="py-3 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Código</th>
                      <th class="py-3 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Producto</th>
                      <th class="py-3 text-center text-xs font-bold text-gray-400 uppercase tracking-wider">Cantidad</th>
                      <th class="py-3 text-right text-xs font-bold text-gray-400 uppercase tracking-wider">Autorizado Por</th>
                    </tr>
                  </thead>
                  <tbody id="reporte-filas" class="divide-y divide-gray-100">
                    <!-- Rellenado dinámicamente -->
                  </tbody>
                </table>
              </div>

              <!-- Resumen e totales -->
              <div class="pt-6 border-t border-gray-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <p class="text-[11px] text-gray-400 max-w-md">
                   Este reporte detalla todas las piezas extraídas de forma autorizada de la sección de inventarios para dar soporte a la unidad vehicular consultada.
                </p>
                <div class="bg-gray-50 border border-gray-150 rounded-xl p-4 self-stretch sm:self-auto min-w-[260px]">
                  <div class="flex justify-between items-center text-xs text-gray-500 mb-1">
                    <span>Total de Eventos:</span>
                    <span id="rep-total-eventos" class="font-bold text-gray-700">0</span>
                  </div>
                  <div class="flex justify-between items-center text-xs text-gray-500 mb-1">
                    <span>Total de Repuestos:</span>
                    <span id="rep-total-cantidad" class="font-bold text-gray-700">0 piezas</span>
                  </div>
                  <div class="flex justify-between items-center text-sm font-bold text-gray-900 pt-2 border-t border-gray-200">
                    <span>Costo Acumulado:</span>
                    <span id="rep-total-monto" class="text-blue-600 font-mono-custom text-lg">$0.00</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Estado de no consulta -->
        <div id="reporte-vacio" class="bg-white border border-gray-200 border-dashed rounded-2xl p-10 text-center">
          <div class="max-w-xs mx-auto space-y-2.5">
            <div class="bg-gray-100 text-gray-400 w-12 h-12 rounded-full flex items-center justify-center mx-auto">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p class="text-sm font-bold text-gray-800">No hay consulta activa</p>
            <p class="text-xs text-gray-400">Introduce la Unidad y haz clic en "Buscar Historial" para generar reportes en tiempo real.</p>
          </div>
        </div>
      </div>
    </div>

  </main>

  <!-- Pie de página -->
  <footer class="bg-white border-t border-gray-200 py-6 text-center text-xs text-gray-400 mt-auto">
    <p>© 2026 Performance Industrias - Portal Integrado de Almacén</p>
    <p class="mt-1">Servidor Google Apps Script Activo ✔</p>
  </footer>

  <script>
    // Cambio de pestañas
    function switchTab(tabId) {
      document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
      document.getElementById(tabId).classList.remove('hidden');

      const isMobile = window.innerWidth < 768;
      
      if (!isMobile) {
        document.querySelectorAll('nav button').forEach(btn => {
          btn.className = "px-4 py-2 text-sm font-medium rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer relative";
        });
        const activeBtn = document.getElementById('btn-' + tabId);
        if (activeBtn) {
          activeBtn.className = "px-4 py-2 text-sm font-medium rounded-lg text-blue-700 bg-blue-50 transition-colors cursor-pointer relative";
        }
      } else {
        document.querySelectorAll('.md\\\\:hidden button').forEach(btn => {
          btn.className = "py-3 text-xs font-bold border-b-2 border-transparent text-gray-500 transition-all relative";
        });
        const activeBtn = document.getElementById('m-btn-' + tabId);
        if (activeBtn) {
          activeBtn.className = "py-3 text-xs font-bold border-b-2 border-blue-600 text-blue-600 transition-all relative";
        }
      }
      
      if (tabId === 'tab-almacen') {
        cargarSolicitudesPendientes();
      }
      if (tabId === 'tab-entrada') {
        cargarEntradasRecientes();
      }
    }

    // Loader de pantalla
    function showLoader(mensaje) {
      document.getElementById('loader-message').textContent = mensaje;
      const loader = document.getElementById('global-loader');
      loader.classList.remove('opacity-0', 'pointer-events-none');
      loader.classList.add('opacity-100', 'pointer-events-auto');
    }

    function hideLoader() {
      const loader = document.getElementById('global-loader');
      loader.classList.add('opacity-0', 'pointer-events-none');
      loader.classList.remove('opacity-100', 'pointer-events-auto');
    }

    // Inicializaciones
    window.dummyUnidades = ["FORD-350", "CHEVY-12", "TRACTO-08"];

    function cargarUnidadesDropdown() {
      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function(unidades) {
            if (unidades && Array.isArray(unidades) && unidades.length > 0) {
              window.dummyUnidades = unidades;
            }
            renderizarDropdowns();
          })
          .withFailureHandler(function() {
            renderizarDropdowns();
          })
          .obtenerUnidadesDeFlota();
      } else {
        renderizarDropdowns();
      }
    }

    function renderizarDropdowns() {
      const selectSol = document.getElementById('sol-unidad');
      const selectSearch = document.getElementById('search-unidad');
      const options = window.dummyUnidades.map(u => '<option value="' + u + '">' + u + '</option>').join('');
      
      if (selectSol) {
        const val = selectSol.value;
        selectSol.innerHTML = '<option value="" disabled selected>-- Elige una unidad --</option>' + options;
        if (val && window.dummyUnidades.includes(val)) {
          selectSol.value = val;
        }
      }
      if (selectSearch) {
        const val = selectSearch.value;
        selectSearch.innerHTML = '<option value="" disabled selected>-- Elige unidad para Historial --</option>' + options;
        if (val && window.dummyUnidades.includes(val)) {
          selectSearch.value = val;
        }
      }
    }

    function agregarNuevaUnidadSimulada() {
      Swal.fire({
        title: 'Agregar Unidad de Flota',
        text: 'Ingresa el código o placa de la nueva unidad vehicular:',
        input: 'text',
        inputPlaceholder: 'Ej: FORD-150',
        showCancelButton: true,
        confirmButtonText: 'Agregar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#1e40af',
        inputValidator: (value) => {
          if (!value) {
            return '¡Debes ingresar un código!';
          }
          const cleanValue = value.trim().toUpperCase();
          if (window.dummyUnidades.includes(cleanValue)) {
            return 'Esta unidad ya existe en el listado.';
          }
        }
      }).then((result) => {
        if (result.isConfirmed) {
          const cleanValue = result.value.trim().toUpperCase();
          window.dummyUnidades.push(cleanValue);
          cargarUnidadesDropdown();
          
          const selectSol = document.getElementById('sol-unidad');
          if (selectSol) {
            selectSol.value = cleanValue;
          }
          
          Swal.fire({
            icon: 'success',
            title: 'Unidad Agregada',
            text: 'Se añadió "' + cleanValue + '" a las unidades de flota.',
            confirmButtonColor: '#1e40af'
          });
        }
      });
    }

    window.addEventListener('DOMContentLoaded', () => {
      showLoader('Iniciando y cargando productos...');
      cargarDropdown();
      cargarUnidadesDropdown();
      actualizarContadorBadge();
      cargarEntradasRecientes();
    });

    // Carga los productos disponibles para el formulario
    function cargarDropdown() {
      const selectSol = document.getElementById('sol-producto');
      const selectEnt = document.getElementById('ent-producto');
      
      const renderOptions = (productos) => {
        const placeholder = '<option value="" disabled selected>-- Elige un producto --</option>';
        const listHtml = placeholder + productos.map(p => '<option value="' + p + '">' + p + '</option>').join('');
        if (selectSol) selectSol.innerHTML = listHtml;
        if (selectEnt) selectEnt.innerHTML = listHtml;
      };

      if (typeof google === 'undefined' || !google.script) {
        // Mock fallback para previsualización fuera de Sheets
        const dummyProd = [
          "Aceite de Motor Castrol 5W30 (1L)",
          "Amortiguador Delantero Monroe",
          "Balatas Delanteras FR-45",
          "Bujía Iridium Bosch (Set)",
          "Filtro de Aceite Fram",
          "Filtro de Aire Champion",
          "Llantas Michelin 205/55 R16",
          "Líquido de Frenos DOT4 (500ml)"
        ];
        renderOptions(dummyProd);
        hideLoader();
        return;
      }

      google.script.run
        .withSuccessHandler(function(productos) {
          if (productos && productos.length > 0) {
            renderOptions(productos);
          } else {
            const errorPlaceholder = '<option value="" disabled>No hay productos en Inventario</option>';
            if (selectSol) selectSol.innerHTML = errorPlaceholder;
            if (selectEnt) selectEnt.innerHTML = errorPlaceholder;
          }
          hideLoader();
        })
        .withFailureHandler(function(err) {
          hideLoader();
          Swal.fire({
            icon: 'error',
            title: 'Error de carga',
            text: 'No se pudo leer el listado de productos de Google Sheets: ' + err.message,
            confirmButtonColor: '#2563eb'
          });
        })
        .obtenerProductos();
    }

    // Actualiza los badges de pendientes periódicamente
    function actualizarContadorBadge() {
      if (typeof google === 'undefined' || !google.script) return;
      google.script.run
        .withSuccessHandler(function(pendientes) {
          const count = pendientes ? pendientes.length : 0;
          const badge = document.getElementById('badge-pendientes');
          const mBadge = document.getElementById('m-badge-pendientes');
          
          if (count > 0) {
            badge.textContent = count;
            badge.classList.remove('hidden');
            mBadge.textContent = count;
            mBadge.classList.remove('hidden');
          } else {
            badge.classList.add('hidden');
            mBadge.classList.add('hidden');
          }
        })
        .obtenerSolicitudesPendientes();
    }

    // Lista temporal de solicitudes en HTML
    window.itemsSolicitadosHTML = [];

    function agregarItemListaHTML() {
      const prodEl = document.getElementById('sol-producto');
      const cantEl = document.getElementById('sol-cantidad');
      const producto = prodEl.value;
      const cantidad = Number(cantEl.value);

      if (!producto) {
        Swal.fire({ icon: 'warning', title: 'Atención', text: 'Por favor selecciona un repuesto.' });
        return;
      }
      if (isNaN(cantidad) || cantidad <= 0) {
        Swal.fire({ icon: 'warning', title: 'Atención', text: 'La cantidad debe ser mayor a 0.' });
        return;
      }

      // Check duplicate
      const idx = window.itemsSolicitadosHTML.findIndex(function(it) { return it.producto === producto; });
      if (idx !== -1) {
        window.itemsSolicitadosHTML[idx].cantidad += cantidad;
      } else {
        window.itemsSolicitadosHTML.push({ producto: producto, cantidad: cantidad });
      }

      // Reset values
      prodEl.value = "";
      cantEl.value = "";

      renderizarListaHTML();
    }

    function eliminarItemListaHTML(index) {
      window.itemsSolicitadosHTML.splice(index, 1);
      renderizarListaHTML();
    }

    function limpiarListaHTML() {
      window.itemsSolicitadosHTML = [];
      renderizarListaHTML();
    }

    function renderizarListaHTML() {
      const tbody = document.getElementById('html-lista-cuerpo');
      const container = document.getElementById('html-lista-container');
      
      tbody.innerHTML = '';
      if (window.itemsSolicitadosHTML.length === 0) {
        container.classList.add('hidden');
        return;
      }

      container.classList.remove('hidden');
      window.itemsSolicitadosHTML.forEach(function(item, idx) {
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-gray-50 transition-colors duration-150';
        tr.innerHTML = 
          '<td class="px-3 py-1.5 align-middle text-gray-850 font-semibold truncate max-w-xs text-left">' + item.producto + '</td>' +
          '<td class="px-3 py-1.5 align-middle text-center font-mono font-bold text-blue-600 bg-blue-50/50">' + item.cantidad + ' pzs</td>' +
          '<td class="px-3 py-1.5 align-middle text-right">' +
            '<button type="button" onclick="eliminarItemListaHTML(' + idx + ')" class="p-1 text-red-500 hover:text-red-700 transition cursor-pointer">' +
              '<svg class="w-3.5 h-3.5 inline animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">' +
                '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />' +
              '</svg>' +
            '</button>' +
          '</td>';
        tbody.appendChild(tr);
      });
    }

    // Formularios de solicitud
    function enviarSolicitudForm(event) {
      event.preventDefault();
      
      const prodEl = document.getElementById('sol-producto');
      const cantEl = document.getElementById('sol-cantidad');
      const producto = prodEl.value;
      const cantidad = Number(cantEl.value);
      const unidadFlota = document.getElementById('sol-unidad').value.trim();
      const autorizadoPor = document.getElementById('sol-autorizado').value.trim();

      if (!unidadFlota || !autorizadoPor) {
        Swal.fire('Cuidado', 'Rellena los campos de Unidad de Flota y Autorizante.', 'warning');
        return;
      }

      // Compile items to submit
      const itemsToSubmit = window.itemsSolicitadosHTML.slice();
      if (producto && !isNaN(cantidad) && cantidad > 0) {
        const idx = itemsToSubmit.findIndex(function(it) { return it.producto === producto; });
        if (idx !== -1) {
          itemsToSubmit[idx].cantidad += cantidad;
        } else {
          itemsToSubmit.push({ producto: producto, cantidad: cantidad });
        }
      }

      if (itemsToSubmit.length === 0) {
        Swal.fire('Cuidado', 'Agrega al menos un repuesto para enviar la solicitud.', 'warning');
        return;
      }

      showLoader('Registrando solicitud en Sheets...');

      const payload = {
        items: itemsToSubmit,
        unidadFlota: unidadFlota,
        autorizadoPor: autorizadoPor
      };

      if (typeof google === 'undefined' || !google.script) {
        // Simulación
        setTimeout(() => {
          hideLoader();
          Swal.fire({
            icon: 'success',
            title: '¡Solicitud registrada correctamente!',
            text: 'Se registraron exitosamente ' + itemsToSubmit.length + ' repuestos para la unidad ' + unidadFlota.toUpperCase() + ' (Modo local).',
            confirmButtonColor: '#2563eb'
          });
          document.getElementById('form-solicitud').reset();
          limpiarListaHTML();
        }, 1000);
        return;
      }

      google.script.run
        .withSuccessHandler(function(res) {
          hideLoader();
          if (res.exito) {
            Swal.fire({
              icon: 'success',
              title: '¡Solicitud Guardada!',
              text: 'Se registraron correctamente ' + itemsToSubmit.length + ' repuesto(s) como PENDIENTES.',
              confirmButtonColor: '#2563eb'
            });
            document.getElementById('form-solicitud').reset();
            limpiarListaHTML();
            actualizarContadorBadge();
          } else {
            Swal.fire('Error', res.mensaje, 'error');
          }
        })
        .withFailureHandler(function(err) {
          hideLoader();
          Swal.fire('Fallo', err.message, 'error');
        })
        .registrarSolicitud(payload);
    }

    // Formulario de Entrada
    function enviarEntradaForm(event) {
      event.preventDefault();
      
      const producto = document.getElementById('ent-producto').value;
      const cantidad = Number(document.getElementById('ent-cantidad').value);
      const precioUnitario = Number(document.getElementById('ent-precio').value);
      const proveedor = document.getElementById('ent-proveedor').value.trim();
      const recibidoPor = document.getElementById('ent-recibido').value.trim();

      if (!producto || isNaN(cantidad) || cantidad <= 0 || isNaN(precioUnitario) || precioUnitario < 0 || !recibidoPor) {
        Swal.fire('Cuidado', 'Rellena todos los campos requeridos del formulario de entrada.', 'warning');
        return;
      }

      showLoader('Registrando entrada en Sheets...');

      const payload = {
        producto: producto,
        cantidad: cantidad,
        precioUnitario: precioUnitario,
        proveedor: proveedor || "Proveedor General",
        recibidoPor: recibidoPor
      };

      if (typeof google === 'undefined' || !google.script) {
        // Simulación
        setTimeout(() => {
          hideLoader();
          Swal.fire({
            icon: 'success',
            title: '¡Entrada registrada correctamente!',
            text: 'Entrada de ' + cantidad + ' unidades registrada con éxito (Modo local).',
            confirmButtonColor: '#0d9488'
          });
          document.getElementById('form-entrada').reset();
          cargarEntradasRecientes();
        }, 1000);
        return;
      }

      google.script.run
        .withSuccessHandler(function(res) {
          hideLoader();
          if (res.exito) {
            Swal.fire({
              icon: 'success',
              title: '¡Entrada Guardada!',
              text: 'La entrada se registró y actualizó el Inventario correctamente.',
              confirmButtonColor: '#0d9488'
            });
            document.getElementById('form-entrada').reset();
            actualizarContadorBadge();
            cargarEntradasRecientes();
          } else {
            Swal.fire('Error', res.mensaje, 'error');
          }
        })
        .withFailureHandler(function(err) {
          hideLoader();
          Swal.fire('Fallo', err.message, 'error');
        })
        .registrarEntrada(payload);
    }

    // Carga de solicitudes para el almacenista
    function cargarSolicitudesPendientes() {
      const tbody = document.getElementById('lista-pendientes');
      tbody.innerHTML = \`
        <tr>
          <td colspan="7" class="px-6 py-10 text-center text-sm text-gray-500">
            <div class="flex flex-col items-center justify-center space-y-2">
              <div class="animate-spin rounded-full h-5 w-5 border-2 border-amber-600 border-t-transparent"></div>
              <span>Conectando con Google Sheets...</span>
            </div>
          </td>
        </tr>
      \`;

      if (typeof google === 'undefined' || !google.script) {
        tbody.innerHTML = \`
          <tr>
            <td colspan="7" class="px-6 py-8 text-center text-sm text-gray-500 font-medium">
              Te encuentras fuera del entorno de Google Apps Script. 
              Utiliza el simulador integrado del panel superior para interactuar y simular en vivo.
            </td>
          </tr>
        \`;
        return;
      }

      google.script.run
        .withSuccessHandler(function(pendientes) {
          tbody.innerHTML = '';
          
          if (!pendientes || pendientes.length === 0) {
            tbody.innerHTML = \`
              <tr>
                <td colspan="7" class="px-6 py-12 text-center text-sm font-bold text-gray-500">
                  🎉 ¡Excelente! No hay solicitudes pendientes por despachar hoy.
                </td>
              </tr>
            \`;
            document.getElementById('badge-pendientes').classList.add('hidden');
            document.getElementById('m-badge-pendientes').classList.add('hidden');
            return;
          }

          // Actualizar badges
          const badge = document.getElementById('badge-pendientes');
          const mBadge = document.getElementById('m-badge-pendientes');
          badge.textContent = pendientes.length;
          badge.classList.remove('hidden');
          mBadge.textContent = pendientes.length;
          mBadge.classList.remove('hidden');

          pendientes.forEach(item => {
            const tr = \`
              <tr class="hover:bg-gray-50/70 transition-colors">
                <td class="px-6 py-4 whitespace-nowrap text-xs text-gray-500 font-mono-custom">\${item.fecha}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">\${item.producto}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-center font-semibold text-gray-800">\${item.cantidad}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-bold text-blue-700 uppercase">\${item.unidadFlota}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-600">\${item.autorizadoPor}</td>
                <td class="px-6 py-4 whitespace-nowrap text-center">
                  <span class="inline-flex px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-800">PENDIENTE</span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-right text-sm">
                  <button onclick="despacharSolicitud(\${item.fila}, '\${item.producto}', \${item.cantidad})" class="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white font-bold text-xs rounded-lg shadow-xs filter hover:brightness-105 active:scale-95 cursor-pointer ml-auto flex items-center gap-1">
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Entregar</span>
                  </button>
                </td>
              </tr>
            \`;
            tbody.insertAdjacentHTML('beforeend', tr);
          });
        })
        .withFailureHandler(function(err) {
          tbody.innerHTML = \`
            <tr>
              <td colspan="7" class="px-6 py-10 text-center text-sm text-red-600 font-bold">
                Error al conectar con el inventario: \${err.message}
              </td>
            </tr>
          \`;
        })
        .obtenerSolicitudesPendientes();
    }

    // Despachar pedido individual
    function despacharSolicitud(fila, producto, cantidad) {
      Swal.fire({
        title: '¿Registrar Entrega?',
        text: 'Se restarán ' + cantidad + ' unidades de "' + producto + '" del inventario activo.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#16a34a',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Sí, entregar',
        cancelButtonText: 'Cancelar'
      }).then((result) => {
        if (result.isConfirmed) {
          showLoader('Restando Stock y registrando salida...');
          
          google.script.run
            .withSuccessHandler(function(res) {
              hideLoader();
              if (res.exito) {
                Swal.fire({
                  icon: 'success',
                  title: '¡Material Despachado!',
                  text: res.mensaje,
                  confirmButtonColor: '#16a34a'
                });
                cargarSolicitudesPendientes();
              } else {
                Swal.fire({
                  icon: 'error',
                  title: 'Imposible entregar',
                  text: res.mensaje,
                  confirmButtonColor: '#ef4444'
                });
              }
            })
            .withFailureHandler(function(err) {
              hideLoader();
              Swal.fire('Fallo crítico', err.message, 'error');
            })
            .entregarPedido(fila);
        }
      });
    }

    // Historial por vehículo
    function buscarHistorialForm(event) {
      event.preventDefault();
      
      const selectElem = document.getElementById('search-unidad');
      if (!selectElem) {
        Swal.fire('Error', 'No se encontró el control de selección de unidades.', 'error');
        return;
      }
      
      const unidad = selectElem.value.trim();
      if (!unidad) {
        Swal.fire('Por favor', 'Selecciona o escribe el código de flota para iniciar la búsqueda.', 'warning');
        return;
      }

      const fechaInicio = document.getElementById('search-fecha-inicio').value;
      const fechaFin = document.getElementById('search-fecha-fin').value;

      showLoader('Buscando nota de entrega para la unidad ' + unidad.toUpperCase() + '...');

      if (typeof google === 'undefined' || !google.script) {
        hideLoader();
        Swal.fire('Información', 'Para simular búsquedas, abre la pestaña de simulación en vivo.', 'info');
        return;
      }

      google.script.run
        .withSuccessHandler(function(res) {
          hideLoader();
          
          if (res && res.error) {
            Swal.fire({
              icon: 'error',
              title: 'Error de Consulta',
              text: 'Ocurrió un problema en Google Sheets: ' + (res.mensaje || 'Error desconocido'),
              confirmButtonColor: '#ef4444'
            });
            return;
          }
          
          const historial = res ? (res.historial || []) : [];
          const pendientesCount = res ? (res.pendientesCount || 0) : 0;
          
          window.ultimoHistorialConsultado = historial;
          window.ultimaUnidadConsultada = unidad;
          
          const vacio = document.getElementById('reporte-vacio');
          const reporte = document.getElementById('reporte-contenedor');
          const tbody = document.getElementById('reporte-filas');
          const labelUnit = document.getElementById('rep-unidad-lbl');
          const totalEv = document.getElementById('rep-total-eventos');
          const totalCant = document.getElementById('rep-total-cantidad');
          const totalMonto = document.getElementById('rep-total-monto');
          
          tbody.innerHTML = '';
          labelUnit.textContent = unidad.toUpperCase();

          if (!historial || historial.length === 0) {
            vacio.classList.remove('hidden');
            reporte.classList.add('hidden');
            let infoText = 'No hay reportes de entrega de repuestos para el vehículo: ' + unidad.toUpperCase() + '.';
            if (pendientesCount > 0) {
              infoText += ' — Ojo: Se encontraron ' + pendientesCount + ' solicitud(es) PENDIENTE(S) por entregar en el Panel Almacenista para esta unidad. ¡Recuerda despacharlas primero!';
            }
            Swal.fire({
              icon: 'info',
              title: 'Sin asignaciones',
              text: infoText,
              confirmButtonColor: '#2563eb'
            });
            return;
          }

          // Filtro de rango de fechas vacío: si están vacíos, se omiten los filtros y se trae TODO el historial acumulado
          let historialFiltrado = [...historial];
          if (fechaInicio) {
            historialFiltrado = historialFiltrado.filter(item => {
              const itemDateOnly = item.fecha ? String(item.fecha).substring(0, 10) : "";
              return itemDateOnly >= fechaInicio;
            });
          }
          if (fechaFin) {
            historialFiltrado = historialFiltrado.filter(item => {
              const itemDateOnly = item.fecha ? String(item.fecha).substring(0, 10) : "";
              return itemDateOnly <= fechaFin;
            });
          }

          if (historialFiltrado.length === 0) {
            vacio.classList.remove('hidden');
            reporte.classList.add('hidden');
            Swal.fire({
              icon: 'info',
              title: 'Filtrado Sin Registros',
              text: 'Se encontraron ' + historial.length + ' registro(s) para la unidad ' + unidad.toUpperCase() + ', pero ninguno coincide con el rango de fechas seleccionado.',
              confirmButtonColor: '#2563eb'
            });
            return;
          }

          vacio.classList.add('hidden');
          reporte.classList.remove('hidden');

          let sumaFila = 0;
          let sumaCantidad = 0;
          let sumaMonto = 0;

          // Formateador de fecha limpia
          function formatearFechaLimpia(str) {
            if (!str) return "-";
            var s = String(str).trim();
            if (s.length >= 10) {
              var datePart = s.substring(0, 10);
              var timePart = s.length > 10 ? s.substring(11, 16) : "";
              var parts = datePart.split(/[\-\/]/);
              if (parts.length === 3) {
                var day = parts[0].length === 4 ? parts[2] : parts[0];
                var month = parts[1];
                var year = parts[0].length === 4 ? parts[0] : parts[2];
                
                var meses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
                var mIdx = parseInt(month, 10) - 1;
                var mesNombre = (mIdx >= 0 && mIdx < 12) ? meses[mIdx] : month;
                
                var res = day + " " + mesNombre + " " + year;
                if (timePart && timePart !== "00:00") res += " (" + timePart + ")";
                return res;
              }
            }
            return s;
          }

          historialFiltrado.forEach(item => {
            sumaFila++;
            sumaCantidad += item.cantidad;
            var pTotal = Number(item.precioTotal || 0);
            sumaMonto += pTotal;

            var fechaFormat = formatearFechaLimpia(item.fecha);

            var tr = \`
              <tr class="hover:bg-gray-50/50 transition-colors">
                <td class="py-3 text-xs text-gray-500 font-mono-custom">\${fechaFormat}</td>
                <td class="py-3 text-xs text-slate-500 font-mono-custom font-semibold">\${item.codigo}</td>
                <td class="py-3 text-sm font-bold text-gray-800">\${item.producto}</td>
                <td class="py-3 text-sm text-center font-bold text-blue-600 font-mono-custom">\${item.cantidad}</td>
                <td class="py-3 text-sm text-gray-600 text-right font-medium">\${item.autorizadoPor}</td>
              </tr>
            \`;
            tbody.insertAdjacentHTML('beforeend', tr);
          });

          totalEv.textContent = sumaFila;
          totalCant.textContent = sumaCantidad + ' piezas';
          if (totalMonto) {
            totalMonto.textContent = '$' + sumaMonto.toFixed(2);
          }
        })
        .withFailureHandler(function(err) {
          hideLoader();
          console.error("Error en servidor:", err.message);
          alert("Error: " + err.message);
        })
        .consultarHistorialUnidad(unidad);
    }

    // Carga las entradas de almacén recientes
    function cargarEntradasRecientes() {
      const tbody = document.getElementById('lista-entradas-recientes');
      if (!tbody) return;

      if (typeof google === 'undefined' || !google.script) {
        // Simulación en local (si se abre directamente sin Apps Script)
        let simHtml = '';
        const simEntradas = [
          { fecha: '2026-06-15 10:30:22', producto: 'Filtro de Aceite (PH3506)', cantidad: 10, precioUnitario: 12.50, proveedor: 'Distribuidora S.A.', recibidoPor: 'Juan Almacén' },
          { fecha: '2026-06-14 15:44:10', producto: 'Pastillas de Freno Unidad Pesada', cantidad: 4, precioUnitario: 45.00, proveedor: 'Refaccionaria del Norte', recibidoPor: 'Juan Almacén' }
        ];
        simEntradas.forEach(item => {
          simHtml += \`
            <tr class="hover:bg-gray-50/50 transition-colors">
              <td class="px-6 py-3.5 text-xs text-gray-500 font-mono-custom">\${item.fecha}</td>
              <td class="px-6 py-3.5 text-sm font-bold text-gray-800">\${item.producto}</td>
              <td class="px-6 py-3.5 text-sm text-center font-bold text-teal-600 font-mono-custom">\${item.cantidad} pzs</td>
              <td class="px-6 py-3.5 text-sm text-right font-semibold text-slate-600 font-mono-custom">$\${item.precioUnitario.toFixed(2)}</td>
              <td class="px-6 py-3.5 text-xs text-gray-600">\${item.proveedor}</td>
              <td class="px-6 py-3.5 text-xs text-gray-600 font-semibold">\${item.recibidoPor}</td>
            </tr>
          \`;
        });
        tbody.innerHTML = simHtml;
        return;
      }

      google.script.run
        .withSuccessHandler(function(entradas) {
          if (!entradas || entradas.length === 0) {
            tbody.innerHTML = \`
              <tr>
                <td colspan="6" class="px-6 py-8 text-center text-xs text-gray-400 font-medium">No se han registrado entradas de almacén todavía.</td>
              </tr>
            \`;
            return;
          }

          let html = '';
          entradas.forEach(item => {
            const pUnit = Number(item.precioUnitario || 0);
            html += \`
              <tr class="hover:bg-gray-50/50 transition-colors">
                <td class="px-6 py-3.5 text-xs text-gray-500 font-mono-custom">\${item.fecha}</td>
                <td class="px-6 py-3.5 text-sm font-bold text-gray-800">\${item.producto}</td>
                <td class="px-6 py-3.5 text-sm text-center font-bold text-teal-600 font-mono-custom">\${item.cantidad} pzs</td>
                <td class="px-6 py-3.5 text-sm text-right font-semibold text-slate-600 font-mono-custom">$\${pUnit.toFixed(2)}</td>
                <td class="px-6 py-3.5 text-xs text-gray-600">\${item.proveedor}</td>
                <td class="px-6 py-3.5 text-xs text-gray-600 font-semibold">\${item.recibidoPor}</td>
              </tr>
            \`;
          });
          tbody.innerHTML = html;
        })
        .withFailureHandler(function(err) {
          tbody.innerHTML = \`
            <tr>
              <td colspan="6" class="px-6 py-8 text-center text-xs text-red-500 font-semibold">Error al cargar entradas: \${err.message}</td>
            </tr>
          \`;
        })
        .obtenerEntradasRecientes();
    }

    // Descarga el reporte de historial de la unidad consultada a PDF
    function descargarPDF() {
      const historial = window.ultimoHistorialConsultado;
      const unidad = window.ultimaUnidadConsultada || "reporte";
      if (!historial || historial.length === 0) {
        Swal.fire({
          icon: 'warning',
          title: 'Atención',
          text: 'No hay datos de historial cargados para descargar.',
          confirmButtonColor: '#2563eb'
        });
        return;
      }

      const fechaInicio = document.getElementById('search-fecha-inicio').value;
      const fechaFin = document.getElementById('search-fecha-fin').value;

      let filteredData = [...historial];
      if (fechaInicio) {
        filteredData = filteredData.filter(item => {
          const itemDateOnly = item.fecha ? item.fecha.substring(0, 10) : "";
          return itemDateOnly >= fechaInicio;
        });
      }
      if (fechaFin) {
        filteredData = filteredData.filter(item => {
          const itemDateOnly = item.fecha ? item.fecha.substring(0, 10) : "";
          return itemDateOnly <= fechaFin;
        });
      }

      if (filteredData.length === 0) {
        Swal.fire({
          icon: 'warning',
          title: 'Filtro sin registros',
          text: 'Los filtros de fecha seleccionados excluyen todos los registros de este vehículo.',
          confirmButtonColor: '#2563eb'
        });
        return;
      }
      
      try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({
          orientation: "portrait",
          unit: "mm",
          format: "a4"
        });
        
        const queryUpper = unidad.toUpperCase();
        
        // Header background (Slate dark)
        doc.setFillColor(30, 41, 59); // Slate-800
        doc.rect(0, 0, 210, 38, "F");
        
        // Title text inside colored header
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.text("REPORTE DE AUDITORÍA DE FLOTA", 14, 16);
        
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(59, 130, 246); // Blue-500
        let subtitle = "HISTORIAL DE ASIGNACIONES - VEHÍCULO: " + queryUpper;
        if (fechaInicio || fechaFin) {
          subtitle += " [Filtro: " + (fechaInicio || "Inicios") + " a " + (fechaFin || "Hoy") + "]";
        }
        doc.text(subtitle, 14, 23);
        
        doc.setTextColor(255, 255, 255);
        doc.text("Generado el: " + new Date().toLocaleDateString() + " " + new Date().toLocaleTimeString(), 14, 30);
        
        // Table data
        const headers = [["Fecha", "Código", "Producto", "Cant", "P. Unitario", "P. Total", "Autorizado Por"]];
        const rows = filteredData.map(function(item) {
          const precioU = item.precioUnitario ?? 0;
          const precioT = item.precioTotal ?? 0;
          return [
            item.fecha ? item.fecha.split(" ")[0] : "",
            item.codigo || "",
            item.producto || "",
            item.cantidad || 0,
            "$" + precioU.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            "$" + precioT.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            item.autorizadoPor || ""
          ];
        });
        
        // Add autoTable
        doc.autoTable({
          startY: 45,
          head: headers,
          body: rows,
          theme: "striped",
          headStyles: {
            fillColor: [30, 41, 59],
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
          didDrawPage: function(data) {
            // Footer
            doc.setFontSize(8);
            doc.setTextColor(156, 163, 175);
            doc.text(
              "Página " + data.pageNumber,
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
        var totalPiezas = 0;
        var totalPrecio = 0;
        for (var i = 0; i < filteredData.length; i++) {
          totalPiezas += filteredData[i].cantidad || 0;
          totalPrecio += filteredData[i].precioTotal || 0;
        }
        
        var finalY = doc.lastAutoTable.finalY + 10;
        
        // Prevent page overflow for summary card
        if (finalY > doc.internal.pageSize.height - 40) {
          doc.addPage();
          finalY = 20;
        }
        
        // Draw totals card
        doc.setFillColor(243, 244, 246);
        doc.rect(14, finalY, 182, 22, "F");
        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.5);
        doc.line(14, finalY, 14, finalY + 22);
        
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(31, 41, 55);
        doc.text("RESUMEN DE AUDITORÍA", 20, finalY + 7);
        
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(75, 85, 99);
        doc.text("Total Piezas Entregadas: " + totalPiezas + " piezas", 20, finalY + 14);
        
        doc.setFont("helvetica", "bold");
        doc.setTextColor(22, 101, 52); // Dark Green
        doc.text("Inversión Total Acumulada: $" + totalPrecio.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), 100, finalY + 14);
        
        doc.save("Reporte_Auditoria_" + queryUpper + "_" + new Date().toISOString().substring(0, 10) + ".pdf");
        
        Swal.fire({
          icon: 'success',
          title: 'Reporte Descargado',
          text: 'El historial se exportó correctamente a un documento de auditoría PDF.',
          confirmButtonColor: '#2563eb'
        });
      } catch (err) {
        console.error(err);
        Swal.fire({
          icon: 'error',
          title: 'Error de Exportación',
          text: 'Ocurrió un error al compilar el reporte PDF: ' + err.message,
          confirmButtonColor: '#2563eb'
        });
      }
    }
  </script>
</body>
</html>
`;
