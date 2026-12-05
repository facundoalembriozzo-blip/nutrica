import { router } from 'expo-router';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, Switch, TextInput, View } from 'react-native';
import { newId } from '../data/repo';
import { formatTime, type Reminder, validateReminder, ALL_DAYS } from '../domain/reminders';
import { WEEKDAY_SHORT } from '../domain/dates';
import { getPermission, notificationSupport, type PermissionState, requestPermission, rescheduleAll, sendTest } from '../services/notifications';
import { deleteReminder, listReminders, saveReminder } from '../services/reminderStore';
import { useApp } from '../state/app';
import { Body, Button, Eyebrow, Notice, Rule, Screen, Title } from '../ui/kit';
import { C, F, S } from '../ui/theme';

function TimeInput({ value, max, onChange, label }: { value: number; max: number; onChange: (n: number) => void; label: string }) {
  const [txt, setTxt] = useState(String(value).padStart(2, '0'));
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    setTxt(String(value).padStart(2, '0'));
  }
  return (
    <TextInput
      accessibilityLabel={label}
      value={txt}
      onChangeText={(t) => setTxt(t.replace(/\D/g, '').slice(0, 2))}
      onBlur={() => {
        const n = Math.min(max, Math.max(0, Number(txt) || 0));
        onChange(n);
        setTxt(String(n).padStart(2, '0'));
      }}
      keyboardType="number-pad"
      maxLength={2}
      style={{ fontFamily: F.monoMedium, fontSize: 26, color: C.ink, width: 46, textAlign: 'center', borderBottomWidth: 2, borderColor: C.rule, paddingVertical: 2 }}
    />
  );
}

function ReminderEditor({ r, onChange, onDelete }: { r: Reminder; onChange: (r: Reminder) => void; onDelete?: () => void }) {
  const err = validateReminder(r);
  return (
    <View style={{ paddingVertical: S.lg, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {r.kind === 'custom' ? (
          <TextInput value={r.title} onChangeText={(t) => onChange({ ...r, title: t, body: t ? `Recordatorio: ${t}` : r.body })} placeholder="Título del recordatorio" style={{ fontFamily: F.display, fontSize: 22, color: C.ink, flex: 1 }} accessibilityLabel="Título del recordatorio" />
        ) : (
          <Title size={22}>{r.title}</Title>
        )}
        <Switch value={r.enabled} onValueChange={(v) => onChange({ ...r, enabled: v })} trackColor={{ true: C.forest, false: C.rule }} thumbColor={r.enabled ? C.lime : '#fff'} accessibilityLabel={`Activar ${r.title}`} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <TimeInput value={r.hour} max={23} label="Hora" onChange={(h) => onChange({ ...r, hour: h })} />
        <Body size={24}>:</Body>
        <TimeInput value={r.minute} max={59} label="Minutos" onChange={(m) => onChange({ ...r, minute: m })} />
        <Body muted style={{ marginLeft: 8 }}>hs</Body>
        {onDelete ? (
          <Pressable onPress={onDelete} style={{ marginLeft: 'auto' }} accessibilityLabel="Eliminar recordatorio" hitSlop={10}><Trash2 color={C.coral} size={20} /></Pressable>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {ALL_DAYS.map((d) => {
          const on = r.weekdays.includes(d);
          return (
            <Pressable
              key={d}
              onPress={() => onChange({ ...r, weekdays: on ? r.weekdays.filter((x) => x !== d) : [...r.weekdays, d] })}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.forest : 'transparent', borderWidth: 1.5, borderColor: on ? C.forest : C.rule }}
            >
              <Body weight="bold" style={{ color: on ? C.lime : C.inkSoft }}>{WEEKDAY_SHORT[d]}</Body>
            </Pressable>
          );
        })}
      </View>
      {err ? <Body size={13} style={{ color: C.coral }}>{err}</Body> : null}
    </View>
  );
}

export default function Recordatorios() {
  const { db } = useApp();
  const [items, setItems] = useState<Reminder[] | null>(null);
  const [perm, setPerm] = useState<PermissionState>('undetermined');
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    listReminders(db).then(setItems);
    getPermission().then(setPerm);
  }, [db]);

  const persist = useCallback(async (next: Reminder[]) => {
    setItems(next);
    const valid = next.filter((r) => !validateReminder(r));
    for (const r of valid) await saveReminder(db, r);
    let p = await getPermission();
    if (valid.some((r) => r.enabled) && p !== 'granted') p = await requestPermission();
    setPerm(p);
    const n = await rescheduleAll(valid);
    const active = valid.filter((r) => r.enabled).length;
    if (active === 0) setStatus('No hay recordatorios activos.');
    else if (p !== 'granted') setStatus('Sin permiso de notificaciones: activalo en los ajustes del teléfono para recibir los recordatorios.');
    else setStatus(`${active} recordatorio(s) activo(s) · ${n} aviso(s) programado(s).`);
  }, [db]);

  if (!items) return <Screen><View /></Screen>;

  return (
    <Screen>
      <Pressable onPress={() => router.back()} accessibilityLabel="Volver" hitSlop={10}><ArrowLeft color={C.ink} /></Pressable>
      <Eyebrow style={{ marginTop: S.lg }}>Recordatorios</Eyebrow>
      <Title size={32} style={{ marginTop: 4 }}>Un aviso a tiempo</Title>
      <Notice tone={notificationSupport.kind === 'in-app' ? 'warn' : 'info'}>{notificationSupport.description}</Notice>
      {perm === 'denied' ? <Notice tone="warn">Las notificaciones están bloqueadas para NUTRICA. Habilitalas desde los ajustes del sistema.</Notice> : null}

      {items.map((r, i) => (
        <View key={r.id}>
          <Rule />
          <ReminderEditor
            r={r}
            onChange={(nr) => { const next = [...items]; next[i] = nr; void persist(next); }}
            onDelete={r.kind === 'custom' ? async () => { await deleteReminder(db, r.id); void persist(items.filter((x) => x.id !== r.id)); } : undefined}
          />
        </View>
      ))}
      <Rule />
      <Button
        variant="ghost"
        icon={<Plus color={C.forest} size={18} />}
        label="Recordatorio personalizado"
        onPress={() => void persist([...items, { id: `custom-${newId()}`, kind: 'custom', title: 'Tomar agua', body: 'Recordatorio: Tomar agua', hour: 11, minute: 0, weekdays: [...ALL_DAYS], enabled: true }])}
        style={{ marginTop: S.lg }}
      />
      <Button
        variant="lime"
        label="Probar notificación"
        onPress={async () => {
          let p = await getPermission();
          if (p !== 'granted') p = await requestPermission();
          setPerm(p);
          if (p === 'granted') { await sendTest(); setStatus('Notificación de prueba en unos segundos…'); }
          else setStatus('Sin permiso de notificaciones.');
        }}
        style={{ marginTop: 10 }}
      />
      {status ? <Notice>{status}</Notice> : null}
      <Body size={12} muted style={{ marginTop: S.md }}>
        Horarios en tu zona horaria. Activos: {items.filter((r) => r.enabled).map((r) => `${r.title} ${formatTime(r.hour, r.minute)}`).join(' · ') || 'ninguno'}.
      </Body>
    </Screen>
  );
}
