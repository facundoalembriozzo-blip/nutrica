import { router } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { entriesBetween, getGoals } from '../../data/repo';
import { addDays, dayKey, monthName, parseKey, rangeKeys, shortDate, startOfWeek, WEEKDAY_SHORT, weekdayOf } from '../../domain/dates';
import { dailyAverages, entryNutrients, type LogEntry } from '../../domain/log';
import { CORE_KEYS, formatNutrient, NUTRIENT_META, sumProfiles } from '../../domain/nutrients';
import { useQuery } from '../../state/app';
import { Body, Empty, Eyebrow, Num, Rule, Screen, Segmented, Title } from '../../ui/kit';
import { C, F, NUTRIENT_COLOR, S } from '../../ui/theme';

function groupByDate(entries: LogEntry[]): Map<string, LogEntry[]> {
  const m = new Map<string, LogEntry[]>();
  for (const e of entries) m.set(e.date, [...(m.get(e.date) ?? []), e]);
  return m;
}

function Calendar({ month, byDate, today, onPick }: { month: string; byDate: Map<string, LogEntry[]>; today: string; onPick: (d: string) => void }) {
  const { y, m } = parseKey(month);
  const first = `${y}-${String(m).padStart(2, '0')}-01`;
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (weekdayOf(first) + 6) % 7; // semana empieza el lunes
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => addDays(first, i))];
  while (cells.length % 7) cells.push(null);
  return (
    <View>
      <View style={{ flexDirection: 'row' }}>
        {[1, 2, 3, 4, 5, 6, 0].map((d, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center', paddingVertical: 6 }}><Eyebrow>{WEEKDAY_SHORT[d]}</Eyebrow></View>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
            if (!d) return <View key={i} style={{ flex: 1, aspectRatio: 1 }} />;
            const has = byDate.has(d);
            const isToday = d === today;
            const future = d > today;
            return (
              <Pressable key={i} disabled={future} onPress={() => onPick(d)} accessibilityLabel={`${d}${has ? ', con registros' : ''}`} style={{ flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: has ? C.forest : 'transparent', borderWidth: isToday ? 2 : 0, borderColor: C.coral }}>
                  <Num style={{ color: has ? C.lime : future ? C.rule : C.ink }}>{parseKey(d).d}</Num>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function BarChart({ days, values, goal, width }: { days: string[]; values: number[]; goal: number | null; width: number }) {
  const h = 170;
  const pad = 22;
  const max = Math.max(goal ?? 0, ...values, 1) * 1.12;
  const bw = (width - pad) / days.length;
  const y = (v: number) => h - pad - (v / max) * (h - pad - 10);
  return (
    <Svg width={width} height={h}>
      {goal ? <Line x1={0} x2={width} y1={y(goal)} y2={y(goal)} stroke={C.coral} strokeDasharray="5 5" strokeWidth={1.5} /> : null}
      {days.map((d, i) => {
        const v = values[i];
        const x = i * bw + bw * 0.2;
        return (
          <Rect key={d} x={x} y={y(v)} width={bw * 0.6} height={Math.max(h - pad - y(v), v > 0 ? 2 : 0)} rx={5} fill={goal && v > goal * 1.05 ? C.coral : C.forest} />
        );
      })}
      {days.map((d, i) => (
        <SvgText key={`l${d}`} x={i * bw + bw / 2} y={h - 6} fontSize={11} fill={C.inkSoft} textAnchor="middle" fontFamily={F.mono}>
          {WEEKDAY_SHORT[weekdayOf(d)]}
        </SvgText>
      ))}
    </Svg>
  );
}

function TrendChart({ values, width }: { values: (number | null)[]; width: number }) {
  const h = 120;
  const pts = values.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => p.v !== null);
  if (pts.length < 2) return <Body muted>Registrá al menos dos días para ver la evolución.</Body>;
  const max = Math.max(...pts.map((p) => p.v)) * 1.1;
  const x = (i: number) => (i / (values.length - 1)) * (width - 8) + 4;
  const y = (v: number) => h - 8 - (v / max) * (h - 16);
  const d = pts.map((p, k) => `${k === 0 ? 'M' : 'L'}${x(p.i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ');
  return (
    <Svg width={width} height={h}>
      <Line x1={0} x2={width} y1={h - 8} y2={h - 8} stroke={C.rule} />
      <Path d={d} stroke={C.forest} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
      {pts.map((p) => <Rect key={p.i} x={x(p.i) - 3} y={y(p.v) - 3} width={6} height={6} rx={3} fill={C.lime} stroke={C.forest} strokeWidth={1.5} />)}
    </Svg>
  );
}

export default function Historial() {
  const today = dayKey();
  const { width } = useWindowDimensions();
  const chartW = Math.min(width, 520) - 40;
  const [month, setMonth] = useState(today.slice(0, 8) + '01');
  const [range, setRange] = useState<'7' | '30'>('7');
  const from = addDays(today, -59);
  const { data } = useQuery(async (db) => {
    const { y, m } = parseKey(month);
    const mStart = month;
    const mEnd = addDays(`${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01`, -1);
    const lo = mStart < from ? mStart : from;
    const hi = mEnd > today ? mEnd : today;
    return { entries: await entriesBetween(db, lo, hi), goals: await getGoals(db) };
  }, [month]);

  if (!data) return <Screen><View /></Screen>;
  const byDate = groupByDate(data.entries);
  const weekStart = startOfWeek(today);
  const weekDays = rangeKeys(weekStart, addDays(weekStart, 6));
  const weekKcal = weekDays.map((d) => sumProfiles((byDate.get(d) ?? []).map(entryNutrients)).totals.kcal);
  const n = Number(range);
  const rangeDays = rangeKeys(addDays(today, -(n - 1)), today).map((d) => ({ date: d, entries: byDate.get(d) ?? [] }));
  const avg = dailyAverages(rangeDays);
  const trendDays = rangeKeys(addDays(today, -29), today);
  const trend = trendDays.map((d) => (byDate.has(d) ? sumProfiles(byDate.get(d)!.map(entryNutrients)).totals.kcal : null));
  const { y, m } = parseKey(month);

  return (
    <Screen>
      <Eyebrow>Historial</Eyebrow>
      <Title size={34} style={{ marginTop: 4 }}>Tu recorrido</Title>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: S.xl }}>
        <Pressable onPress={() => setMonth(m === 1 ? `${y - 1}-12-01` : `${y}-${String(m - 1).padStart(2, '0')}-01`)} accessibilityLabel="Mes anterior" hitSlop={10}><ChevronLeft color={C.ink} /></Pressable>
        <Title size={22} italic style={{ textTransform: 'capitalize' }}>{monthName(m)} {y}</Title>
        <Pressable disabled={month >= today.slice(0, 8) + '01'} onPress={() => setMonth(m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`)} accessibilityLabel="Mes siguiente" hitSlop={10} style={{ opacity: month >= today.slice(0, 8) + '01' ? 0.25 : 1 }}><ChevronRight color={C.ink} /></Pressable>
      </View>
      <Calendar month={month} byDate={byDate} today={today} onPick={(d) => router.push({ pathname: '/diario', params: { date: d } })} />

      <View style={{ marginTop: S.xxl }}>
        <Title size={24}>Esta semana</Title>
        <Body size={13} muted>Energía por día {data.goals.kcal ? '· la línea punteada es tu objetivo' : ''}</Body>
        <View style={{ marginTop: S.md }}>
          {weekKcal.some((v) => v > 0) ? <BarChart days={weekDays} values={weekKcal} goal={data.goals.kcal} width={chartW} /> : <Empty title="Semana sin registros" body="Los gráficos se arman solo con lo que registrás." />}
        </View>
      </View>

      <View style={{ marginTop: S.xxl }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title size={24}>Promedios</Title>
          <Segmented options={[{ key: '7', label: '7 días' }, { key: '30', label: '30 días' }]} value={range} onChange={setRange} />
        </View>
        {avg.averages ? (
          <>
            <Body size={13} muted style={{ marginBottom: 8 }}>
              Calculado sobre {avg.daysWithData} día{avg.daysWithData === 1 ? '' : 's'} con registros (los días sin datos no cuentan como cero).
            </Body>
            {CORE_KEYS.map((k) => (
              <View key={k}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 9 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: NUTRIENT_COLOR[k] }} />
                    <Body>{NUTRIENT_META[k].label}</Body>
                  </View>
                  <Num>{formatNutrient(k, avg.averages![k])}{data.goals[k] ? <Num style={{ color: C.inkFaint }}> / {formatNutrient(k, data.goals[k])}</Num> : null}</Num>
                </View>
                <Rule />
              </View>
            ))}
          </>
        ) : (
          <Empty title="Sin datos en este período" />
        )}
      </View>

      <View style={{ marginTop: S.xxl }}>
        <Title size={24}>Evolución · 30 días</Title>
        <Body size={13} muted style={{ marginBottom: 8 }}>
          Kcal por día registrado, del {shortDate(trendDays[0])} al {shortDate(today)}.
        </Body>
        <TrendChart values={trend} width={chartW} />
      </View>
    </Screen>
  );
}
