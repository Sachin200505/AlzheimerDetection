import os
from pymongo import MongoClient
import certifi
from dotenv import load_dotenv

load_dotenv(r'c:\Users\sachi\Pictures\Final Year Project\backend\.env')

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/alzdetect")
client = MongoClient(MONGO_URI, tlsCAFile=certifi.where(), tlsAllowInvalidCertificates=True)
db = client.get_database() if client.get_database() else client['alzdetect']
patient_records_collection = db['patient_records']

pipeline = [
    {"$sort": {"prediction_date": -1}},
    {"$group": {
        "_id": {"phone": "$phone", "name": "$name"},
        "mongo_id": {"$first": "$_id"},
        "patient_id": {"$first": "$patient_id"},
        "name": {"$first": "$name"},
        "phone": {"$first": "$phone"},
        "age": {"$first": "$age"},
        "gender": {"$first": "$gender"},
        "risk_score": {"$first": "$risk_score"},
        "clinical_stage": {"$first": "$clinical_stage"},
        "prediction_date": {"$first": "$prediction_date"}
    }},
    {"$project": {
        "_id": "$mongo_id",
        "patient_id": 1,
        "name": 1,
        "phone": 1,
        "age": 1,
        "gender": 1,
        "risk_score": 1,
        "clinical_stage": 1,
        "prediction_date": 1
    }},
    {"$sort": {"prediction_date": -1}}
]

try:
    res = list(patient_records_collection.aggregate(pipeline))
    print(f"Success! Found {len(res)} unique patients.")
    for p in res[:2]:
        print(p)
except Exception as e:
    print(f"Error: {e}")
