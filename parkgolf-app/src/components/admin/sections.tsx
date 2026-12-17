import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';

import { Field } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Card, Chip, PrimaryButton, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { coursePar, type Course, type Hole, type ParkContent } from '@/data/park';
import { useTheme } from '@/hooks/use-theme';
import { toDateKey } from '@/lib/date';
import { pickPhoto } from '@/lib/pick-photo';
import { useParkContent } from '@/store/park-content';
import { useReservations } from '@/store/reservations';

type EditorProps = {
  draft: ParkContent;
  update: (fn: (d: ParkContent) => ParkContent) => void;
};

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const numText = (n: number) => (Number.isFinite(n) ? String(n) : '');
const toInt = (s: string) => (s.trim() === '' ? NaN : parseInt(s.replace(/[^\d]/g, ''), 10));

/* ───────────── 기본정보 ───────────── */
export function FacilityEditor({ draft, update }: EditorProps) {
  const f = draft.facility;
  const set = (patch: Partial<ParkContent['facility']>) =>
    update((d) => ({ ...d, facility: { ...d.facility, ...patch } }));

  return (
    <Card style={{ gap: Spacing.three }}>
      <SectionTitle>시설 기본정보</SectionTitle>
      <Field label="시설명" value={f.name} onChangeText={(name) => set({ name })} />
      <Field label="주소" value={f.address} onChangeText={(address) => set({ address })} />
      <Field label="문의 전화" value={f.phone} onChangeText={(phone) => set({ phone })} keyboardType="phone-pad" />
      <View style={{ flexDirection: 'row', gap: Spacing.two }}>
        <View style={{ flex: 1 }}>
          <Field label="개장" value={f.openTime} onChangeText={(openTime) => set({ openTime })} placeholder="07:00" maxLength={5} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="마감" value={f.closeTime} onChangeText={(closeTime) => set({ closeTime })} placeholder="17:00" maxLength={5} />
        </View>
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        마지막 티타임은 마감 2시간 전입니다.
      </ThemedText>

      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">정기 휴장 요일</ThemedText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
          <Chip label="없음" selected={f.closedWeekday === null} onPress={() => set({ closedWeekday: null })} />
          {WEEKDAYS.map((w, i) => (
            <Chip key={w} label={w} selected={f.closedWeekday === i} onPress={() => set({ closedWeekday: i })} style={{ minWidth: 48 }} />
          ))}
        </View>
      </View>
      <Field label="휴장 안내 문구" value={f.closedNote} onChangeText={(closedNote) => set({ closedNote })} />

      <View style={{ flexDirection: 'row', gap: Spacing.two }}>
        <View style={{ flex: 1 }}>
          <Field
            label="1조 최대 인원"
            value={numText(f.maxPerSlot)}
            onChangeText={(t) => set({ maxPerSlot: toInt(t) })}
            keyboardType="number-pad"
            maxLength={1}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Field
            label="티타임 간격(분)"
            value={numText(f.slotMinutes)}
            onChangeText={(t) => set({ slotMinutes: toInt(t) })}
            keyboardType="number-pad"
            maxLength={2}
          />
        </View>
      </View>
    </Card>
  );
}

/* ───────────── 요금 ───────────── */
export function FeesEditor({ draft, update }: EditorProps) {
  const fees = draft.facility.fees;
  const setFees = (next: typeof fees) => update((d) => ({ ...d, facility: { ...d.facility, fees: next } }));

  return (
    <Card style={{ gap: Spacing.three }}>
      <SectionTitle>이용요금 (1인 1회)</SectionTitle>
      {fees.map((fee, i) => (
        <View key={i} style={{ gap: Spacing.two, paddingBottom: Spacing.two }}>
          <View style={{ flexDirection: 'row', gap: Spacing.two }}>
            <View style={{ flex: 1 }}>
              <Field
                label={`구분 ${i + 1}`}
                value={fee.label}
                onChangeText={(label) => setFees(fees.map((x, j) => (j === i ? { ...x, label } : x)))}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="요금"
                value={fee.price}
                onChangeText={(price) => setFees(fees.map((x, j) => (j === i ? { ...x, price } : x)))}
                placeholder="예: 2,000원"
              />
            </View>
          </View>
          <Chip label="이 줄 삭제" onPress={() => setFees(fees.filter((_, j) => j !== i))} />
        </View>
      ))}
      <Chip label="+ 요금 구분 추가" onPress={() => setFees([...fees, { label: '', price: '' }])} />
    </Card>
  );
}

