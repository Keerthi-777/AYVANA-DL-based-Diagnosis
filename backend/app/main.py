from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
import os
import logging

from .routers import auth, process, severity, knowledge_hub
from .config import settings
from .dependencies import client
from .services.whisper import get_whisper_model   # <-- ADDED IMPORT

os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"

logger = logging.getLogger(__name__)

app = FastAPI(title="AYVANA API", version="1.0.0")

# CORS: read allowed origins from environment variable
cors_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
cors_origins = [origin.strip() for origin in cors_origins if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files
os.makedirs(settings.static_dir, exist_ok=True)
app.mount(settings.static_url, StaticFiles(directory=settings.static_dir), name="static")

# Include routers
app.include_router(auth.router)
app.include_router(process.router)
app.include_router(severity.router)
app.include_router(knowledge_hub.router) 

@app.get("/api/health")
async def health_check():
    return {"status": "ok"}

@app.on_event("startup")
async def startup():
    os.makedirs(settings.upload_dir, exist_ok=True)
    # Preload faster-whisper model to avoid first-request delay
    get_whisper_model()
    logger.info("Faster-Whisper model preloaded")
    logger.info("Application started")

@app.on_event("shutdown")
async def shutdown():
    client.close()
    logger.info("MongoDB connection closed")

# Beautiful root page with DNA background
@app.get("/", response_class=HTMLResponse)
async def root():
    html_content = """<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AYVANA - Deep Learning Diagnosis</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            background-color: #0a0a14;
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
            overflow-x: hidden;
            color: #e8e4f0;
        }
        /* DNA Canvas */
        #dna-canvas {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            z-index: 0;
            pointer-events: none;
            opacity: 0.9;
        }
        /* Gradient Orbs */
        .orb {
            position: fixed;
            border-radius: 50%;
            filter: blur(120px);
            z-index: 0;
            pointer-events: none;
        }
        .orb-1 {
            width: 500px;
            height: 500px;
            background: rgba(155, 93, 255, 0.1);
            top: -100px;
            left: -100px;
        }
        .orb-2 {
            width: 400px;
            height: 400px;
            background: rgba(0, 198, 255, 0.08);
            top: 20%;
            right: -100px;
        }
        .orb-3 {
            width: 300px;
            height: 300px;
            background: rgba(0, 255, 135, 0.06);
            bottom: 0;
            left: 30%;
        }
        /* Glass card effect */
        .glass {
            background: rgba(255, 255, 255, 0.05);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 2rem;
            padding: 3rem 4rem;
            box-shadow: 0 0 30px rgba(155, 93, 255, 0.2);
            position: relative;
            z-index: 10;
            max-width: 90vw;
            text-align: center;
        }
        /* Neon border */
        .neon-border-purple {
            border: 1px solid rgba(155, 93, 255, 0.3);
        }
        /* Text gradient */
        .text-gradient-purple {
            background: linear-gradient(135deg, #9b5dff, #00c6ff);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
        }
        h1 {
            font-size: clamp(2.5rem, 8vw, 5rem);
            font-weight: 700;
            line-height: 1.2;
            margin-bottom: 1rem;
        }
        p {
            font-size: 1.25rem;
            color: #9892a6;
            max-width: 800px;
            margin: 0 auto;
        }
        .subtitle {
            font-size: 1.5rem;
            color: #c0b8d0;
            margin-top: 1rem;
        }
        @media (max-width: 640px) {
            .glass {
                padding: 2rem 1.5rem;
            }
            .subtitle {
                font-size: 1.2rem;
            }
        }
    </style>
</head>
<body>
    <canvas id="dna-canvas"></canvas>
    <div class="orb orb-1"></div>
    <div class="orb orb-2"></div>
    <div class="orb orb-3"></div>

    <main class="glass neon-border-purple">
        <h1 class="text-gradient-purple">AYVANA</h1>
        <p class="subtitle">Deep Learning–Based Disease Diagnosis<br>in Dermatology and Agriculture</p>
    </main>

    <script>
        (function() {
            const canvas = document.getElementById('dna-canvas');
            const ctx = canvas.getContext('2d');
            let width = window.innerWidth;
            let height = window.innerHeight;
            let time = 0;

            canvas.width = width;
            canvas.height = height;

            // Particle system
            const particles = [];
            const particleCount = 30;
            const colors = [
                'rgba(155, 93, 255,',
                'rgba(0, 198, 255,',
                'rgba(0, 255, 135,'
            ];

            for (let i = 0; i < particleCount; i++) {
                particles.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    vx: (Math.random() - 0.5) * 0.3,
                    vy: (Math.random() - 0.5) * 0.3,
                    size: Math.random() * 2 + 0.5,
                    alpha: Math.random() * 0.5 + 0.1,
                    color: colors[Math.floor(Math.random() * colors.length)],
                });
            }

            // DNA helix parameters
            const helixAmplitude = 50;
            const helixSpeed = 0.008;
            const points = 60;
            const segmentHeight = height / points;

            function drawDNA() {
                for (let strand = 0; strand < 2; strand++) {
                    const xOffset = strand === 0 ? width * 0.25 : width * 0.75;

                    for (let i = 0; i < points; i++) {
                        const y = i * segmentHeight;
                        const phase = time + i * 0.15 + strand * Math.PI;
                        const x1 = xOffset + Math.sin(phase) * helixAmplitude;
                        const x2 = xOffset + Math.sin(phase + Math.PI) * helixAmplitude;

                        const depth1 = (Math.sin(phase) + 1) / 2;
                        const depth2 = (Math.sin(phase + Math.PI) + 1) / 2;

                        // Connection bars
                        if (i % 4 === 0) {
                            ctx.beginPath();
                            ctx.moveTo(x1, y);
                            ctx.lineTo(x2, y);
                            ctx.strokeStyle = `rgba(155, 93, 255, 0.08)`;
                            ctx.lineWidth = 1;
                            ctx.stroke();
                        }

                        // Strand 1 node
                        ctx.beginPath();
                        ctx.arc(x1, y, 2 + depth1 * 2, 0, Math.PI * 2);
                        ctx.fillStyle = `rgba(0, 198, 255, ${0.15 + depth1 * 0.2})`;
                        ctx.fill();

                        // Strand 2 node
                        ctx.beginPath();
                        ctx.arc(x2, y, 2 + depth2 * 2, 0, Math.PI * 2);
                        ctx.fillStyle = `rgba(155, 93, 255, ${0.15 + depth2 * 0.2})`;
                        ctx.fill();
                    }
                }
            }

            function drawParticles() {
                particles.forEach(p => {
                    p.x += p.vx;
                    p.y += p.vy;

                    if (p.x < 0) p.x = width;
                    if (p.x > width) p.x = 0;
                    if (p.y < 0) p.y = height;
                    if (p.y > height) p.y = 0;

                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                    ctx.fillStyle = `${p.color} ${p.alpha})`;
                    ctx.fill();
                });
            }

            function animate() {
                ctx.clearRect(0, 0, width, height);
                time += helixSpeed;
                drawDNA();
                drawParticles();
                requestAnimationFrame(animate);
            }

            animate();

            window.addEventListener('resize', () => {
                width = window.innerWidth;
                height = window.innerHeight;
                canvas.width = width;
                canvas.height = height;
            });
        })();
    </script>
</body>
</html>"""

    return HTMLResponse(content=html_content)