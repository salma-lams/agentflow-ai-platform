import httpx
import subprocess
import json
import os
from typing import Optional
from langchain_core.tools import tool


@tool
def web_search(query: str) -> str:
    """Search the web for current information on a topic."""
    # Using DuckDuckGo instant answer API (no key needed)
    try:
        resp = httpx.get(
            "https://api.duckduckgo.com/",
            params={"q": query, "format": "json", "no_html": "1"},
            timeout=10,
        )
        data = resp.json()
        abstract = data.get("AbstractText", "")
        related = [r.get("Text", "") for r in data.get("RelatedTopics", [])[:3] if r.get("Text")]
        result = abstract if abstract else "No direct answer found."
        if related:
            result += "\n\nRelated: " + " | ".join(related)
        return result or f"Search completed for: {query}. No detailed results available."
    except Exception as e:
        return f"Search error: {str(e)}"


@tool
def code_executor(code: str, language: str = "python") -> str:
    """Execute Python code and return the output. Use for calculations, data processing, etc."""
    if language != "python":
        return "Only Python execution is supported."
    
    # SECURITY FIX: Prevent Remote Code Execution on the host system.
    # In a real production environment, this should be routed to an isolated sandbox
    # such as E2B, a Firecracker microVM, or a restricted Docker container.
    return (
        "RESTRICTED: Arbitrary code execution is disabled in this environment for security reasons. "
        "Please use a secure sandbox service (like E2B or Docker) to execute real code. "
        f"Attempted to execute: \n{code[:100]}..."
    )



@tool
def http_caller(url: str, method: str = "GET", body: Optional[str] = None) -> str:
    """Make an HTTP request to an external API."""
    try:
        if method.upper() == "GET":
            resp = httpx.get(url, timeout=10)
        elif method.upper() == "POST":
            resp = httpx.post(url, content=body, timeout=10)
        else:
            return f"Unsupported method: {method}"
        return f"Status: {resp.status_code}\nBody: {resp.text[:1000]}"
    except Exception as e:
        return f"HTTP error: {str(e)}"


@tool
def file_reader(file_path: str) -> str:
    """Read and parse uploaded files."""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
        return content[:5000]
    except Exception as e:
        return f"File read error: {str(e)}"

# Tool registry
TOOLS = {
    "web_search": web_search,
    "code_executor": code_executor,
    "http_caller": http_caller,
    "file_reader": file_reader,
}

def get_tools_for_agent(tool_names: list) -> list:
    return [TOOLS[t] for t in tool_names if t in TOOLS]
