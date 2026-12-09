from fastapi import FastAPI

app = FastAPI(
    title="{{PROJECT_NAME}}",
    description="{{PROJECT_DESCRIPTION}}",
    version="1.0.0",
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "{{PROJECT_NAME}}",
    }


@app.get("/api/info")
def info():
    return {
        "name": "{{PROJECT_NAME}}",
        "description": "{{PROJECT_DESCRIPTION}}",
        "team": "{{TEAM_NAME}}",
        "environment": "{{ENVIRONMENT}}",
        "version": "1.0.0",
        "runtime": "python",
    }
