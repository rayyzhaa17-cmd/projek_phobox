// ===============================
// GLOBAL STATE
// ===============================
let stream;
let currentSession = 0;
let photos = ["", "", "", ""];
let isRetake = false;
let retakeIndex = null;

const validVouchers = ["ABC123", "FREE01", "POSE99","SYASYI"];

// ===============================
// NAVIGATION
// ===============================
function show(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

function goStart() { show("start"); }
function goPayment() { show("payment"); }

// ===============================
// QRIS
// ===============================
function confirmQR() {
  show("ready");
  openCameraPreview();
}

// ===============================
// VOUCHER VALIDATION
// ===============================
const voucherInput = document.getElementById("voucherInput");

voucherInput.addEventListener("input", function () {
  const value = this.value.toUpperCase();
  this.value = value;

  if (value.length === 6) {
    if (validVouchers.includes(value)) {
      document.getElementById("voucherMsg").innerText = "";
      show("ready");
      openCameraPreview();
    } else {
      document.getElementById("voucherMsg").innerText = "Voucher tidak valid";
    }
  } else {
    document.getElementById("voucherMsg").innerText = "";
  }
});

// ===============================
// OPEN CAMERA PREVIEW
// ===============================
async function openCameraPreview() {
  stream = await navigator.mediaDevices.getUserMedia({ video: true });
  document.getElementById("previewVideo").srcObject = stream;
  document.getElementById("video").srcObject = stream;
}

// ===============================
// START PHOTO SESSION
// ===============================
function startPhotoSession() {
  show("cameraScreen");
  currentSession = 0;
  takePhoto();
}

// ===============================
// COUNTDOWN
// ===============================
function takePhoto() {
  let countdown = 3;
  const cd = document.getElementById("countdown");
  cd.innerText = countdown;

  const interval = setInterval(() => {
    countdown--;
    if (countdown > 0) {
      cd.innerText = countdown;
    } else {
      clearInterval(interval);
      cd.innerText = "";
      capturePhoto();
    }
  }, 1000);
}

// ===============================
// CAPTURE PHOTO
// ===============================
function capturePhoto() {
  const video = document.getElementById("video");
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(video, 0, 0);

  const imageData = canvas.toDataURL("image/png");

  const flash = document.getElementById("flash");
  flash.style.opacity = 1;
  setTimeout(() => flash.style.opacity = 0, 200);

  document.getElementById("shutterSound").play();

  if (isRetake) {
    photos[retakeIndex] = imageData;
    updateFrame(retakeIndex, imageData);
    isRetake = false;
    retakeIndex = null;
  } else {
    photos[currentSession] = imageData;
    updateFrame(currentSession, imageData);
    currentSession++;
  }

  if (currentSession < 4 && !isRetake) {
    setTimeout(() => takePhoto(), 800);
  }

  if (photos.every(p => p !== "")) {
    document.getElementById("doneBtn").style.display = "block";
  }
}

// ===============================
// UPDATE FRAME
// ===============================
function updateFrame(index, imageData) {
  const img = document.createElement("img");
  img.src = imageData;
  img.className = "frame-photo";
  img.dataset.index = index;

  img.onclick = function () {
    retakePhoto(parseInt(this.dataset.index));
  };

  if (index % 2 === 0) {
    document.getElementById("leftFrame").appendChild(img);
  } else {
    document.getElementById("rightFrame").appendChild(img);
  }
}

// ===============================
// RETAKE FUNCTION (FIXED TOTAL)
// ===============================
function retakePhoto(index) {
  isRetake = true;
  retakeIndex = index;

  // Hapus foto lama di frame
  const imgs = document.querySelectorAll(".frame-photo");
  imgs.forEach(img => {
    if (parseInt(img.dataset.index) === index) {
      img.remove();
    }
  });

  takePhoto();
}

// ===============================
// DONE BUTTON
// ===============================
document.getElementById("doneBtn").addEventListener("click", function () {
  show("processing");

  setTimeout(() => {
    show("result");
    const container = document.getElementById("photos");
    container.innerHTML = "";

    photos.forEach(p => {
      const img = document.createElement("img");
      img.src = p;
      img.style.width = "45%";
      img.style.margin = "5px";
      container.appendChild(img);
    });
  }, 2000);
});

function downloadStrip() {

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  const images = [];

  photos.forEach(src => {
    const img = new Image();
    img.src = src;
    images.push(img);
  });

  Promise.all(images.map(img => new Promise(res => img.onload = res)))
  .then(() => {

    const photoWidth = images[0].width;
    const photoHeight = images[0].height;

    const margin = 40;       // jarak putih antar foto
    const padding = 60;      // jarak atas bawah strip

    canvas.width = photoWidth + (margin * 2);
    canvas.height = (photoHeight * 4) + (margin * 3) + (padding * 2);

    // background putih
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    images.forEach((img, i) => {
      const y = padding + (photoHeight * i) + (margin * i);
      ctx.drawImage(img, margin, y, photoWidth, photoHeight);
    });

    // OPTIONAL: tulisan bawah
    ctx.fillStyle = "#000";
    ctx.font = "30px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Photobooth Session 2026", canvas.width / 2, canvas.height - 20);

    const link = document.createElement("a");
    link.download = "photobooth_strip.png";
    link.href = canvas.toDataURL("image/png");
    link.click();

  });
}

// 
