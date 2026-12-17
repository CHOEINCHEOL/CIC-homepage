import * as ImagePicker from 'expo-image-picker';

import { supabase } from '@/lib/supabase';

const BUCKET = 'park-photos';

/**
 * 사진첩에서 사진 1장을 골라 돌려줌. 취소하거나 권한이 없으면 null.
 * - 서버 모드: 서버 저장소(park-photos)에 올리고 누구나 볼 수 있는 주소를 돌려줌
 * - 기기 안 모드: 기기 안 파일 주소를 돌려줌 (그 기기에서만 보임)
 * 올리기에 실패하면 Error를 던짐.
 */
export async function pickPhoto(): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return null;
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [16, 9],
    quality: 0.7,
  });
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  if (!supabase) return asset.uri;

  const contentType = asset.mimeType ?? 'image/jpeg';
  const ext = contentType.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg';
  const path = `${new Date().toISOString().slice(0, 10)}/${Date.now().toString(36)}.${ext}`;
  const body = await (await fetch(asset.uri)).arrayBuffer();
  const { error } = await supabase.storage.from(BUCKET).upload(path, body, { contentType, upsert: false });
  if (error) throw new Error(`사진을 올리지 못했습니다: ${error.message}`);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