/* ───────────── 공지 ───────────── */
export function NoticesEditor({ draft, update }: EditorProps) {
  const theme = useTheme();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [photoUri, setPhotoUri] = useState<string | undefined>();

  const add = () => {
    update((d) => ({
      ...d,
      notices: [
        { id: `n${Date.now().toString(36)}`, date: toDateKey(new Date()), title: title.trim(), body: body.trim(), photoUri },
        ...d.notices,
      ],
    }));
    setTitle('');
    setBody('');
    setPhotoUri(undefined);
  };

  return (
    <View style={{ gap: Spacing.three }}>
      <Card style={{ gap: Spacing.three }}>
        <SectionTitle>새 공지 작성</SectionTitle>
        <Field label="제목" value={title} onChangeText={setTitle} />
        <Field label="내용" value={body} onChangeText={setBody} multiline />
        {photoUri ? <Image source={{ uri: photoUri }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 12 }} /> : null}
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          <Chip label={photoUri ? '사진 바꾸기' : '사진 올리기'} onPress={async () => setPhotoUri((await pickPhoto()) ?? photoUri)} />
          {photoUri ? <Chip label="사진 빼기" onPress={() => setPhotoUri(undefined)} /> : null}
        </View>
        <PrimaryButton label="공지 목록에 추가" onPress={add} disabled={!title.trim()} />
        <ThemedText type="small" themeColor="textSecondary">
          추가한 뒤 아래 &apos;저장하고 게시하기&apos;를 눌러야 이용자에게 보입니다.
        </ThemedText>
      </Card>

      <Card>
        <SectionTitle>등록된 공지 ({draft.notices.length}건)</SectionTitle>
        {draft.notices.length === 0 ? <ThemedText themeColor="textSecondary">공지가 없습니다.</ThemedText> : null}
        {draft.notices.map((n) => (
          <View
            key={n.id}
            style={{ gap: Spacing.one, paddingVertical: Spacing.two, borderTopWidth: 1, borderTopColor: theme.border }}>
            <Field
              label={`${n.date} 공지 제목`}
              value={n.title}
              onChangeText={(t) => update((d) => ({ ...d, notices: d.notices.map((x) => (x.id === n.id ? { ...x, title: t } : x)) }))}
            />
            <Field
              label="내용"
              value={n.body}
              multiline
              onChangeText={(t) => update((d) => ({ ...d, notices: d.notices.map((x) => (x.id === n.id ? { ...x, body: t } : x)) }))}
            />
            {n.photoUri ? <ThemedText type="small" themeColor="textSecondary">사진 첨부됨</ThemedText> : null}
            <Chip label="이 공지 삭제" onPress={() => update((d) => ({ ...d, notices: d.notices.filter((x) => x.id !== n.id) }))} />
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

  const setCourse = (patch: Partial<Course>) =>
    update((d) => ({ ...d, courses: d.courses.map((c) => (c.id === course.id ? { ...c, ...patch } : c)) }));
  const setHole = (no: number, patch: Partial<Hole>) =>
    setCourse({ holes: course.holes.map((h) => (h.no === no ? { ...h, ...patch } : h)) });

  const addCourse = () => {
    const used = new Set(draft.courses.map((c) => c.id));
    const id = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find((ch) => !used.has(ch)) ?? `C${Date.now()}`;
    const holes: Hole[] = Array.from({ length: 9 }, (_, i) => ({ no: i + 1, par: 3, meters: 50 }));
    update((d) => ({ ...d, courses: [...d.courses, { id, name: `${id}코스`, description: '', holes }] }));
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
            {course.name} · 기준타수 {coursePar(course)}타
          </SectionTitle>
          <Field label="코스 이름" value={course.name} onChangeText={(name) => setCourse({ name })} />
          <Field label="코스 설명" value={course.description} onChangeText={(description) => setCourse({ description })} />

          {course.photoUri ? (
            <Image source={{ uri: course.photoUri }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 12 }} />
          ) : null}
          <View style={{ flexDirection: 'row', gap: Spacing.two }}>
            <Chip
              label={course.photoUri ? '코스 사진 바꾸기' : '코스 사진 올리기'}
              onPress={async () => {
                const uri = await pickPhoto();
                if (uri) setCourse({ photoUri: uri });
              }}
            />
            {course.photoUri ? <Chip label="사진 빼기" onPress={() => setCourse({ photoUri: undefined })} /> : null}
          </View>

          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">홀별 파·거리</ThemedText>
            {course.holes.map((h) => (
              <View
                key={h.no}
                style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderTopWidth: 1, borderTopColor: theme.border, paddingTop: Spacing.two }}>
                <ThemedText type="smallBold" style={{ width: 36 }}>
                  {h.no}번
                </ThemedText>
                {([3, 4, 5] as const).map((p) => (
                  <Chip key={p} label={`P${p}`} selected={h.par === p} onPress={() => setHole(h.no, { par: p })} style={{ paddingHorizontal: Spacing.two }} />
                ))}
                <View style={{ flex: 1 }}>
                  <Field
                    value={numText(h.meters)}
                    onChangeText={(t) => setHole(h.no, { meters: toInt(t) })}
                    keyboardType="number-pad"
                    maxLength={3}
                    placeholder="m"
                    accessibilityLabel={`${h.no}번 홀 거리(미터)`}
                  />
                </View>
              </View>
            ))}
          </View>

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

/* ───────────── 보안(PIN) ───────────── */
export function PinEditor() {
  const { changePin } = useParkContent();
  const theme = useTheme();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <Card style={{ gap: Spacing.three }}>
      <SectionTitle>관리자 PIN 변경</SectionTitle>
      <Field label="현재 PIN" value={current} onChangeText={setCurrent} secureTextEntry keyboardType="number-pad" maxLength={8} />
      <Field label="새 PIN (숫자 4~8자리)" value={next} onChangeText={setNext} secureTextEntry keyboardType="number-pad" maxLength={8} />
      {msg ? (
        <ThemedText type="smallBold" style={{ color: msg.ok ? theme.primary : theme.danger }}>
          {msg.text}
        </ThemedText>
      ) : null}
      <PrimaryButton
        label="PIN 변경"
        onPress={() => {
          const err = changePin(current, next);
          setMsg(err ? { ok: false, text: err } : { ok: true, text: 'PIN을 변경했습니다.' });
          if (!err) {
            setCurrent('');
            setNext('');
          }
        }}
        disabled={!current || !next}
      />
      <ThemedText type="small" themeColor="textSecondary">
        지금 PIN은 이 기기 안에서만 확인하는 개발용 잠금입니다. 실제 운영 전에는 서버 로그인(관리자 계정)으로 바꿔야 합니다.
      </ThemedText>
    </Card>
  );
}
