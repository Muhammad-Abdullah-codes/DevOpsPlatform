from fastapi import FastAPI

app = FastAPI(
    title="python-template",
    description="Python FastAPI REST API template",
    version="1.0.0",
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "python-template",
    }


@app.get("/api/info")
def info():
    return {
        "name": "python-template",
        "description": "Python FastAPI REST API template",
        "version": "1.0.0",
        "runtime": "python",
    }
