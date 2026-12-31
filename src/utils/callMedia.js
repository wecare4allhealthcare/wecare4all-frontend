/**
 * Ask for camera and microphone during the Join click itself.
 * Mobile browsers drop the user-gesture if getUserMedia runs later,
 * after the video token request, and the call then sits on Joining Room.
 */
export async function ensureCallMediaPermissions() {
  if (!navigator.mediaDevices?.getUserMedia) return false;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: { facingMode: "user" },
    });
    stream.getTracks().forEach((track) => track.stop());
    return true;
  } catch {
    return false;
  }
}
