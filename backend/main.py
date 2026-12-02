from contextlib import asynccontextmanager
import os
import sys

# Ensure backend directory is on sys.path whether invoked from root or backend/
BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from database import init_db
from routers import attendance, auth, device, employees, leaves, payroll, reports, settings, shifts


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="بصمتي Pro — ZKTeco API",
    version="1.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "zkteco-k14-backend"}


app.include_router(auth.router)
app.include_router(device.router)
app.include_router(employees.router)
app.include_router(shifts.router)
app.include_router(attendance.router)
app.include_router(leaves.router)
app.include_router(payroll.router)
app.include_router(reports.router)
app.include_router(settings.router)


if __name__ == "__main__":
    log_cfg = None if sys.stdout is None else uvicorn.config.LOGGING_CONFIG
    uvicorn.run(app, host="127.0.0.1", port=8765, log_level="info", log_config=log_cfg)
