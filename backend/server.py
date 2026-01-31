from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Any, Dict
import uuid
from datetime import datetime, timezone
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Google Sheets Web App URL - Embedded
GOOGLE_SHEETS_URL = "https://script.google.com/macros/s/AKfycbyfxT0wgdv-SlPpU-9jR9hvcf1sF9WMAEKBqDEr38tvqn3AIDFK_uifIi_Q7Pppbz1fsg/exec"

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ===== MODELS =====

class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    success: bool
    message: str

class Entrata(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    data: str
    categoria: str
    importo: float
    descrizione: str = ""
    note: str = ""

class Spesa(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    data: str
    categoria: str
    importo: float
    descrizione: str = ""
    note: str = ""

class Risparmio(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    data: str
    obiettivo: str
    importo: float
    descrizione: str = ""

class Obiettivo(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    importoObiettivo: float
    importoCorrente: float = 0

class Bolletta(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    importo: float
    scadenza: str
    ricorrenza: str = "mensile"
    note: str = ""
    pagata: bool = False

class Nota(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    data: str
    testo: str

class AppData(BaseModel):
    entrate: List[Entrata] = []
    spese: List[Spesa] = []
    risparmi: List[Risparmio] = []
    obiettivi: List[Obiettivo] = []
    bollette: List[Bolletta] = []
    note: List[Nota] = []
    categorieEntrate: List[str] = ["Stipendio", "Bonus", "Freelance", "Investimenti", "Rimborsi", "Altro"]
    categorieSpese: List[str] = ["Alimentari", "Trasporti", "Bollette", "Abbonamenti", "Salute", "Svago", "Shopping", "Casa", "Altro"]

class SyncRequest(BaseModel):
    data: AppData
    timestamp: int

class DeleteItemRequest(BaseModel):
    item_type: str  # entrate, spese, risparmi, obiettivi, bollette, note
    item_id: str

# ===== AUTH =====
# Hardcoded credentials
VALID_USERNAME = "Arasay"
VALID_PASSWORD = "187Aarasay26"

@api_router.post("/auth/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    if request.username == VALID_USERNAME and request.password == VALID_PASSWORD:
        return LoginResponse(success=True, message="Login effettuato con successo")
    raise HTTPException(status_code=401, detail="Credenziali non valide")

# ===== GOOGLE SHEETS SYNC =====

@api_router.get("/sync/download")
async def download_from_google_sheets():
    """Download data from Google Sheets"""
    try:
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            response = await client.get(GOOGLE_SHEETS_URL)
            if response.status_code == 200:
                try:
                    data = response.json()
                    return {"success": True, "data": data}
                except Exception as json_err:
                    logging.error(f"JSON parse error: {str(json_err)}, response: {response.text[:500]}")
                    return {"success": False, "error": "Invalid JSON response"}
            else:
                return {"success": False, "error": f"Status: {response.status_code}"}
    except Exception as e:
        logging.error(f"Download error: {str(e)}")
        return {"success": False, "error": str(e)}

@api_router.post("/sync/upload")
async def upload_to_google_sheets(request: SyncRequest):
    """Upload data to Google Sheets"""
    try:
        payload = {
            "timestamp": request.timestamp,
            "data": request.data.model_dump()
        }
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            response = await client.post(
                GOOGLE_SHEETS_URL,
                json=payload,
                headers={"Content-Type": "application/json"}
            )
            # Google Apps Script redirects, so we might get various status codes
            return {"success": True, "message": "Dati inviati a Google Sheets"}
    except Exception as e:
        logging.error(f"Upload error: {str(e)}")
        return {"success": False, "error": str(e)}

@api_router.post("/sync/delete-item")
async def delete_item_and_sync(request: DeleteItemRequest):
    """Delete a specific item and sync with Google Sheets"""
    try:
        # First get current data from Google Sheets
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(GOOGLE_SHEETS_URL)
            if response.status_code != 200:
                return {"success": False, "error": "Impossibile ottenere dati da Google Sheets"}
            
            result = response.json()
            if not result.get("data"):
                return {"success": False, "error": "Nessun dato trovato"}
            
            current_data = result["data"]
            
            # Remove the item from the appropriate list
            item_type = request.item_type
            item_id = request.item_id
            
            if item_type in current_data and isinstance(current_data[item_type], list):
                current_data[item_type] = [
                    item for item in current_data[item_type] 
                    if item.get("id") != item_id
                ]
            
            # Upload updated data back to Google Sheets
            payload = {
                "timestamp": int(datetime.now(timezone.utc).timestamp() * 1000),
                "data": current_data
            }
            
            upload_response = await client.post(
                GOOGLE_SHEETS_URL,
                json=payload,
                headers={"Content-Type": "application/json"},
                follow_redirects=True
            )
            
            return {"success": True, "message": f"Elemento eliminato e sincronizzato"}
    except Exception as e:
        logging.error(f"Delete and sync error: {str(e)}")
        return {"success": False, "error": str(e)}

# ===== LOCAL BACKUP (MongoDB) =====

@api_router.post("/backup/save")
async def save_local_backup(request: SyncRequest):
    """Save data to local MongoDB as backup"""
    try:
        doc = {
            "timestamp": request.timestamp,
            "data": request.data.model_dump(),
            "saved_at": datetime.now(timezone.utc).isoformat()
        }
        await db.bilancio_backup.delete_many({})
        await db.bilancio_backup.insert_one(doc)
        return {"success": True, "message": "Backup locale salvato"}
    except Exception as e:
        return {"success": False, "error": str(e)}

@api_router.get("/backup/load")
async def load_local_backup():
    """Load data from local MongoDB backup"""
    try:
        backup = await db.bilancio_backup.find_one({}, {"_id": 0})
        if backup:
            return {"success": True, "data": backup}
        return {"success": False, "error": "Nessun backup trovato"}
    except Exception as e:
        return {"success": False, "error": str(e)}

@api_router.get("/")
async def root():
    return {"message": "Bilancio API - Powered by Google Sheets"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
