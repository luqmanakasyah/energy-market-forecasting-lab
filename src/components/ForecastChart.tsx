import { Area, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { ForecastInterval } from '../types'
import { formatNumber } from '../lib/format'

type ChartPoint = ForecastInterval & { demandBand: [number, number]; priceBand: [number, number] }

function ChartTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: ChartPoint }> }) {
  if (!active || !payload?.[0]) return null
  const point = payload[0].payload
  return <div className="chart-tooltip">
    <strong>{point.time} SGT · Period {point.period}</strong>
    <span><i className="dot demand" />Demand <b>{formatNumber(point.demandP50)} MW</b></span>
    <span><i className="dot price" />USEP <b>S${formatNumber(point.priceP50)}/MWh</b></span>
    <span>Spike risk <b>{Math.round(point.spikeProbability * 100)}%</b></span>
  </div>
}

export function ForecastChart({ intervals }: { intervals: ForecastInterval[] }) {
  const data: ChartPoint[] = intervals.map((d) => ({ ...d, demandBand: [d.demandP10, d.demandP90], priceBand: [d.priceP10, d.priceP90] }))
  const risky = intervals.filter((d) => d.spikeProbability >= .45)
  return <div className="forecast-chart" role="img" aria-label="Day-ahead half-hourly demand and USEP forecast with uncertainty intervals">
    <div className="axis-titles"><span>Demand (MW)</span><span>USEP (S$/MWh)</span></div>
    <ResponsiveContainer width="100%" height={390}>
      <ComposedChart data={data} margin={{ top: 24, right: 8, bottom: 4, left: -8 }}>
        <CartesianGrid vertical={false} stroke="#e7edf2" />
        <XAxis dataKey="time" interval="preserveStartEnd" minTickGap={28} tickMargin={8} tick={{ fill: '#697887', fontSize: 11 }} axisLine={{ stroke: '#bac6cf' }} tickLine={false} />
        <YAxis yAxisId="demand" domain={['dataMin - 400', 'dataMax + 400']} tick={{ fill: '#008fb7', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatNumber(v)} />
        <YAxis yAxisId="price" orientation="right" domain={[0, 'dataMax + 40']} tick={{ fill: '#d95b00', fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip content={<ChartTooltip />} />
        <Legend verticalAlign="top" align="left" wrapperStyle={{ fontSize: 12, paddingBottom: 20 }} />
        <Area yAxisId="demand" type="monotone" dataKey="demandBand" name="Demand 80% interval" stroke="none" fill="#bceffc" fillOpacity={.65} legendType="rect" />
        <Area yAxisId="price" type="monotone" dataKey="priceBand" name="USEP 80% interval" stroke="none" fill="#ffe6c4" fillOpacity={.68} legendType="rect" />
        <Line yAxisId="demand" type="monotone" dataKey="demandP50" name="Demand forecast" stroke="#00a6d6" strokeWidth={2.4} dot={false} activeDot={{ r: 4 }} />
        <Line yAxisId="price" type="monotone" dataKey="priceP50" name="USEP forecast" stroke="#f36b16" strokeWidth={2.1} dot={false} activeDot={{ r: 4 }} />
        {risky.slice(0, 4).map((d) => <ReferenceLine key={d.period} yAxisId="demand" x={d.time} stroke="#ef522f" strokeDasharray="2 3" strokeOpacity={.45} />)}
      </ComposedChart>
    </ResponsiveContainer>
  </div>
}
