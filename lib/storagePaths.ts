import { getDownloadURL, ref, listAll, getBytes } from "firebase/storage";
import { storage } from "./firebase";

export function sessionPeakPath(profileId: string, sessionId: string) {
  return `process_results/${profileId}/${sessionId}/peak.png`;
}

export function sessionAvgPeakPath(profileId: string, sessionId: string) {
  return `process_results/${profileId}/${sessionId}/avg_peak.png`;
}

export function aiClassRefPath(classIdx: number) {
  return `process_results/AI/${classIdx}.png`;
}

export async function tryDownloadURL(path: string): Promise<string | null> {
  try {
    return await getDownloadURL(ref(storage, path));
  } catch {
    return null;
  }
}

export async function listEcgFiles(profileId: string): Promise<string[]> {
  try {
    const r = ref(storage, `IC3-Results/${profileId}/Mode1ECG`);
    const res = await listAll(r);
    return res.items.map((i) => i.name).sort();
  } catch {
    return [];
  }
}

export async function getEcgFileText(profileId: string, name: string): Promise<string | null> {
  try {
    const bytes = await getBytes(ref(storage, `IC3-Results/${profileId}/Mode1ECG/${name}`));
    return new TextDecoder("utf-8").decode(bytes);
  } catch (err) {
    console.error("getEcgFileText failed:", err);
    return null;
  }
}
