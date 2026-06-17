export interface InventarioItem {
  codigo: string;
  producto: string;
  stock: number;
  precio: number;
}

export interface SolicitudItem {
  id: string; // Equivalent to row index or unique generated ID
  fecha: string;
  producto: string;
  cantidad: number;
  unidadFlota: string;
  autorizadoPor: string;
  estatus: "PENDIENTE" | "ENTREGADO";
}

export interface HistorialItem {
  fecha: string;
  codigo: string;
  producto: string;
  cantidad: number;
  unidadFlota: string;
  autorizadoPor: string;
  mesAnio: string;
  precioUnitario: number;
  precioTotal: number;
}

export interface EntradaItem {
  id: string;
  fecha: string;
  producto: string;
  cantidad: number;
  precioUnitario: number;
  proveedor: string;
  recibidoPor: string;
}

