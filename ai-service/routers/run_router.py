from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Any
import asyncio
from agents.orchestrator import run_pipeline

router = APIRouter()


class RunRequest(BaseModel):
    run_id: str
    input: str
    config: dict[str, Any] = {}


class RunResponse(BaseModel):
    run_id: str
    output: str
    steps: list
    total_iterations: int


@router.post("/run", response_model=RunResponse)
async def execute_run(req: RunRequest):
    """
    Execute a multi-agent pipeline run.
    Called by Node.js backend after creating the run record.
    """
    try:
        result = await run_pipeline(req.input, req.config)
        return RunResponse(
            run_id=req.run_id,
            output=result["output"],
            steps=result["steps"],
            total_iterations=result["total_iterations"],
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/agents")
def list_agents():
    """List all available agents and their capabilities."""
    from agents.orchestrator import AGENT_CONFIGS
    return [
        {"id": k, "system": v["system"][:100], "tools": v["tools"]}
        for k, v in AGENT_CONFIGS.items()
    ]
