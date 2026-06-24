const canvas = document.getElementById('main-canvas');
const ctx = canvas.getContext('2d');
const images = [];

let currentFrameIndex = 0;

// Set will-change once for GPU compositing optimization
canvas.style.willChange = 'transform';

// Mouse Parallax variables
let targetTiltX = 0, targetTiltY = 0;
let currentTiltX = 0, currentTiltY = 0;

const isMobile = () => window.innerWidth <= 768;

// Existing mousemove listener — wrap with:
window.addEventListener('mousemove', (e) => {
  if (isMobile()) return; // skip on mobile
  targetTiltX = (e.clientY / window.innerHeight - 0.5) * 12;
  targetTiltY = (e.clientX / window.innerWidth - 0.5) * -12;
});

// Touch tilt for mobile:
window.addEventListener('touchmove', (e) => {
  if (!isMobile()) return;
  const touch = e.touches[0];
  targetTiltX = (touch.clientY / window.innerHeight - 0.5) * 8;
  targetTiltY = (touch.clientX / window.innerWidth - 0.5) * -8;
}, { passive: true });

// Reset tilt when touch ends:
window.addEventListener('touchend', () => {
  targetTiltX = 0;
  targetTiltY = 0;
});

// Tick loop — runs every frame always, independently of scroll
function tick() {
  currentTiltX += (targetTiltX - currentTiltX) * 0.06;
  currentTiltY += (targetTiltY - currentTiltY) * 0.06;

  canvas.style.transform = `perspective(1000px) rotateX(${currentTiltX}deg) rotateY(${currentTiltY}deg) scale(1.08)`;

  requestAnimationFrame(tick);
}

// Start the loop immediately — it never stops
tick();

// Preload all 101 frames and update loading progress
function preloadFrames() {
  return new Promise((resolve) => {
    let loaded = 0;
    const total = 101;

    for (let i = 1; i <= total; i++) {
      const img = new Image();
      const num = String(i).padStart(3, '0');
      img.src = `./ezgif-8d611818fc026c88-jpg/ezgif-frame-${num}.jpg`;

      const onImageLoad = () => {
        loaded++;
        updateLoader(loaded, total);
        if (loaded === total) {
          resolve();
        }
      };

      img.onload = onImageLoad;
      img.onerror = onImageLoad; // Resilient fallback

      images[i - 1] = img;
    }
  });
}

// Update the loader progress bar and status label
function updateLoader(loaded, total) {
  const percent = Math.floor((loaded / total) * 100);
  const progressBar = document.getElementById('progress-bar');
  const loaderStatus = document.getElementById('loader-status');

  if (progressBar) {
    progressBar.style.width = `${percent}%`;
  }
  if (loaderStatus) {
    loaderStatus.textContent = `Loading experience... ${percent}%`;
  }
}

// Resize canvas with correct DPR scaling
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2); // cap at 2 for mobile performance
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(1, 0, 0, 1, 0, 0); // reset before scale
  ctx.scale(dpr, dpr);
  drawFrame(currentFrameIndex);
}

// Draw frame using naturalWidth/naturalHeight for cover scaling at logical resolution
function drawFrame(index) {
  const img = images[index];
  if (!img || !img.complete) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = canvas.width / dpr;
  const H = canvas.height / dpr;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.clearRect(0, 0, W, H);

  const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  const x = (W - w) / 2;
  const y = (H - h) / 2;

  ctx.drawImage(img, x, y, w, h);
}

// Debounce helper
function debounce(func, wait) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

// Resize handler — debounced 150ms
const handleResize = debounce(() => {
  resizeCanvas();
  drawFrame(currentFrameIndex);
}, 150);

window.addEventListener('resize', handleResize);

// Show/Hide scene text overlays based on scroll progress
function updateScenes(progress) {
  const percent = progress * 100;

  const scene4 = document.getElementById('scene-4');
  const scene5 = document.getElementById('scene-5');
  const scene6 = document.getElementById('scene-6');

  // Scene 4 — scroll 49%–65%
  if (percent >= 49 && percent <= 65) {
    scene4.classList.add('active');
  } else {
    scene4.classList.remove('active');
  }

  // Scene 5 — scroll 66%–87%
  if (percent >= 66 && percent <= 87) {
    scene5.classList.add('active');
  } else {
    scene5.classList.remove('active');
  }

  // Scene 6 — scroll 88%–100%
  if (percent >= 88 && percent <= 100) {
    scene6.classList.add('active');
  } else {
    scene6.classList.remove('active');
  }
}

// Replace window scroll listener with this:
let lastTouchY = 0;
let scrollY = 0;
const maxScroll = () => document.body.scrollHeight - window.innerHeight;

window.addEventListener('scroll', () => {
  const progress = Math.min(Math.max(window.scrollY / maxScroll(), 0), 1);
  const frameIndex = Math.min(Math.floor(progress * 100), 100);
  if (frameIndex !== currentFrameIndex) {
    currentFrameIndex = frameIndex;
    drawFrame(currentFrameIndex);
  }
  const dot = document.getElementById('scroll-dot');
  if (dot) dot.style.top = (progress * 100) + '%';
  updateScenes(progress);
}, { passive: true });

// Boot sequence — preload then start experience
preloadFrames().then(() => {
  // Hide loading screen
  const loader = document.getElementById('loader');
  if (loader) {
    loader.classList.add('fade-out');
  }

  // Init canvas size and draw first frame
  currentFrameIndex = 0;
  resizeCanvas();

  // Init overlay and indicator states
  updateScenes(0);

  const dot = document.getElementById('scroll-dot');
  if (dot) {
    dot.style.top = '0%';
  }
});
