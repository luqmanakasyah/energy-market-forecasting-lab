import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { ForecastInterval } from '../types'
import { formatNumber } from '../lib/format'

type ChartPoint = ForecastInterval & {
  demandBand: [number, number]
  priceBand: [number, number]
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: Array<{ payload: ChartPoint }>
}) {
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
  const data: ChartPoint[] = intervals.map((row) => ({
    ...row,
    demandBand: [row.demandP10, row.demandP90],
    priceBand: [row.priceP10, row.priceP90],
  }))
  const risky = intervals.filter((row) => row.spikeProbability >= 0.45)

  return <div
    className="forecast-chart"
    role="img"
    aria-label="Day-ahead half-hourly demand and USEP forecast with uncertainty intervals"
  >
    <div className="axis-titles"><span>Demand (MW)</span><span>USEP (S$/MWh)</span></div>
    <div className="chart-frame">
      <ResponsiveContainer width="100%" height={350}>
        <ComposedChart data={data} margin={{ top: 34, right: 12, bottom: 4, left: 0 }}>
          <CartesianGrid vertical={false} stroke="#e7edf2" />
          <XAxis
            dataKey="time"
            interval="preserveStartEnd"
            minTickGap={28}
            tickMargin={8}
            tick={{ fill: '#697887', fontSize: 11 }}
            axisLine={{ stroke: '#bac6cf' }}
            tickLine={false}
          />
          <YAxis
            yAxisId="demand"
            width={48}
            domain={['dataMin - 400', 'dataMax + 400']}
            tick={{ fill: '#006f8f', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => formatNumber(value)}
          />
          <YAxis
            yAxisId="price"
            width={48}
            orientation="right"
            domain={[0, 'dataMax + 40']}
            tick={{ fill: '#b84a00', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<ChartTooltip />} />
          <Legend verticalAlign="top" align="left" wrapperStyle={{ fontSize: 12, paddingBottom: 20 }} />
          <Area
            yAxisId="demand"
            type="monotone"
            dataKey="demandBand"
            name="Demand 80% interval"
            stroke="#75d6ea"
            strokeWidth={0.8}
            fill="#bceffc"
            fillOpacity={0.65}
            legendType="rect"
            isAnimationActive={false}
          />
          <Area
            yAxisId="price"
            type="monotone"
            dataKey="priceBand"
            name="USEP 80% interval"
            stroke="#f8bd70"
            strokeWidth={0.8}
            fill="#ffe6c4"
            fillOpacity={0.68}
            legendType="rect"
            isAnimationActive={false}
          />
          <Line
            yAxisId="demand"
            type="monotone"
            dataKey="demandP50"
            name="Demand forecast"
            stroke="#007fa3"
            strokeWidth={2.4}
            dot={false}
            activeDot={{ r: 4 }}
            isAnimationActive={false}
          />
          <Line
            yAxisId="price"
            type="monotone"
            dataKey="priceP50"
            name="USEP forecast"
            stroke="#b84a00"
            strokeWidth={2.1}
            dot={false}
            activeDot={{ r: 4 }}
            isAnimationActive={false}
          />
          {risky.slice(0, 4).map((row) => <ReferenceLine
            key={row.period}
            yAxisId="demand"
            x={row.time}
            stroke="#ef522f"
            strokeDasharray="2 3"
            strokeOpacity={0.45}
          />)}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  </div>
}
