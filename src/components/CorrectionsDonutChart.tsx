import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

interface CorrectionsDonutChartProps {
  correctionsCount: {
    orthotypography: number;
    spelling: number;
    grammar: number;
    style: number;
  };
}

interface DataSlice {
  key: string;
  label: string;
  value: number;
  color: string;
}

export const CorrectionsDonutChart: React.FC<CorrectionsDonutChartProps> = ({ correctionsCount }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const data: DataSlice[] = [
    { key: 'orthotypography', label: 'Typographie', value: correctionsCount.orthotypography, color: '#6366f1' },
    { key: 'spelling', label: 'Orthographe', value: correctionsCount.spelling, color: '#10b981' },
    { key: 'grammar', label: 'Grammaire', value: correctionsCount.grammar, color: '#f59e0b' },
    { key: 'style', label: 'Style', value: correctionsCount.style, color: '#8b5cf6' },
  ].filter(d => d.value > 0);

  const total = data.reduce((sum, d) => sum + d.value, 0);

  useEffect(() => {
    if (!svgRef.current) return;

    const width = 160;
    const height = 160;
    const radius = Math.min(width, height) / 2;
    const innerRadius = radius * 0.65;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const g = svg
      .attr('width', width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${width / 2}, ${height / 2})`);

    const pie = d3.pie<DataSlice>()
      .value(d => d.value)
      .sort(null);

    const arc = d3.arc<d3.PieArcDatum<DataSlice>>()
      .innerRadius(innerRadius)
      .outerRadius(radius - 2);

    const arcHover = d3.arc<d3.PieArcDatum<DataSlice>>()
      .innerRadius(innerRadius)
      .outerRadius(radius + 2);

    const arcs = g.selectAll('.arc')
      .data(pie(data))
      .enter()
      .append('g')
      .attr('class', 'arc');

    arcs.append('path')
      .attr('d', arc)
      .attr('fill', d => d.data.color)
      .attr('stroke', 'white')
      .attr('stroke-width', 1.5)
      .style('transition', 'all 0.2s ease')
      .style('cursor', 'pointer')
      .on('mouseenter', function(_event, d) {
        d3.select(this).transition().duration(150).attr('d', arcHover as any);
      })
      .on('mouseleave', function(_event, d) {
        d3.select(this).transition().duration(150).attr('d', arc as any);
      })
      .append('title')
      .text(d => `${d.data.label}: ${d.data.value} (${Math.round((d.data.value / (total || 1)) * 100)}%)`);

  }, [correctionsCount, total]);

  return (
    <div className="flex items-center gap-4 p-2 bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
      <div className="relative w-[100px] h-[100px] flex items-center justify-center shrink-0">
        <svg ref={svgRef} className="w-[100px] h-[100px] overflow-visible" />
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
          <span className="font-mono text-base font-bold text-slate-900 dark:text-white leading-none">
            {total}
          </span>
          <span className="text-[10px] text-slate-400 font-medium">total</span>
        </div>
      </div>

      <div className="space-y-1 text-xs">
        <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Répartition D3</p>
        {total === 0 ? (
          <p className="text-[11px] text-slate-400 italic">Aucune correction</p>
        ) : (
          data.map((item) => (
            <div key={item.key} className="flex items-center justify-between gap-3 text-[11px]">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                <span>{item.label}</span>
              </span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {item.value} ({Math.round((item.value / total) * 100)}%)
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
