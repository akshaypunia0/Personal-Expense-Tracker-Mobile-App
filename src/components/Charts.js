import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext.js';
import { money, percent } from '../utils/currency.js';
import { IconButton, Txt, serif } from './ui.js';

const RADIUS = 66;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function Donut({ rows, total }) {
  const theme = useTheme();
  let offset = 0;
  return <View style={{ width: 171, height: 171, alignSelf: 'center', justifyContent: 'center', alignItems: 'center' }}
    accessible accessibilityLabel={'Category spending, ' + money(total)}>
    <Svg width={171} height={171} viewBox="0 0 172 172" style={{ position: 'absolute' }}>
      <Circle cx={86} cy={86} r={RADIUS + 13} fill="none" stroke={theme.line} strokeWidth={1} />
      <Circle cx={86} cy={86} r={RADIUS} fill="none" stroke={theme.soft} strokeWidth={19} />
      {rows.map(row => {
        const length = row.spent / total * CIRCUMFERENCE;
        const start = offset;
        offset += length;
        const gap = rows.length > 1 ? Math.min(3.5, length * 0.12) : 0;
        return <Circle key={row.id} cx={86} cy={86} r={RADIUS} rotation={-90} origin="86, 86"
          fill="none" stroke={row.color} strokeWidth={19}
          strokeDasharray={[length - gap, CIRCUMFERENCE + gap]} strokeDashoffset={-start} />;
      })}
    </Svg>
    <Txt style={[serif, { fontSize: 29, maxWidth: 110, textAlign: 'center' }]}
      numberOfLines={1} adjustsFontSizeToFit>{money(total)}</Txt>
    <Txt muted style={{ fontSize: 11, fontWeight: '700', marginTop: 2 }}>TOTAL SPENT</Txt>
  </View>;
}

export function DistributionRows({ rows, total }) {
  const theme = useTheme();
  return rows.map((row, index) => <View key={row.id} style={{
    borderTopWidth: index ? 1 : 0, borderColor: theme.line, flexDirection: 'row',
    minHeight: 45, alignItems: 'center', gap: 8, paddingVertical: 6
  }}>
    <View style={{ height: 10, width: 10, borderRadius: 5, backgroundColor: row.color }} />
    <Txt style={{ flex: 1, fontWeight: '700', fontSize: 13 }}>{row.name}</Txt>
    <Txt adjustsFontSizeToFit numberOfLines={1} style={{ fontWeight: '800', fontSize: 13, maxWidth: '36%' }}>{money(row.spent)}</Txt>
    <Txt muted style={{ minWidth: 54, textAlign: 'right', fontSize: 12 }}>{percent(row.spent / total * 100)}</Txt>
  </View>);
}

export function SpendingBars({ points, monthly, activeMonthLabel }) {
  const theme = useTheme();
  const [selected, setSelected] = useState(null);
  const max = Math.max(0, ...points.map(point => point.amount));
  if (!max) return <View style={{ minHeight: 130, justifyContent: 'center', alignItems: 'center', gap: 6 }}>
    <Txt style={[serif, { fontSize: 30 }]}>{money(0)}</Txt>
    <Txt muted>No expenses in this period</Txt>
  </View>;
  const width = 320;
  const height = 133;
  const slot = width / points.length;
  const barWidth = Math.min(slot - 3, monthly ? 29 : 8);
  const peak = points.findIndex(point => point.amount === max);
  const active = selected ?? peak;
  const point = points[active];

  return <View style={{ gap: 7 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ flex: 1, gap: 3 }}>
        <Txt muted style={{ fontSize: 12 }}>{monthly ? point.label : activeMonthLabel + ' ' + point.label}</Txt>
        <Txt numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 21, fontWeight: '800' }}
          accessibilityLiveRegion="polite">{money(point.amount)}</Txt>
      </View>
      <IconButton icon="chevron-back" label={monthly ? 'Previous chart month' : 'Previous chart day'}
        filled disabled={active === 0} onPress={() => setSelected(Math.max(0, active - 1))} />
      <IconButton icon="chevron-forward" label={monthly ? 'Next chart month' : 'Next chart day'}
        filled disabled={active >= points.length - 1} onPress={() => setSelected(Math.min(points.length - 1, active + 1))} />
    </View>
    <View style={{ aspectRatio: 320 / 158 }}>
      <Svg width="100%" height="100%" viewBox="0 0 320 158">
        <Defs>
          <LinearGradient id="activeBar" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor={theme.primary[0]} />
            <Stop offset="1" stopColor={theme.primary[1]} stopOpacity={0.69} />
          </LinearGradient>
        </Defs>
        {[40, 86, height].map(y => <Line key={y} x1={0} x2={width} y1={y} y2={y}
          stroke={theme.line} strokeWidth={1} />)}
        {points.map(({ label, amount }, index) => {
          const x = slot * index + slot / 2;
          const h = amount ? Math.max(2, amount / max * 113) : 0;
          const showLabel = monthly || [0, 7, 14, 21, points.length - 1].includes(index);
          return <RectGroup key={index} {...{ x, h, height, barWidth, amount, label, showLabel, slot }}
            active={index === active} onPress={() => setSelected(index)} />;
        })}
      </Svg>
    </View>
  </View>;
}

function RectGroup({ x, h, height, barWidth, amount, label, showLabel, slot, active, onPress }) {
  const theme = useTheme();
  return <>
    <Rect x={x - barWidth / 2} y={height - h} width={barWidth} height={h} rx={Math.min(5, barWidth / 2)}
      fill={active ? 'url(#activeBar)' : theme.chart} />
    {showLabel && <SvgText x={x} y={151} textAnchor="middle" fontSize="10" fill={theme.muted}>{label}</SvgText>}
    <Rect x={x - slot / 2} y={15} width={slot} height={height - 1} fill="transparent" onPress={onPress}
      accessible accessibilityRole="button" accessibilityLabel={label + ', ' + money(amount)} />
  </>;
}
