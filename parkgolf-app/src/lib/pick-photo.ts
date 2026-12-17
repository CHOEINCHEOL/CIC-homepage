import * as ImagePicker from 'expo-image-picker';

/**
 * 사진첩에서 사진 1장을 고름. 취소하거나 권한이 없으면 null.
 * 지금은 기기 안의 파일 주소만 저장함.
 * TODO: Supabase 연결 시 Storage에 올리고 공개 URL을 돌려주도록 교체.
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
  if (result.canceled || !result.assets[0]) return null;
  return result.assets[0].uri;
}
