// 목소리 모임에 쓰는 브라우저 도구: 마이크, 사람 대 사람 연결(WebRTC), 상대 소리 재생. 새 라이브러리 없이 브라우저 기본 기능만 쓴다.
// 연결 길 찾기에는 공개 STUN 서버 하나만 쓴다(중계 서버 TURN은 쓰지 않아 비용이 없다). 연결이 막히는 네트워크에서는 안내만 나온다(ADR 0003).
const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }];

export function browserVoiceTools() {
  return {
    supported: Boolean(globalThis.RTCPeerConnection && navigator.mediaDevices?.getUserMedia),
    createPeer: () => new RTCPeerConnection({ iceServers: ICE_SERVERS }),
    // 울림(에코)·잡음을 줄여서 가져온다. 폰이 허용 여부를 물어본다.
    getMicrophone: () => navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false,
    }),
    // 상대 소리를 보이지 않는 오디오 칸으로 재생하고, 끝낼 때 지우는 함수를 돌려준다.
    attachAudio(stream, key) {
      const audio = document.createElement('audio');
      audio.autoplay = true;
      audio.setAttribute('playsinline', '');
      audio.dataset.voice = key;
      audio.srcObject = stream;
      document.body.append(audio);
      audio.play?.().catch(() => {}); // 폰이 자동 재생을 막으면 사용자가 목소리를 켠 누름이 허락으로 쓰인다
      return () => {
        audio.srcObject = null;
        audio.remove();
      };
    },
  };
}
