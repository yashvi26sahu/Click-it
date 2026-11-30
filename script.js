
const video = document.getElementById("video");
const countdownEl = document.getElementById("countdown");
const flashEl = document.getElementById("flash");
const captureBtn = document.getElementById("capture-btn");
const resultEl = document.getElementById("result");
const picBox = document.querySelector(".pic");
const statusEl = document.getElementById("status");

let cameraStream = null;
let cameraReady = false;
let isCapturing = false;

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));


if (!video) {
    throw new Error("Video element not found. Check index.html.");
}

// Start camera
async function startCamera() {
    captureBtn.disabled = true;
    captureBtn.textContent = "Starting Camera...";

    try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error("Camera requires HTTPS or localhost.");
        }

        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: "user",
                width: { ideal: 1920 },
                height: { ideal: 1080 },
                frameRate: { ideal: 30 }
            },
            audio: false
        });

        video.srcObject = cameraStream;

        await new Promise((resolve, reject) => {
            video.onloadedmetadata = resolve;
            video.onerror = reject;
        });

        await video.play();

        cameraReady = true;
        captureBtn.disabled = false;
        captureBtn.textContent = "Click";
        statusEl.textContent = "Camera ready! Let's make memories.";
    } catch (error) {
        console.error("Camera error:", error);
        statusEl.textContent = error.message || "Camera access denied or unavailable.";
        captureBtn.textContent = "Retry Camera";
        captureBtn.disabled = false;
        cameraReady = false;
    }
}

// Apply vintage filter to captured frame

function vintageFrame() {
    if (!cameraReady || !video.videoWidth || !video.videoHeight) {
        throw new Error("Camera is not ready.");
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    // Mirror camera image
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);

    // Warm, muted vintage filter
    ctx.filter = "sepia(25%) saturate(110%) contrast(108%) brightness(92%)";
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.filter = "none";

    // Subtle neutral film grain
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
        const grain = (Math.random() - 0.5) * 8;
        data[i] += grain;
        data[i + 1] += grain;
        data[i + 2] += grain;
    }
    ctx.putImageData(imageData, 0, 0);
    return canvas;
}


// Create camera flash effect
async function cameraFlash() {
    flashEl.style.opacity = "1";
    await sleep(180);
    flashEl.style.opacity = "0";
}

// Capture four photos
async function startBooth() {
    if (isCapturing) return;

    if (!cameraReady) {
        await startCamera();
        return;
    }

    isCapturing = true;
    captureBtn.disabled = true;
    statusEl.textContent = "Get ready! Taking four pictures...";

    const frames = [];

    try {
        for (let shot = 0; shot < 4; shot++) {
            for (let count = 3; count > 0; count--) {
                countdownEl.textContent = count;
                await sleep(1000);
            }

            countdownEl.textContent = "";
            await cameraFlash();
            frames.push(vintageFrame());
            await sleep(600);
        }

        buildStrip(frames);
        statusEl.textContent = "Your memories are ready!";
    } catch (error) {
        console.error("Capture error:", error);
        alert("Something went wrong while capturing photos. Please try again.");
        statusEl.textContent = "Please try capturing again.";
    } finally {
        countdownEl.textContent = "";
        captureBtn.disabled = false;
        isCapturing = false;
    }
}

// Build the vintage photo strip
function buildStrip(frames) {
    picBox.style.display = "none";
    captureBtn.style.display = "none";

    const stripCanvas = document.createElement("canvas");
    const photoW = 900;
    const photoH = 675;
    const sideMargin = 114;
    const gap = 72;
    const footerH = 195;

    stripCanvas.width = photoW + sideMargin * 2;
    stripCanvas.height = photoH * 4 + gap * 5 + footerH;

    const ctx = stripCanvas.getContext("2d");

    // Metallic silver-grey film background
    const filmGradient = ctx.createLinearGradient(
        0, 0, stripCanvas.width, stripCanvas.height
    );

    filmGradient.addColorStop(0, "#D8D8D8");
    filmGradient.addColorStop(0.2, "#929292");
    filmGradient.addColorStop(0.45, "#C5C5C5");
    filmGradient.addColorStop(0.7, "#858585");
    filmGradient.addColorStop(1, "#DADADA");

    ctx.fillStyle = filmGradient;
    ctx.fillRect(0, 0, stripCanvas.width, stripCanvas.height);
    

    // Draw silver film sprocket holes
    ctx.fillStyle = "#F5F3F0";

    for (let holeY = 24; holeY < stripCanvas.height - 24; holeY += 60) {
        ctx.beginPath();
        ctx.roundRect(28, holeY, 42, 30, 6);
        ctx.roundRect(stripCanvas.width - 70, holeY, 42, 30, 6);
        ctx.fill();
    }


    // Add captured photos
    frames.forEach((frame, index) => {
        const y = gap + index * (photoH + gap);

        ctx.drawImage(frame, sideMargin, y, photoW, photoH);

        ctx.fillStyle = "#393633";
        ctx.font = "bold 33px monospace";
        ctx.textAlign = "left";
        ctx.fillText(`0${index + 1}A  ▸`, sideMargin, y - 6);
    });

    // Add date stamp
    const today = new Date();
    const day = String(today.getDate()).padStart(2, "0");
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const year = String(today.getFullYear()).slice(-2);
    const dateStamp = `${day} . ${month} . ${year}  ♥`;

    ctx.fillStyle = "#393633";
    ctx.font = "bold 45px monospace";
    ctx.textAlign = "center";
    ctx.fillText(dateStamp, stripCanvas.width / 2, stripCanvas.height - 26);

    // Create photo preview
    const img = document.createElement("img");
    img.src = stripCanvas.toDataURL("image/png");
    img.alt = "Your vintage photo strip";

    // Create download button
    const downloadBtn = document.createElement("a");
    downloadBtn.href = img.src;
    downloadBtn.download = `click-it-${Date.now()}.png`;
    downloadBtn.textContent = "Download Strip";
    downloadBtn.className = "download-btn";

    // Create retake button
    const retakeBtn = document.createElement("button");
    retakeBtn.type = "button";
    retakeBtn.id = "retake-btn";
    retakeBtn.textContent = "Take Another Strip";

    retakeBtn.addEventListener("click", () => {
        resultEl.replaceChildren();
        picBox.style.display = "block";
        captureBtn.style.display = "inline-block";
        statusEl.textContent = "Ready for another memory!";
    });

    resultEl.replaceChildren(img, downloadBtn, retakeBtn);
}

// Capture button event
captureBtn.addEventListener("click", startBooth);

// Stop camera when leaving the page
window.addEventListener("pagehide", () => {
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
    }
});

// Register service worker
if ("serviceWorker" in navigator) {
    window.addEventListener("load", async () => {
        try {
            await navigator.serviceWorker.register("./sw.js");
            console.log("Service Worker registered successfully!");
        } catch (error) {
            console.error("Service Worker registration failed:", error);
        }
    });
}

// Initialize application
startCamera();
