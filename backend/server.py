from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from groq import AsyncGroq
import PyPDF2
from docx import Document
import io
from sentence_transformers import SentenceTransformer
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
import json
import requests
from bs4 import BeautifulSoup

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Groq client
groq_api_key = os.environ.get('GROQ_API_KEY', '')
groq_client = AsyncGroq(api_key=groq_api_key) if groq_api_key else None

# Load embedding model
embedding_model = SentenceTransformer('all-MiniLM-L6-v2')

# JWT configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Security
security = HTTPBearer()

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============ MODELS ============

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str  # 'student' or 'teacher'

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    role: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TokenResponse(BaseModel):
    token: str
    user: User

class Document(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    content: str
    teacher_id: str
    teacher_name: str
    file_type: str
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    embedding: Optional[List[float]] = None

class ChatMessage(BaseModel):
    document_id: str
    message: str

class ChatResponse(BaseModel):
    response: str
    citations: List[str] = []

class Quiz(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    teacher_id: str
    teacher_name: str
    questions: List[Dict[str, Any]]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class QuizCreate(BaseModel):
    title: str
    description: str
    document_id: Optional[str] = None
    num_questions: int = 5

class QuizSubmission(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    quiz_id: str
    student_id: str
    student_name: str
    answers: List[Dict[str, Any]]
    score: float
    submitted_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class QuizSubmit(BaseModel):
    quiz_id: str
    answers: List[Dict[str, Any]]

class ProgressTracker(BaseModel):
    model_config = ConfigDict(extra="ignore")
    student_id: str
    quizzes_taken: int = 0
    total_score: float = 0.0
    documents_accessed: int = 0
    questions_asked: int = 0
    last_activity: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ResearchQuery(BaseModel):
    query: str
    num_results: int = 5

class KnowledgeGraphNode(BaseModel):
    id: str
    name: str
    type: str
    description: str

class KnowledgeGraphLink(BaseModel):
    source: str
    target: str
    relationship: str

class KnowledgeGraph(BaseModel):
    nodes: List[KnowledgeGraphNode]
    links: List[KnowledgeGraphLink]

# ============ HELPER FUNCTIONS ============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

async def get_teacher_user(current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'teacher':
        raise HTTPException(status_code=403, detail="Only teachers can perform this action")
    return current_user

def extract_text_from_pdf(file_bytes: bytes) -> str:
    try:
        pdf_file = io.BytesIO(file_bytes)
        pdf_reader = PyPDF2.PdfReader(pdf_file)
        text = ""
        for page in pdf_reader.pages:
            text += page.extract_text() + "\n"
        return text
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading PDF: {str(e)}")

def extract_text_from_docx(file_bytes: bytes) -> str:
    try:
        docx_file = io.BytesIO(file_bytes)
        doc = Document(docx_file)
        text = "\n".join([para.text for para in doc.paragraphs])
        return text
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading DOCX: {str(e)}")

def generate_embedding(text: str) -> List[float]:
    embedding = embedding_model.encode(text)
    return embedding.tolist()

async def simple_web_search(query: str, num_results: int = 5) -> List[Dict[str, str]]:
    try:
        headers = {'User-Agent': 'Mozilla/5.0'}
        search_url = f"https://www.google.com/search?q={query}"
        response = requests.get(search_url, headers=headers, timeout=10)
        soup = BeautifulSoup(response.text, 'html.parser')
        
        results = []
        for g in soup.find_all('div', class_='g')[:num_results]:
            title_elem = g.find('h3')
            link_elem = g.find('a')
            snippet_elem = g.find('div', class_='VwiC3b')
            
            if title_elem and link_elem:
                results.append({
                    'title': title_elem.get_text(),
                    'link': link_elem['href'],
                    'snippet': snippet_elem.get_text() if snippet_elem else ''
                })
        
        return results
    except Exception as e:
        return [{'title': 'Search unavailable', 'link': '', 'snippet': str(e)}]

# ============ AUTH ROUTES ============

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(
        email=user_data.email,
        name=user_data.name,
        role=user_data.role
    )
    
    user_dict = user.model_dump()
    user_dict['password'] = hash_password(user_data.password)
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Create token
    token = create_token(user.id, user.email, user.role)
    
    return TokenResponse(token=token, user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(login_data: UserLogin):
    user_doc = await db.users.find_one({"email": login_data.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(login_data.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user = User(
        id=user_doc['id'],
        email=user_doc['email'],
        name=user_doc['name'],
        role=user_doc['role']
    )
    
    token = create_token(user.id, user.email, user.role)
    
    return TokenResponse(token=token, user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    user_doc = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0, "password": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user_doc)

# ============ DOCUMENT ROUTES ============

@api_router.post("/documents/upload")
async def upload_document(
    file: UploadFile = File(...),
    title: str = None,
    current_user: dict = Depends(get_teacher_user)
):
    if not file.filename.endswith(('.pdf', '.docx')):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")
    
    file_bytes = await file.read()
    
    # Extract text
    if file.filename.endswith('.pdf'):
        text = extract_text_from_pdf(file_bytes)
        file_type = 'pdf'
    else:
        text = extract_text_from_docx(file_bytes)
        file_type = 'docx'
    
    # Generate embedding
    embedding = generate_embedding(text)
    
    # Create document
    doc = Document(
        title=title or file.filename,
        content=text,
        teacher_id=current_user['user_id'],
        teacher_name=current_user['email'],
        file_type=file_type,
        embedding=embedding
    )
    
    doc_dict = doc.model_dump()
    doc_dict['uploaded_at'] = doc_dict['uploaded_at'].isoformat()
    
    await db.documents.insert_one(doc_dict)
    
    return {"message": "Document uploaded successfully", "id": doc.id}

@api_router.get("/documents")
async def get_documents(current_user: dict = Depends(get_current_user)):
    docs = await db.documents.find({}, {"_id": 0, "content": 0, "embedding": 0}).to_list(1000)
    return docs

@api_router.get("/documents/{document_id}")
async def get_document(document_id: str, current_user: dict = Depends(get_current_user)):
    doc = await db.documents.find_one({"id": document_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc

# ============ CHAT/QA ROUTES ============

@api_router.post("/chat/ask", response_model=ChatResponse)
async def ask_question(chat: ChatMessage, current_user: dict = Depends(get_current_user)):
    if not groq_client:
        raise HTTPException(status_code=503, detail="Groq API key not configured")
    
    # Get document
    doc = await db.documents.find_one({"id": chat.document_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Update progress
    await db.progress.update_one(
        {"student_id": current_user['user_id']},
        {
            "$inc": {"questions_asked": 1},
            "$set": {"last_activity": datetime.now(timezone.utc).isoformat()}
        },
        upsert=True
    )
    
    # Query embedding
    query_embedding = generate_embedding(chat.message)
    doc_embedding = np.array(doc['embedding'])
    
    # Get relevant context (simplified - in production, chunk the document)
    context = doc['content'][:3000]  # Limit context
    
    # Ask Groq
    messages = [
        {"role": "system", "content": "You are a helpful educational assistant. Answer questions based on the provided document context. Provide clear, step-by-step explanations."},
        {"role": "user", "content": f"Context:\n{context}\n\nQuestion: {chat.message}"}
    ]
    
    try:
        completion = await groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            temperature=0.7,
            max_tokens=1024
        )
        
        response_text = completion.choices[0].message.content
        
        return ChatResponse(
            response=response_text,
            citations=[doc['title']]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error querying Groq: {str(e)}")

# ============ PROBLEM SOLVING ROUTE ============

@api_router.post("/solve-problem")
async def solve_problem(problem: Dict[str, str], current_user: dict = Depends(get_current_user)):
    if not groq_client:
        raise HTTPException(status_code=503, detail="Groq API key not configured")
    
    messages = [
        {"role": "system", "content": "You are an expert problem solver. Break down problems into clear steps and provide detailed solutions with reasoning."},
        {"role": "user", "content": problem['question']}
    ]
    
    try:
        completion = await groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            temperature=0.3,
            max_tokens=2048
        )
        
        return {"solution": completion.choices[0].message.content}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

# ============ QUIZ ROUTES ============

@api_router.post("/quiz/generate", response_model=Quiz)
async def generate_quiz(quiz_data: QuizCreate, current_user: dict = Depends(get_teacher_user)):
    if not groq_client:
        raise HTTPException(status_code=503, detail="Groq API key not configured")
    
    context = ""
    if quiz_data.document_id:
        doc = await db.documents.find_one({"id": quiz_data.document_id}, {"_id": 0})
        if doc:
            context = doc['content'][:2000]
    
    prompt = f"""Generate {quiz_data.num_questions} multiple choice questions for a quiz titled "{quiz_data.title}".
    
{f'Based on this content: {context}' if context else ''}

Return ONLY a JSON array of questions in this exact format:
[
  {{
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct_answer": 0
  }}
]

Make sure the JSON is valid and parseable."""
    
    try:
        completion = await groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.8,
            max_tokens=2048
        )
        
        response_text = completion.choices[0].message.content
        
        # Extract JSON from response
        start = response_text.find('[')
        end = response_text.rfind(']') + 1
        if start != -1 and end > start:
            json_text = response_text[start:end]
            questions = json.loads(json_text)
        else:
            questions = json.loads(response_text)
        
        quiz = Quiz(
            title=quiz_data.title,
            description=quiz_data.description,
            teacher_id=current_user['user_id'],
            teacher_name=current_user['email'],
            questions=questions
        )
        
        quiz_dict = quiz.model_dump()
        quiz_dict['created_at'] = quiz_dict['created_at'].isoformat()
        
        await db.quizzes.insert_one(quiz_dict)
        
        return quiz
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating quiz: {str(e)}")

@api_router.get("/quiz/all")
async def get_all_quizzes(current_user: dict = Depends(get_current_user)):
    quizzes = await db.quizzes.find({}, {"_id": 0}).to_list(1000)
    return quizzes

@api_router.get("/quiz/{quiz_id}")
async def get_quiz(quiz_id: str, current_user: dict = Depends(get_current_user)):
    quiz = await db.quizzes.find_one({"id": quiz_id}, {"_id": 0})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    return quiz

@api_router.post("/quiz/submit", response_model=QuizSubmission)
async def submit_quiz(submission: QuizSubmit, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'student':
        raise HTTPException(status_code=403, detail="Only students can submit quizzes")
    
    quiz = await db.quizzes.find_one({"id": submission.quiz_id}, {"_id": 0})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    
    # Calculate score
    correct = 0
    total = len(quiz['questions'])
    
    for i, answer in enumerate(submission.answers):
        if i < len(quiz['questions']):
            if answer.get('selected_answer') == quiz['questions'][i]['correct_answer']:
                correct += 1
    
    score = (correct / total) * 100 if total > 0 else 0
    
    # Create submission
    quiz_submission = QuizSubmission(
        quiz_id=submission.quiz_id,
        student_id=current_user['user_id'],
        student_name=current_user['email'],
        answers=submission.answers,
        score=score
    )
    
    sub_dict = quiz_submission.model_dump()
    sub_dict['submitted_at'] = sub_dict['submitted_at'].isoformat()
    
    await db.quiz_submissions.insert_one(sub_dict)
    
    # Update progress
    await db.progress.update_one(
        {"student_id": current_user['user_id']},
        {
            "$inc": {"quizzes_taken": 1, "total_score": score},
            "$set": {"last_activity": datetime.now(timezone.utc).isoformat()}
        },
        upsert=True
    )
    
    return quiz_submission

@api_router.get("/quiz/submissions/{quiz_id}")
async def get_quiz_submissions(quiz_id: str, current_user: dict = Depends(get_teacher_user)):
    submissions = await db.quiz_submissions.find({"quiz_id": quiz_id}, {"_id": 0}).to_list(1000)
    return submissions

# ============ PROGRESS ROUTES ============

@api_router.get("/progress/{student_id}")
async def get_student_progress(student_id: str, current_user: dict = Depends(get_current_user)):
    # Teachers can view any student, students can only view their own
    if current_user['role'] == 'student' and current_user['user_id'] != student_id:
        raise HTTPException(status_code=403, detail="Cannot view other students' progress")
    
    progress = await db.progress.find_one({"student_id": student_id}, {"_id": 0})
    if not progress:
        progress = ProgressTracker(student_id=student_id).model_dump()
    
    # Get submissions for detailed progress
    submissions = await db.quiz_submissions.find({"student_id": student_id}, {"_id": 0}).to_list(1000)
    
    return {
        "progress": progress,
        "submissions": submissions
    }

@api_router.get("/progress/students/all")
async def get_all_students_progress(current_user: dict = Depends(get_teacher_user)):
    students = await db.users.find({"role": "student"}, {"_id": 0, "password": 0}).to_list(1000)
    
    progress_list = []
    for student in students:
        progress = await db.progress.find_one({"student_id": student['id']}, {"_id": 0})
        if not progress:
            progress = ProgressTracker(student_id=student['id']).model_dump()
        
        progress_list.append({
            "student": student,
            "progress": progress
        })
    
    return progress_list

# ============ KNOWLEDGE GRAPH ROUTE ============

@api_router.get("/knowledge-graph/{document_id}", response_model=KnowledgeGraph)
async def get_knowledge_graph(document_id: str, current_user: dict = Depends(get_current_user)):
    if not groq_client:
        raise HTTPException(status_code=503, detail="Groq API key not configured")
    
    doc = await db.documents.find_one({"id": document_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check cache
    cached_graph = await db.knowledge_graphs.find_one({"document_id": document_id}, {"_id": 0})
    if cached_graph:
        return KnowledgeGraph(nodes=cached_graph['nodes'], links=cached_graph['links'])
    
    # Generate knowledge graph
    context = doc['content'][:2000]
    
    prompt = f"""Extract key concepts and their relationships from this text.
Return ONLY a JSON object with this structure:
{{
  "nodes": [
    {{"id": "1", "name": "Concept Name", "type": "concept", "description": "Brief description"}}
  ],
  "links": [
    {{"source": "1", "target": "2", "relationship": "relates to"}}
  ]
}}

Text: {context}"""
    
    try:
        completion = await groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.5,
            max_tokens=1500
        )
        
        response_text = completion.choices[0].message.content
        
        # Parse JSON
        start = response_text.find('{')
        end = response_text.rfind('}') + 1
        if start != -1 and end > start:
            json_text = response_text[start:end]
            graph_data = json.loads(json_text)
        else:
            graph_data = json.loads(response_text)
        
        # Cache the graph
        await db.knowledge_graphs.insert_one({
            "document_id": document_id,
            "nodes": graph_data['nodes'],
            "links": graph_data['links']
        })
        
        return KnowledgeGraph(nodes=graph_data['nodes'], links=graph_data['links'])
    except Exception as e:
        # Return a simple default graph on error
        return KnowledgeGraph(
            nodes=[{"id": "1", "name": doc['title'], "type": "document", "description": "Main document"}],
            links=[]
        )

# ============ RESEARCH ROUTE ============

@api_router.post("/research")
async def perform_research(query: ResearchQuery, current_user: dict = Depends(get_current_user)):
    results = await simple_web_search(query.query, query.num_results)
    return {"results": results}

# ============ ROOT ROUTES ============

@api_router.get("/")
async def root():
    return {"message": "Nebula Learn API"}

# Include router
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