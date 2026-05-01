import os
import re
from datetime import datetime
from dotenv import load_dotenv
from pymongo import MongoClient
from bson import ObjectId
from werkzeug.security import generate_password_hash, check_password_hash

load_dotenv()

_client = None
_mongo_db = None

def get_mongo():
    global _client, _mongo_db
    if _mongo_db is None:
        uri = os.getenv('MONGO_URI', 'mongodb://localhost:27017/')
        _client = MongoClient(uri)
        _mongo_db = _client.get_database('alzdetect')
    return _mongo_db


# --- Dummy db so app.py's db.init_app / db.create_all / db.engine / db.session still import fine ---
class _FakeSession:
    def add(self, obj): pass
    def commit(self): pass

class _FakeEngine:
    def connect(self):
        return self
    def __enter__(self): return self
    def __exit__(self, *a): pass

class _FakeDB:
    session = _FakeSession()
    engine = _FakeEngine()
    def init_app(self, app): pass
    def create_all(self): pass

db = _FakeDB()


# ---------------------------------------------------------------------------
# User
# ---------------------------------------------------------------------------
class User:
    def __init__(self, username, name, email, role="admin", password=None, password_hash=None):
        self.username = username
        self.name = name
        self.email = email
        self.role = role
        self.password_hash = generate_password_hash(password) if password else password_hash

    def save(self):
        col = get_mongo()['users']
        col.update_one(
            {'username': self.username},
            {'$set': {
                'username': self.username,
                'name': self.name,
                'email': self.email,
                'role': self.role,
                'password_hash': self.password_hash
            }},
            upsert=True
        )
        return self.username

    @staticmethod
    def get_by_identity(identity):
        col = get_mongo()['users']
        doc = col.find_one({'$or': [{'username': identity}, {'email': identity}]})
        if not doc:
            return None
        return User(
            username=doc['username'],
            name=doc['name'],
            email=doc['email'],
            role=doc.get('role', 'admin'),
            password_hash=doc['password_hash']
        )

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def update_password(self, new_password):
        self.password_hash = generate_password_hash(new_password)
        self.save()


# ---------------------------------------------------------------------------
# PatientRecord
# ---------------------------------------------------------------------------
class PatientRecord:
    def __init__(self, patient_id, name, phone, age, gender,
                 ab42, tau, ptau, apoe, risk_score, ars_cat,
                 clinical_stage, prediction_date=None, doctor_id="admin"):
        self.patient_id = patient_id
        self.name = name
        self.phone = phone
        self.age = int(age) if age else 0
        self.gender = gender
        self.ab42 = float(ab42) if ab42 else 0.0
        self.tau = float(tau) if tau else 0.0
        self.ptau = float(ptau) if ptau else 0.0
        self.apoe = str(apoe)
        self.risk_score = float(risk_score) if risk_score else 0.0
        self.ars_cat = ars_cat
        self.clinical_stage = clinical_stage
        self.prediction_date = prediction_date if prediction_date else datetime.utcnow()
        self.doctor_id = doctor_id
        self.id = None

    def save(self):
        col = get_mongo()['patient_records']
        result = col.insert_one({
            'patient_id': self.patient_id,
            'name': self.name,
            'phone': self.phone,
            'age': self.age,
            'gender': self.gender,
            'ab42': self.ab42,
            'tau': self.tau,
            'ptau': self.ptau,
            'apoe': self.apoe,
            'risk_score': self.risk_score,
            'ars_cat': self.ars_cat,
            'clinical_stage': self.clinical_stage,
            'prediction_date': self.prediction_date,
            'doctor_id': self.doctor_id
        })
        self.id = str(result.inserted_id)
        return self.id

    # --- query shim so app.py's PatientRecord.query.* calls work ---
    class _Query:
        def __init__(self):
            self._filters = {}
            self._order = None

        def filter_by(self, **kwargs):
            self._filters.update(kwargs)
            return self

        def filter(self, *args):
            # not used in mongo path; kept for compat
            return self

        def order_by(self, *args):
            return self

        def all(self):
            col = get_mongo()['patient_records']
            docs = list(col.find(self._filters).sort('prediction_date', -1))
            return [PatientRecord._from_doc(d) for d in docs]

        def first(self):
            col = get_mongo()['patient_records']
            doc = col.find_one(self._filters)
            return PatientRecord._from_doc(doc) if doc else None

        def get(self, id_val):
            col = get_mongo()['patient_records']
            try:
                doc = col.find_one({'_id': ObjectId(str(id_val))})
            except Exception:
                doc = None
            return PatientRecord._from_doc(doc) if doc else None

        def delete(self, synchronize_session=False):
            col = get_mongo()['patient_records']
            col.delete_many(self._filters)

        def ilike(self, pattern):
            return self

    query = _Query()

    @staticmethod
    def _from_doc(doc):
        if not doc:
            return None
        r = PatientRecord(
            patient_id=doc.get('patient_id', ''),
            name=doc.get('name', ''),
            phone=doc.get('phone', ''),
            age=doc.get('age', 0),
            gender=doc.get('gender', ''),
            ab42=doc.get('ab42', 0.0),
            tau=doc.get('tau', 0.0),
            ptau=doc.get('ptau', 0.0),
            apoe=doc.get('apoe', '0'),
            risk_score=doc.get('risk_score', 0.0),
            ars_cat=doc.get('ars_cat', ''),
            clinical_stage=doc.get('clinical_stage', ''),
            prediction_date=doc.get('prediction_date'),
            doctor_id=doc.get('doctor_id', 'admin')
        )
        r.id = str(doc.get('_id', ''))
        return r

    @classmethod
    def format_for_api(cls, record):
        if isinstance(record, dict):
            return record
        pd_val = record.prediction_date
        return {
            "id": str(record.id or ''),
            "patient_id": record.patient_id,
            "name": record.name,
            "phone": record.phone,
            "age": record.age,
            "gender": record.gender,
            "ab42": record.ab42,
            "tau": record.tau,
            "ptau": record.ptau,
            "apoe": record.apoe,
            "risk_score": record.risk_score,
            "ars_cat": record.ars_cat,
            "clinical_stage": record.clinical_stage,
            "prediction_date": pd_val.strftime('%Y-%m-%d %H:%M:%S') if isinstance(pd_val, datetime) else str(pd_val or ''),
            "doctor_id": record.doctor_id
        }
