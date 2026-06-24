import json
import httpx
import asyncio
from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import AsyncGenerator

app = FastAPI(title="BlogForge API")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "qwen2.5:0.5b"
TIMEOUT = 120.0

class GenerateRequest(BaseModel):
    topic: str

async def call_ollama(system_prompt: str, prompt: str, json_format: bool = False) -> str:
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        payload = {
            "model": MODEL_NAME,
            "system": system_prompt,
            "prompt": prompt,
            "stream": False
        }
        if json_format:
            payload["format"] = "json"
            
        try:
            response = await client.post(OLLAMA_URL, json=payload)
            response.raise_for_status()
            return response.json().get("response", "")
        except Exception as e:
            raise Exception(f"Ollama API error: {str(e)}")

async def researcher_agent(topic: str) -> str:
    system_prompt = "You are a research assistant. Research the given blog topic and return a JSON object with: key_points (array), statistics (array), subtopics (array), target_audience (string), angle (string). Output ONLY valid JSON."
    prompt = f"Topic: {topic}"
    return await call_ollama(system_prompt, prompt, json_format=True)

async def writer_agent(research_json: str) -> str:
    system_prompt = "You are a professional blog writer. Write an 800-1000 word blog post using the research notes provided. Use markdown formatting with ## headings. Output ONLY the blog post."
    prompt = f"Research Notes:\n{research_json}"
    return await call_ollama(system_prompt, prompt, json_format=False)

async def editor_agent(draft: str) -> str:
    system_prompt = "You are a senior editor. Polish this blog post — fix grammar, improve clarity, strengthen weak sentences, ensure consistent tone. Output ONLY the improved blog post in markdown."
    prompt = f"Draft Blog Post:\n{draft}"
    return await call_ollama(system_prompt, prompt, json_format=False)

async def seo_agent(polished_post: str) -> str:
    system_prompt = "You are an SEO specialist. Generate metadata for this blog post and return a JSON object with: seo_title, meta_description, slug, primary_keyword, secondary_keywords (array of 5), reading_time, word_count. Output ONLY valid JSON."
    prompt = f"Polished Blog Post:\n{polished_post}"
    return await call_ollama(system_prompt, prompt, json_format=True)

async def generate_pipeline(topic: str) -> AsyncGenerator[str, None]:
    try:
        # Agent 1: Researcher
        yield json.dumps({"agent": "researcher", "status": "running", "message": "Researching topic..."}) + "\n"
        research_json = await researcher_agent(topic)
        yield json.dumps({"agent": "researcher", "status": "done", "output": research_json, "message": "Research complete."}) + "\n"
        
        # Agent 2: Writer
        yield json.dumps({"agent": "writer", "status": "running", "message": "Drafting blog post..."}) + "\n"
        draft = await writer_agent(research_json)
        yield json.dumps({"agent": "writer", "status": "done", "output": draft, "message": "Drafting complete."}) + "\n"
        
        # Agent 3: Editor
        yield json.dumps({"agent": "editor", "status": "running", "message": "Editing draft..."}) + "\n"
        polished_post = await editor_agent(draft)
        yield json.dumps({"agent": "editor", "status": "done", "output": polished_post, "message": "Editing complete."}) + "\n"
        
        # Agent 4: SEO
        yield json.dumps({"agent": "seo", "status": "running", "message": "Generating SEO metadata..."}) + "\n"
        seo_json = await seo_agent(polished_post)
        
        # Parse SEO to send cleanly
        try:
            seo_data = json.loads(seo_json)
        except:
            seo_data = {"raw": seo_json}
            
        yield json.dumps({"agent": "seo", "status": "done", "output": seo_json, "message": "SEO optimization complete."}) + "\n"
        
        # Final output
        try:
            research_data = json.loads(research_json)
        except:
            research_data = {"raw": research_json}
            
        yield json.dumps({
            "agent": "done", 
            "status": "done",
            "final_post": polished_post, 
            "seo": seo_data,
            "research": research_data
        }) + "\n"

    except Exception as e:
        yield json.dumps({"agent": "error", "status": "error", "message": str(e)}) + "\n"

@app.post("/generate")
async def generate_blog(request: GenerateRequest):
    return StreamingResponse(generate_pipeline(request.topic), media_type="application/x-ndjson")

@app.get("/health")
async def health_check():
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get("http://localhost:11434/")
            if response.status_code == 200:
                return {"status": "ok", "message": "Ollama is running"}
    except:
        pass
    return {"status": "error", "message": "Ollama is not running or accessible"}
