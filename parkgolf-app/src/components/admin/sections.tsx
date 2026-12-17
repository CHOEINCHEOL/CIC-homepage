import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { Field } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Card, Chip, PrimaryButton, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { coursePar, type Course, type Facility, type Hole, type ParkContent } from '@/data/park';
import { useTheme } from '@/hooks/use-theme';
import { toDateKey } from '@/lib/date';
import { pickPhoto } from '@/lib/pick-photo';
import { serverMode } from '@/lib/supabase';
import { useParkContent } from '@/store/park-content';
import { useReservations } from '@/store/reservations';

type EditorProps = {
  draft: ParkContent;
  update: (fn: (d: ParkContent) => ParkContent) => void;
};

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const numText = (n: number) => (Number.isFinite(n) ? String(n) : '');
const toInt = (s: string) => (s.trim() === '' ? NaN : parseInt(s.replace(/[^\d]/g, ''), 10));
const useSetFacility = (update: EditorProps['update']) => (patch: Partial<Facility>) =>
  update((d) => ({ ...d, facility: { ...d.facility, ...patch } }));

function Half({ children }: { children: ReactNode }) {
  return <View style={{ flex: 1 }}>{children}</View>;
}

function Divider() {
  const theme = useTheme();
  return <View style={{ height: 1, backgroundColor: theme.border, marginVertical: Spacing.one }} />;
}

/* ───────────── 기본정보 ───────────── */
export function FacilityEditor({ draft, update }: EditorProps) {
  const f = draft.facility;
  const set = useSetFacility(update);

  return (
    <Card style={{ gap: Spacing.three }}>
      <SectionTitle>시설 기본정보</SectionTitle>
      <Field label="시설명" value={f.name} onChangeText={(name) => set({ name })} />
      <Field label="운영 기관" value={f.operator} onChangeText={(operator) => set({ operator })} />
      <Field label="주소" value={f.address} onChangeText={(address) => set({ address })} multiline />
      <Field label="문의·예약 전화" value={f.phone} onChangeText={(phone) => set({ phone })} keyboardType="phone-pad" />
      <Field label="주차" value={f.parking} onChangeText={(parking) => set({ parking })} />
      <Field label="공식 안내 주소(URL)" value={f.officialUrl} onChangeText={(officialUrl) => set({ officialUrl })} autoCapitalize="none" />

      <View style={{ flexDirection: 'row', gap: Spacing.two }}>
        <Half>
          <Field label="1조 최대 인원" value={numText(f.maxPerSlot)} onChangeText={(t) => set({ maxPerSlot: toInt(t) })} keyboardType="number-pad" maxLength={1} />
        </Half>
        <Half>
          <Field label="티타임 간격(분)" value={numText(f.slotMinutes)} onChangeText={(t) => set({ slotMinutes: toInt(t) })} keyboardType="number-pad" maxLength={2} />
        </Half>
      </View>

      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">앱으로 예약 받기</ThemedText>
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          <Chip label="받지 않음 (전화만)" selected={!f.onlineBooking} onPress={() => set({ onlineBooking: false })} style={{ flex: 1 }} />
          <Chip label="받음" selected={f.onlineBooking} onPress={() => set({ onlineBooking: true })} style={{ flex: 1 }} />
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          서버 연결 전에는 앱 예약이 이 기기 안에서만 저장됩니다. 실제 운영은 서버 연결 후 켜 주세요.
        </ThemedText>
      </View>
    </Card>
  );
}

