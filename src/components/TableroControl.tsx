import React, { useRef, useEffect, useState } from "react";
import * as d3 from "d3";
import { 
  BarChart3, 
  TrendingUp, 
  Truck, 
  Wrench, 
  DollarSign, 
  Calendar,
  Layers,
  Sparkles
} from "lucide-react";
import { HistorialItem } from "../types";

interface TableroControlProps {
  historial: HistorialItem[];
}

export default function TableroControl({ historial = [] }: TableroControlProps) {
  const chartRef = useRef<SVGSVGElement | null>(null);

  // Get list of available months in history to allow selection
  const availableMonths = React.useMemo(() => {
    const months = Array.from(new Set(historial.map(item => item.mesAnio || "")))
      .filter(m => m !== "")
      .sort((a, b) => {
        // Compare "MM/YYYY" format
        const [aMes, aAnio] = a.split("/");
        const [bMes, bAnio] = b.split("/");
        return (Number(bAnio) - Number(aAnio)) || (Number(bMes) - Number(aMes));
      });
    return months;
  }, [historial]);

  // Determine system current month
  const currentMonthStr = React.useMemo(() => {
    const now = new Date();
    const mes = String(now.getMonth() + 1).padStart(2, "0");
    const anio = now.getFullYear();
    return `${mes}/${anio}`; // e.g. "06/2026"
  }, []);

  // Standard React state for Selected Month
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    if (availableMonths.includes(currentMonthStr)) {
      return currentMonthStr;
    }
    return availableMonths[0] || currentMonthStr;
  });

  // Keep selection synced if available months changes (e.g., initial load or reset)
  useEffect(() => {
    if (availableMonths.length > 0 && !availableMonths.includes(selectedMonth)) {
      if (availableMonths.includes(currentMonthStr)) {
        setSelectedMonth(currentMonthStr);
      } else {
        setSelectedMonth(availableMonths[0]);
      }
    }
  }, [availableMonths, currentMonthStr, selectedMonth]);

  // Filter and process data
  const monthData = React.useMemo(() => {
    return historial.filter(item => item.mesAnio === selectedMonth);
  }, [historial, selectedMonth]);

  // Top 5 units with most requested items
  const topUnits = React.useMemo(() => {
    const aggregated: Record<string, number> = {};
    monthData.forEach(item => {
      const unit = (item.unidadFlota || "S/D").trim().toUpperCase();
      aggregated[unit] = (aggregated[unit] || 0) + (item.cantidad || 0);
    });

    return Object.entries(aggregated)
      .map(([unidad, total]) => ({ unidad, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [monthData]);

  // Secondary metrics for dashboard depth
  const metrics = React.useMemo(() => {
    let totalPiezas = 0;
    let totalInversion = 0;
    const repuestosAgregados: Record<string, number> = {};

    monthData.forEach(item => {
      totalPiezas += item.cantidad || 0;
      totalInversion += item.precioTotal || 0;
      const rName = item.producto || "Desconocido";
      repuestosAgregados[rName] = (repuestosAgregados[rName] || 0) + (item.cantidad || 0);
    });

    const topRepuesto = Object.entries(repuestosAgregados)
      .sort((a, b) => b[1] - a[1])[0] || [null, 0];

    return {
      totalPiezas,
      totalInversion,
      topRepuestoName: topRepuesto[0],
      topRepuestoCant: topRepuesto[1],
      maxUnitName: topUnits[0]?.unidad || "N/A",
      maxUnitCant: topUnits[0]?.total || 0,
    };
  }, [monthData, topUnits]);

  // Build the D3 chart dynamically
  useEffect(() => {
    if (!chartRef.current) return;

    const svg = d3.select(chartRef.current);
    // Clear previous elements
    svg.selectAll("*").remove();

    if (topUnits.length === 0) {
      // Draw empty message if no data exists
      svg.append("text")
        .attr("x", 250)
        .attr("y", 120)
        .attr("text-anchor", "middle")
        .attr("fill", "#1E40AF")
        .attr("font-family", "monospace")
        .attr("font-size", "11px")
        .attr("font-weight", "bold")
        .text("SIN REGISTROS PARA ESTE PERIODO EN EL HISTORIAL");
      return;
    }

    // Set dimensions
    const width = 500;
    const height = 240;
    const margin = { top: 15, right: 75, bottom: 20, left: 95 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Scales
    const yScale = d3.scaleBand()
      .domain(topUnits.map((d: { unidad: string }) => d.unidad))
      .range([0, innerHeight])
      .padding(0.35);

    const maxVal = d3.max(topUnits, (d: { total: number }) => d.total) || 10;
    const xScale = d3.scaleLinear()
      .domain([0, maxVal * 1.05]) // 5% padding to avoid clipping text labels
      .range([0, innerWidth]);

    const g = svg.append("g")
      .attr("transform", `translate(${margin.left}, ${margin.top})`);

    // Draw grid lines
    const xTicks = xScale.ticks(5);
    g.selectAll(".grid-line")
      .data(xTicks)
      .enter()
      .append("line")
      .attr("class", "grid-line")
      .attr("x1", d => xScale(d))
      .attr("y1", 0)
      .attr("x2", d => xScale(d))
      .attr("y2", innerHeight)
      .attr("stroke", "#1E40AF")
      .attr("stroke-opacity", 0.08)
      .attr("stroke-dasharray", "2,2");

    // Add bar groups
    const barGroups = g.selectAll(".bar-group")
      .data(topUnits)
      .enter()
      .append("g")
      .attr("class", "bar-group");

    // Add bars
    barGroups.append("rect")
      .attr("y", (d: any) => yScale(d.unidad)!)
      .attr("x", 0)
      .attr("height", yScale.bandwidth())
      .attr("fill", "#1E40AF")
      .attr("stroke", "#1E40AF")
      .attr("stroke-width", 1.5)
      .on("mouseover", function() {
        d3.select(this)
          .transition()
          .duration(150)
          .attr("fill", "#F9C21A")
          .attr("stroke", "#1E40AF");
      })
      .on("mouseout", function() {
        d3.select(this)
          .transition()
          .duration(200)
          .attr("fill", "#1E40AF");
      })
      .attr("width", 0)
      .transition()
      .duration(850)
      .delay((_, i) => i * 110)
      .attr("width", (d: any) => xScale(d.total));

    // Value Labels
    barGroups.append("text")
      .attr("y", (d: any) => yScale(d.unidad)! + yScale.bandwidth() / 2 + 4)
      .attr("x", (d: any) => xScale(d.total) + 8)
      .attr("fill", "#1E40AF")
      .attr("font-family", "monospace")
      .attr("font-size", "11px")
      .attr("font-weight", "bold")
      .text((d: any) => `${d.total} pzs`)
      .style("opacity", 0)
      .transition()
      .duration(400)
      .delay((_, i) => i * 110 + 650)
      .style("opacity", 1);

    // Y Axis labels
    g.selectAll(".y-axis-label")
      .data(topUnits)
      .enter()
      .append("text")
      .attr("class", "y-axis-label")
      .attr("x", -12)
      .attr("y", (d: any) => yScale(d.unidad)! + yScale.bandwidth() / 2 + 4)
      .attr("text-anchor", "end")
      .attr("fill", "#1E40AF")
      .attr("font-family", "monospace")
      .attr("font-size", "10px")
      .attr("font-weight", "black")
      .text((d: any) => d.unidad);

    // Vertical base line
    g.append("line")
      .attr("x1", 0)
      .attr("y1", 0)
      .attr("x2", 0)
      .attr("y2", innerHeight)
      .attr("stroke", "#1E40AF")
      .attr("stroke-width", 2);

  }, [topUnits]);

  // Helper formatting for labels
  const labelMes = (str: string): string => {
    if (!str) return "";
    const [m, y] = str.split("/");
    const meses = [
      "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
      "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];
    const idx = parseInt(m, 10) - 1;
    return `${meses[idx] || "Mes " + m} ${y}`;
  };

  return (
    <div className="bg-white border-4 border-[#1E40AF] shadow-[8px_8px_0_0_#1E40AF] rounded-none p-5 text-[#1E40AF]" id="dashboard-tablero-control">
      
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b-2 border-b-[#1E40AF]/20 mb-5 gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-[#1E40AF] text-[#F9C21A] rounded-none border border-[#1E40AF] animate-pulse">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black uppercase tracking-tight italic flex items-center gap-1.5">
              <span>TABLERO DE CONTROL DE CONSUMO</span>
              <Sparkles className="w-4 h-4 text-[#F9C21A]" />
            </h3>
            <p className="text-[10px] uppercase font-mono font-bold text-[#1E40AF]/70">
              Analítica de despacho y distribución de repuestos por unidad en tiempo real
            </p>
          </div>
        </div>

        {/* Dynamic Month Selector */}
        <div className="flex items-center space-x-2 bg-[#E4E3E0] px-2.5 py-1.5 border border-[#1E40AF] text-xs font-mono">
          <Calendar className="w-4 h-4" />
          <span className="font-bold">Periodo:</span>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-transparent border-none text-[#1E40AF] focus:ring-0 focus:outline-hidden font-bold cursor-pointer"
            id="select-mes-tablero"
          >
            {availableMonths.length === 0 ? (
              <option value={currentMonthStr}>{labelMes(currentMonthStr)}</option>
            ) : (
              availableMonths.map(m => (
                <option key={m} value={m}>{labelMes(m)}</option>
              ))
            )}
          </select>
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
        
        {/* Metric Cards (Left / Left + Middle) */}
        <div className="xl:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          {/* Card 1: Total Piezas */}
          <div className="bg-[#E4E3E0] p-4 border border-[#1E40AF] flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#1E40AF]/70">
                PIEZAS ENTREGADAS
              </span>
              <Layers className="w-4 h-4 text-[#1E40AF]" />
            </div>
            <div className="mt-2.5">
              <span className="text-2xl font-black font-mono block">
                {metrics.totalPiezas}
              </span>
              <span className="text-[9px] uppercase font-bold text-emerald-700 bg-emerald-50 px-1 border border-emerald-700/25 inline-block mt-1 font-mono">
                DESPACHOS DEL MES
              </span>
            </div>
          </div>

          {/* Card 2: Total Inversion */}
          <div className="bg-[#E4E3E0] p-4 border border-[#1E40AF] flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#1E40AF]/70">
                INVERSIÓN ACUMULADA
              </span>
              <DollarSign className="w-4 h-4 text-[#1E40AF]" />
            </div>
            <div className="mt-2.5">
              <span className="text-2xl font-black font-mono block">
                ${metrics.totalInversion.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-[9px] uppercase font-bold text-blue-700 bg-blue-50 px-1 border border-blue-700/25 inline-block mt-1 font-mono">
                COSTO DEL PARQUE
              </span>
            </div>
          </div>

          {/* Card 3: Unidad Max Consumo */}
          <div className="bg-[#E4E3E0] p-4 border border-[#1E40AF] flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#1E40AF]/70">
                UNIDAD LÍDER DE CONSUMO
              </span>
              <Truck className="w-4 h-4 text-[#1E40AF]" />
            </div>
            <div className="mt-2.5">
              <span className="text-base font-black truncate max-w-full block font-mono">
                {metrics.maxUnitName}
              </span>
              <span className="text-[10px] text-[#1E40AF] font-bold block">
                Total solicitado: {metrics.maxUnitCant} pzs
              </span>
            </div>
          </div>

          {/* Card 4: Top Repuesto */}
          <div className="bg-[#E4E3E0] p-4 border border-[#1E40AF] flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#1E40AF]/70">
                PRODUCTO MÁS SOLICITADO
              </span>
              <Wrench className="w-4 h-4 text-[#1E40AF]" />
            </div>
            <div className="mt-2.5">
              <span className="text-xs font-black truncate max-w-full block leading-tight text-slate-850 h-5" title={metrics.topRepuestoName || ""}>
                {metrics.topRepuestoName || "Ninguno"}
              </span>
              <span className="text-[10px] text-[#1E40AF] font-bold block mt-1">
                {metrics.topRepuestoName ? `${metrics.topRepuestoCant} piezas asignadas` : "Sin despachos"}
              </span>
            </div>
          </div>

        </div>

        {/* Visualizer (Right Graph Column) */}
        <div className="xl:col-span-7 bg-[#E4E3E0] p-4 border-2 border-[#1E40AF] flex flex-col items-center">
          <div className="w-full flex justify-between items-center mb-1 border-b border-[#1E40AF]/15 pb-2">
            <span className="text-[10px] font-mono font-black text-[#1E40AF] uppercase tracking-wider flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              <span>TOP 5: VEHÍCULOS QUE MÁS PIEZAS SOLICITARON (MES ACTUAL)</span>
            </span>
            <span className="text-[8px] bg-[#1E40AF] text-[#E4E3E0] font-mono font-bold px-1.5 py-0.5">
              D3 VISUALIZATION
            </span>
          </div>

          {/* D3 Render Target */}
          <div className="w-full flex justify-center overflow-x-auto">
            <svg 
              ref={chartRef}
              viewBox="0 0 500 240"
              className="w-full max-w-[500px] h-[240px] font-mono select-none"
              id="svg-d3-analytics"
            />
          </div>

          {/* Instructions interactive helper */}
          <div className="text-[9px] font-mono text-[#1E40AF]/70 text-center uppercase tracking-wide border-t border-[#1E40AF]/15 pt-2.5 w-full">
            💡 <strong className="font-bold underline">Ubicación Activa:</strong> Coloca el cursor en las barras del gráfico para interactuar y ver transiciones de color.
          </div>
        </div>

      </div>

    </div>
  );
}
