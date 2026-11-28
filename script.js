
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
            video: { facingMode: "user" },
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

    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
        const grain = (Math.random() - 0.5) * 28;
        data[i] = data[i] * 1.10 + 12 + grain;
        data[i + 1] = data[i + 1] * 1.03 + 8 + grain;
        data[i + 2] = data[i + 2] * 0.88 + 14 + grain;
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
    const photoW = 300;
    const photoH = 225;
    const sideMargin = 38;
    const gap = 24;
    const footerH = 65;

    stripCanvas.width = photoW + sideMargin * 2;
    stripCanvas.height = photoH * 4 + gap * 5 + footerH;

    const ctx = stripCanvas.getContext("2d");

    ctx.fillStyle = "#1a1614";
    ctx.fillRect(0, 0, stripCanvas.width, stripCanvas.height);

    // Draw film holes
    ctx.fillStyle = "#2B0303";

    for (let holeY = 14; holeY < stripCanvas.height - 14; holeY += 28) {
        ctx.beginPath();
        ctx.roundRect(10, holeY, 12, 16, 3);
        ctx.roundRect(stripCanvas.width - 22, holeY, 12, 16, 3);
        ctx.fill();
    }

    // Add captured photos
    frames.forEach((frame, index) => {
        const y = gap + index * (photoH + gap);

        ctx.drawImage(frame, sideMargin, y, photoW, photoH);

        ctx.fillStyle = "#ff8c42";
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "left";
        ctx.fillText(`0${index + 1}A  ▸`, sideMargin, y - 6);
    });

    // Add date stamp
    const today = new Date();
    const day = String(today.getDate()).padStart(2, "0");
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const year = String(today.getFullYear()).slice(-2);
    const dateStamp = `${day} . ${month} . ${year}  ♥`;

    ctx.fillStyle = "#ff8c42";
    ctx.font = "bold 15px monospace";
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