/* ───────────── 운영시간·휴장 ───────────── */
export function HoursEditor({ draft, update }: EditorProps) {
  const f = draft.facility;
  const set = useSetFacility(update);
  const [newDate, setNewDate] = useState('');
  const [newReason, setNewReason] = useState('임시 휴장');

  const setSession = (seasonId: string, idx: number, key: 'start' | 'end', value: string) =>
    set({
      seasons: f.seasons.map((s) =>
        s.id !== seasonId ? s : { ...s, sessions: s.sessions.map((x, i) => (i === idx ? { ...x, [key]: value } : x)) },
      ),
    });

  const setBlock = (id: string, patch: Partial<Facility['blocks'][number]>) =>
    set({ blocks: f.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)) });

  return (
    <View style={{ gap: Spacing.three }}>
      <Card style={{ gap: Spacing.three }}>
        <SectionTitle>계절별 운영시간</SectionTitle>
        <ThemedText type="small" themeColor="textSecondary">
          오전·오후 사이는 코스 정비 시간으로 표시됩니다. 24시간 형식(예: 09:00)으로 적어 주세요.
        </ThemedText>
        {f.seasons.map((s) => (
          <View key={s.id} style={{ gap: Spacing.two }}>
            <ThemedText style={{ fontWeight: 800 }}>{s.label}</ThemedText>
            {s.sessions.map((x, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: Spacing.two }}>
                <Half>
                  <Field label={`${i === 0 ? '오전' : '오후'} 시작`} value={x.start} onChangeText={(v) => setSession(s.id, i, 'start', v)} maxLength={5} />
                </Half>
                <Half>
                  <Field label="끝" value={x.end} onChangeText={(v) => setSession(s.id, i, 'end', v)} maxLength={5} />
                </Half>
              </View>
            ))}
            <Divider />
          </View>
        ))}
      </Card>

      <Card style={{ gap: Spacing.three }}>
        <SectionTitle>정기 휴장</SectionTitle>
        <ThemedText type="smallBold">쉬는 요일</ThemedText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
          <Chip label="없음" selected={f.closedWeekday === null} onPress={() => set({ closedWeekday: null })} />
          {WEEKDAYS.map((w, i) => (
            <Chip key={w} label={w} selected={f.closedWeekday === i} onPress={() => set({ closedWeekday: i })} style={{ minWidth: 52 }} />
          ))}
        </View>
        {f.seasonClosed ? (
          <View style={{ flexDirection: 'row', gap: Spacing.two }}>
            <Half>
              <Field label="매년 휴장 시작(월-일)" value={f.seasonClosed.from} onChangeText={(from) => set({ seasonClosed: { ...f.seasonClosed!, from } })} maxLength={5} placeholder="03-01" />
            </Half>
            <Half>
              <Field label="끝(월-일)" value={f.seasonClosed.to} onChangeText={(to) => set({ seasonClosed: { ...f.seasonClosed!, to } })} maxLength={5} placeholder="04-30" />
            </Half>
          </View>
        ) : null}
        <Chip
          label={f.seasonClosed ? '매년 휴장 기간 없애기' : '+ 매년 휴장 기간 넣기'}
          onPress={() => set({ seasonClosed: f.seasonClosed ? null : { from: '03-01', to: '04-30', reason: '잔디 보호 정기 휴장' } })}
        />
      </Card>

      <Card style={{ gap: Spacing.three }}>
        <SectionTitle>공휴일·임시 휴장일</SectionTitle>
        <ThemedText type="small" themeColor="textSecondary">
          법정공휴일(일요일 제외)과 비·행사로 쉬는 날을 넣어 주세요. 넣은 날은 예약할 수 없습니다.
        </ThemedText>
        {[...f.closedDates].sort((a, b) => a.date.localeCompare(b.date)).map((c) => (
          <View key={c.date} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
            <ThemedText style={{ flex: 1 }}>
              {c.date} · {c.reason}
            </ThemedText>
            <Chip label="삭제" onPress={() => set({ closedDates: f.closedDates.filter((x) => x.date !== c.date) })} />
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          <Half>
            <Field label="날짜" value={newDate} onChangeText={setNewDate} placeholder={toDateKey(new Date())} maxLength={10} />
          </Half>
          <Half>
            <Field label="사유" value={newReason} onChangeText={setNewReason} />
          </Half>
        </View>
        <PrimaryButton
          tone="ghost"
          label="휴장일 추가"
          disabled={!/^\d{4}-\d{2}-\d{2}$/.test(newDate) || f.closedDates.some((c) => c.date === newDate)}
          onPress={() => {
            set({ closedDates: [...f.closedDates, { date: newDate, reason: newReason.trim() || '임시 휴장' }] });
            setNewDate('');
          }}
        />
      </Card>

      <Card style={{ gap: Spacing.three }}>
        <SectionTitle>일반 예약 마감 시간 (강습 등)</SectionTitle>
        {f.blocks.map((b) => (
          <View key={b.id} style={{ gap: Spacing.two }}>
            <Field label="사유" value={b.reason} onChangeText={(reason) => setBlock(b.id, { reason })} />
            <View style={{ flexDirection: 'row', gap: Spacing.two }}>
              <Half>
                <Field label="기간 시작" value={b.from} onChangeText={(from) => setBlock(b.id, { from })} maxLength={10} />
              </Half>
              <Half>
                <Field label="기간 끝" value={b.to} onChangeText={(to) => setBlock(b.id, { to })} maxLength={10} />
              </Half>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
              {WEEKDAYS.map((w, i) => (
                <Chip
                  key={w}
                  label={w}
                  selected={b.weekdays.includes(i)}
                  onPress={() => setBlock(b.id, { weekdays: b.weekdays.includes(i) ? b.weekdays.filter((x) => x !== i) : [...b.weekdays, i].sort() })}
                  style={{ minWidth: 52 }}
                />
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: Spacing.two }}>
              <Half>
                <Field label="시작 시각" value={b.start} onChangeText={(start) => setBlock(b.id, { start })} maxLength={5} />
              </Half>
              <Half>
                <Field label="끝 시각" value={b.end} onChangeText={(end) => setBlock(b.id, { end })} maxLength={5} />
              </Half>
            </View>
            <Chip label="이 마감 규칙 삭제" onPress={() => set({ blocks: f.blocks.filter((x) => x.id !== b.id) })} />
            <Divider />
          </View>
        ))}
        <Chip
          label="+ 마감 규칙 추가"
          onPress={() => {
            const today = toDateKey(new Date());
            set({ blocks: [...f.blocks, { id: `b${Date.now().toString(36)}`, from: today, to: today, weekdays: [], start: '14:00', end: '16:00', reason: '행사' }] });
          }}
        />
      </Card>
    </View>
  );
}

/* ───────────── 요금 ───────────── */
export function FeesEditor({ draft, update }: EditorProps) {
  const f = draft.facility;
  const set = useSetFacility(update);
  const setFee = (i: number, patch: Partial<Facility['fees'][number]>) => set({ fees: f.fees.map((x, j) => (j === i ? { ...x, ...patch } : x)) });

  return (
    <Card style={{ gap: Spacing.three }}>
      <SectionTitle>이용요금 (1인 1회)</SectionTitle>
      {f.fees.map((fee, i) => (
        <View key={i} style={{ gap: Spacing.two }}>
          <Field label={`구분 ${i + 1}`} value={fee.label} onChangeText={(label) => setFee(i, { label })} />
          <View style={{ flexDirection: 'row', gap: Spacing.two }}>
            <Half>
              <Field label="요금" value={fee.price} onChangeText={(price) => setFee(i, { price })} />
            </Half>
            <Half>
              <Field label="할인" value={fee.discount} onChangeText={(discount) => setFee(i, { discount })} />
            </Half>
            <Half>
              <Field label="군민" value={fee.resident} onChangeText={(resident) => setFee(i, { resident })} />
            </Half>
          </View>
          <Chip label="이 줄 삭제" onPress={() => set({ fees: f.fees.filter((_, j) => j !== i) })} />
          <Divider />
        </View>
      ))}
      <Chip label="+ 요금 구분 추가" onPress={() => set({ fees: [...f.fees, { label: '', price: '', discount: '', resident: '' }] })} />
      <Field label="요금 안내 문구" value={f.feeNote} onChangeText={(feeNote) => set({ feeNote })} multiline />
    </Card>
  );
}

/* ───────────── 공지 ───────────── */
export function NoticesEditor({ draft, update }: EditorProps) {
  const theme = useTheme();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tag, setTag] = useState('공지');
  const [warn, setWarn] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | undefined>();
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const add = () => {
    update((d) => ({
      ...d,
      notices: [
        { id: `n${Date.now().toString(36)}`, date: toDateKey(new Date()), tag: tag.trim() || '공지', warn, title: title.trim(), body: body.trim(), photoUri },
        ...d.notices,
      ],
    }));
    setTitle('');
    setBody('');
    setWarn(false);
    setPhotoUri(undefined);
  };

  const setNotice = (id: string, patch: Partial<ParkContent['notices'][number]>) =>
    update((d) => ({ ...d, notices: d.notices.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));

  return (
    <View style={{ gap: Spacing.three }}>
      <Card style={{ gap: Spacing.three }}>
        <SectionTitle>새 공지 쓰기</SectionTitle>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
          {['공지', '예약', '운영 시간', '휴장', '이용 안내'].map((t) => (
            <Chip key={t} label={t} selected={tag === t} onPress={() => setTag(t)} />
          ))}
        </View>
        <Field label="제목" value={title} onChangeText={setTitle} />
        <Field label="내용" value={body} onChangeText={setBody} multiline />
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          <Chip label="일반" selected={!warn} onPress={() => setWarn(false)} style={{ flex: 1 }} />
          <Chip label="⚠ 주의 (노란색)" selected={warn} onPress={() => setWarn(true)} style={{ flex: 1 }} />
        </View>
        {photoUri ? <Image source={{ uri: photoUri }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 12 }} /> : null}
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          <Chip
            label={uploading ? '올리는 중…' : photoUri ? '사진 바꾸기' : '사진 올리기'}
            disabled={uploading}
            onPress={async () => {
              setUploading(true);
              setPhotoError(null);
              try {
                setPhotoUri((await pickPhoto()) ?? photoUri);
              } catch (e) {
                setPhotoError((e as Error).message);
              } finally {
                setUploading(false);
              }
            }}
          />
          {photoUri ? <Chip label="사진 빼기" onPress={() => setPhotoUri(undefined)} /> : null}
        </View>
        {photoError ? <ThemedText style={{ color: theme.danger }}>{photoError}</ThemedText> : null}
        <PrimaryButton label="공지 목록에 추가" onPress={add} disabled={!title.trim() || uploading} />
        <ThemedText type="small" themeColor="textSecondary">
          추가한 뒤 아래 &apos;저장하고 게시하기&apos;를 눌러야 이용자에게 보입니다.
        </ThemedText>
      </Card>

      <Card>
        <SectionTitle>등록된 공지 ({draft.notices.length}건)</SectionTitle>
        {draft.notices.length === 0 ? <ThemedText themeColor="textSecondary">공지가 없습니다.</ThemedText> : null}
        {draft.notices.map((n) => (
          <View key={n.id} style={{ gap: Spacing.two, paddingVertical: Spacing.two, borderTopWidth: 1, borderTopColor: theme.border }}>
            <ThemedText type="small" themeColor="textSecondary">
              {n.date} · {n.tag}
              {n.photoUri ? ' · 사진 있음' : ''}
            </ThemedText>
            <Field label="제목" value={n.title} onChangeText={(t) => setNotice(n.id, { title: t })} />
            <Field label="내용" value={n.body} multiline onChangeText={(t) => setNotice(n.id, { body: t })} />
            <View style={{ flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' }}>
              <Chip label={n.warn ? '⚠ 주의 표시 끄기' : '⚠ 주의 표시 켜기'} onPress={() => setNotice(n.id, { warn: !n.warn })} />
              <Chip label="이 공지 삭제" onPress={() => update((d) => ({ ...d, notices: d.notices.filter((x) => x.id !== n.id) }))} />
            </View>
          </View>
        ))}
      </Card>
    </View>
  );
}

/* ───────────── 코스 ───────────── */
export function CoursesEditor({ draft, update }: EditorProps) {
  const theme = useTheme();
  const { reservations } = useReservations();
  const [selectedId, setSelectedId] = useState(draft.courses[0]?.id ?? '');
  const course = draft.courses.find((c) => c.id === selectedId) ?? draft.courses[0];
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const setCourse = (patch: Partial<Course>) =>
    update((d) => ({ ...d, courses: d.courses.map((c) => (c.id === course.id ? { ...c, ...patch } : c)) }));
  const setHole = (no: number, patch: Partial<Hole>) => setCourse({ holes: course.holes.map((h) => (h.no === no ? { ...h, ...patch } : h)) });

  const addCourse = () => {
    const used = new Set(draft.courses.map((c) => c.id));
    const id = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find((ch) => !used.has(ch)) ?? `C${Date.now()}`;
    const holes: Hole[] = Array.from({ length: 9 }, (_, i) => ({ no: i + 1, par: 3 }));
    update((d) => ({ ...d, courses: [...d.courses, { id, name: `${id}코스`, description: '9홀', holes }] }));
    setSelectedId(id);
  };

  const removeCourse = () => {
    if (reservations.some((r) => r.courseId === course.id)) {
      setDeleteError('이 코스에 예약이 있어 삭제할 수 없습니다. 예약을 먼저 정리해 주세요.');
      return;
    }
    update((d) => ({ ...d, courses: d.courses.filter((c) => c.id !== course.id) }));
    setSelectedId(draft.courses.find((c) => c.id !== course.id)?.id ?? '');
    setDeleteError(null);
  };

  return (
    <View style={{ gap: Spacing.three }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
        {draft.courses.map((c) => (
          <Chip key={c.id} label={c.name || c.id} selected={c.id === course?.id} onPress={() => { setSelectedId(c.id); setDeleteError(null); }} />
        ))}
        <Chip label="+ 코스 추가" onPress={addCourse} />
      </View>

      {course ? (
        <Card style={{ gap: Spacing.three }}>
          <SectionTitle>
            {course.name} · 기준 {coursePar(course)}타
          </SectionTitle>
          <Field label="코스 이름" value={course.name} onChangeText={(name) => setCourse({ name })} />
          <Field label="코스 설명" value={course.description} onChangeText={(description) => setCourse({ description })} />

          {course.photoUri ? <Image source={{ uri: course.photoUri }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 12 }} /> : null}
          <View style={{ flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' }}>
            <Chip
              label={uploading ? '올리는 중…' : course.photoUri ? '코스 사진 바꾸기' : '코스 사진 올리기'}
              disabled={uploading}
              onPress={async () => {
                setUploading(true);
                setDeleteError(null);
                try {
                  const uri = await pickPhoto();
                  if (uri) setCourse({ photoUri: uri });
                } catch (e) {
                  setDeleteError((e as Error).message);
                } finally {
                  setUploading(false);
                }
              }}
            />
            {course.photoUri ? <Chip label="사진 빼기" onPress={() => setCourse({ photoUri: undefined })} /> : null}
          </View>

          <ThemedText type="smallBold">홀별 기준 타수 (점수표에 반영)</ThemedText>
          {course.holes.map((h) => (
            <View key={h.no} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderTopWidth: 1, borderTopColor: theme.border, paddingTop: Spacing.two }}>
              <ThemedText type="smallBold" style={{ width: 52 }}>
                {h.no}홀
              </ThemedText>
              {([3, 4, 5] as const).map((p) => (
                <Chip key={p} label={`${p}타`} selected={h.par === p} onPress={() => setHole(h.no, { par: p })} style={{ flex: 1, paddingHorizontal: Spacing.one }} />
              ))}
            </View>
          ))}

          {deleteError ? (
            <ThemedText type="smallBold" style={{ color: theme.danger }}>
              {deleteError}
            </ThemedText>
          ) : null}
          <Chip label="이 코스 삭제" onPress={removeCourse} />
        </Card>
      ) : (
        <ThemedText themeColor="textSecondary">코스가 없습니다. 코스를 추가해 주세요.</ThemedText>
      )}
    </View>
  );
}

/* ───────────── 관리자 암호 변경 ───────────── */
export function PinEditor() {
  const { changePin } = useParkContent();
  const theme = useTheme();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <Card style={{ gap: Spacing.three }}>
      <SectionTitle>관리자 암호 변경</SectionTitle>
      <Field label="현재 암호" value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" />
      <Field
        label={serverMode ? '새 암호 (8자 이상)' : '새 암호 (숫자 4~8자리)'}
        value={next}
        onChangeText={setNext}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
      />
      {msg ? (
        <ThemedText type="smallBold" style={{ color: msg.ok ? theme.primary : theme.danger }}>
          {msg.text}
        </ThemedText>
      ) : null}
      <PrimaryButton
        label={busy ? '바꾸는 중…' : '암호 바꾸기'}
        onPress={async () => {
          setBusy(true);
          const err = await changePin(current, next);
          setBusy(false);
          setMsg(err ? { ok: false, text: err } : { ok: true, text: '암호를 바꿨습니다.' });
          if (!err) {
            setCurrent('');
            setNext('');
          }
        }}
        disabled={!current || !next || busy}
      />
      <ThemedText type="small" themeColor="textSecondary">
        {serverMode
          ? '암호는 서버(Supabase)가 확인합니다. 앱 안에는 암호가 저장되지 않습니다.'
          : '기기 안 모드의 암호는 이 기기에서만 확인하는 개발용 잠금입니다. 실제 운영은 서버를 연결해 주세요.'}
      </ThemedText>
    </Card>
  );
}
