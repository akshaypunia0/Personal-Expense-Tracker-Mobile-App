import { useState } from 'react';
import { View } from 'react-native';
import { Total } from '../../src/components/BudgetCard.js';
import { DistributionRows, Donut, SpendingBars } from '../../src/components/Charts.js';
import MonthSelector from '../../src/components/MonthSelector.js';
import { CategoryBadge } from '../../src/components/TransactionItem.js';
import { Card, DataGate, Empty, Heading, Icon, Screen, SectionTitle, Segments, Txt } from '../../src/components/ui.js';
import { useApp } from '../../src/context/AppContext.js';
import { ensureDistinctColors } from '../../src/constants/categories.js';
import { useTheme } from '../../src/context/ThemeContext.js';
import { money, percent } from '../../src/utils/currency.js';
import { monthLabel } from '../../src/utils/date.js';

function Comparison({ points }) {
  const theme = useTheme();
  return <Card style={{ paddingVertical: 7 }}>
    {points.map((point, index) => {
      const previous = points[index - 1];
      const delta = previous ? point.amount - previous.amount : 0;
      const deltaColor = delta > 0 ? theme.danger : delta < 0 ? theme.positive : theme.muted;
      return <View key={point.key} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48,
        paddingVertical: 6, gap: 9, borderColor: theme.line, borderTopWidth: index ? 1 : 0 }}>
        <Txt style={{ flex: 1, fontSize: 13, fontWeight: '700' }}>{monthLabel(point.key)}</Txt>
        <Txt adjustsFontSizeToFit numberOfLines={1} style={{ flex: 0.8, textAlign: 'right', fontSize: 13, fontWeight: '800' }}>
          {money(point.amount)}
        </Txt>
        <View style={{ flex: 0.8, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 3 }}>
          {!!delta && <Icon name={delta > 0 ? 'arrow-up' : 'arrow-down'} size={13} color={deltaColor} />}
          <Txt adjustsFontSizeToFit numberOfLines={1} style={{ fontSize: 12, fontWeight: '700', color: deltaColor, flexShrink: 1 }}
            accessibilityLabel={!previous ? 'First month in comparison' : delta === 0 ? 'No change'
              : (delta > 0 ? 'Increased by ' : 'Decreased by ') + money(Math.abs(delta))}>
            {!previous ? '—' : delta ? money(Math.abs(delta)) : 'No change'}
          </Txt>
        </View>
      </View>;
    })}
  </Card>;
}

export default function Analytics() {
  const [scale, setScale] = useState('daily');
  const { month } = useApp();
  const theme = useTheme();

  return <Screen>
    <Heading title="Insights" icon="pie-chart-outline" />
    <MonthSelector />
    <DataGate>{({ summary, breakdown, daily, monthly }) => {
      const rows = ensureDistinctColors(breakdown);
      return <>
        <View style={{ gap: 3 }}>
          <SectionTitle title="Monthly overview" />
          <Card style={{ gap: 15, paddingVertical: 19 }}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Total label="Total budget" amount={summary.totalBudget} />
              <Total label="Total spent" amount={summary.totalExpenses} />
            </View>
            <View style={{ height: 1, backgroundColor: theme.line }} />
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Total label="Remaining" amount={summary.remainingBalance} danger={summary.remainingBalance < 0} />
              <View style={{ flex: 1, gap: 4 }}>
                <Txt muted style={{ fontSize: 12, fontWeight: '600' }}>Budget used</Txt>
                <Txt style={{ fontSize: 19, fontWeight: '800' }}>{percent(summary.utilization)}</Txt>
              </View>
            </View>
          </Card>
        </View>
        <View style={{ gap: 3 }}>
          <SectionTitle title="Spending by category" />
          {rows.length ? <Card style={{ gap: 9 }}>
            <Donut rows={rows} total={summary.totalExpenses} />
            <View style={{ backgroundColor: theme.soft, borderRadius: 15, flexDirection: 'row',
              alignItems: 'center', padding: 9, gap: 9 }}>
              <CategoryBadge icon={rows[0].icon} color={rows[0].color} size={37} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt muted style={{ fontSize: 11 }}>Highest spending category</Txt>
                <Txt style={{ fontWeight: '800' }}>{rows[0].name}</Txt>
              </View>
              <Txt adjustsFontSizeToFit numberOfLines={1} style={{ fontSize: 13, fontWeight: '800', maxWidth: '36%' }}>
                {money(rows[0].spent)}
              </Txt>
            </View>
            <View><DistributionRows rows={rows} total={summary.totalExpenses} /></View>
          </Card> : <Empty icon="pie-chart-outline" title="No spending to break down"
            description="Category totals will appear after you record an expense." />}
        </View>
        <View style={{ gap: 3 }}>
          <SectionTitle title="Spending trend" />
          <Card style={{ gap: 13 }}>
            <Segments value={scale} options={[['daily', 'Daily'], ['monthly', 'Monthly']]} onChange={setScale} />
            <SpendingBars key={month + scale} points={scale === 'daily' ? daily : monthly} monthly={scale === 'monthly'}
              activeMonthLabel={monthLabel(month, true)} />
          </Card>
        </View>
        <View style={{ gap: 3 }}>
          <SectionTitle title="Six-month comparison" />
          <Txt muted style={{ fontSize: 13, marginBottom: 2 }}>Compared with the previous month</Txt>
          <Comparison points={monthly} />
        </View>
      </>;
    }}</DataGate>
  </Screen>;
}
