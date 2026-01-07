const socket = io();
let pc;
let peerId;

const localVideo = document.getElementById("local");
const remoteVideo = document.getElementById("remote");

async function initMedia() {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: true,
    audio: true
  });
  localVideo.srcObject = stream;
  return stream;
}

function createPeer(stream) {
  pc = new RTCPeerConnection({
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" }
    ]
  });

  stream.getTracks().forEach(t => pc.addTrack(t, stream));

  pc.ontrack = e => remoteVideo.srcObject = e.streams[0];

  pc.onicecandidate = e => {
    if (e.candidate) {
      socket.emit("signal", {
        to: peerId,
        candidate: e.candidate
      });
    }
  };
}

(async () => {
  const stream = await initMedia();
  createPeer(stream);

  if (window.ROLE === "host") {
    socket.emit("register-host");
  }

  if (window.ROLE === "guest") {
    socket.emit("join");
  }

  socket.on("guest-joined", async id => {
    peerId = id;
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socket.emit("signal", { to: id, offer });
  });

  socket.on("host-found", id => {
    peerId = id;
  });

  socket.on("signal", async data => {
    if (data.offer) {
      await pc.setRemoteDescription(data.offer);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("signal", { to: peerId, answer });
    }
    if (data.answer) {
      await pc.setRemoteDescription(data.answer);
    }
    if (data.candidate) {
      await pc.addIceCandidate(data.candidate);
    }
  });
})();
