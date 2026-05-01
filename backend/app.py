from flask import Flask, render_template, request, send_file, jsonify
import logging
logging.basicConfig(filename='backend.log', level=logging.DEBUG, 
                    format='%(asctime)s %(levelname)s %(name)s %(threadName)s : %(message)s')

from flask_cors import CORS
import joblib
import numpy as np
import pandas as pd
from datetime import datetime
import io
import os
import tensorflow as tf
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

from inference import (
    calculate_ars, 
    estimate_progression, 
    generate_interpretation, 
    get_biomarker_ranges, 
    get_ratio_status, 
    generate_recommendations
)
from explainability import generate_shap_explanation
from database import db, PatientRecord, User
import csv

tf.get_logger().setLevel('ERROR')
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'

app = Flask(__name__)
# Database Configuration - MongoDB
app.config['MONGO_URI'] = os.getenv('MONGO_URI', 'mongodb://localhost:27017/alzdetect')
db.init_app(app)

with app.app_context():
    db.create_all()

CORS(app)

MODEL_DIR = 'model'
FINAL_ENSEMBLE_MODEL_PATH = os.path.join(MODEL_DIR, 'final_ensemble_model.pkl')
CNN_MODEL_PATH = os.path.join(MODEL_DIR, 'cnn_model.h5')
SCALER_PATH = os.path.join(MODEL_DIR, 'new_scaler.pkl')
LABEL_ENCODER_PATH = os.path.join(MODEL_DIR, 'new_label_encoder.pkl')

ensemble_model = None
cnn_model = None
feature_extractor = None
scaler = None
label_encoder = None
num_features = None 

def load_artifacts():
    global ensemble_model, cnn_model, feature_extractor, scaler, label_encoder, num_features
    try:
        ensemble_model = joblib.load(FINAL_ENSEMBLE_MODEL_PATH)
        cnn_model = tf.keras.models.load_model(CNN_MODEL_PATH)
        feature_extractor = tf.keras.Model(inputs=cnn_model.inputs, outputs=cnn_model.get_layer('dense_1').output)



        scaler = joblib.load(SCALER_PATH)
        label_encoder = joblib.load(LABEL_ENCODER_PATH)
        num_features = scaler.n_features_in_
        print("All model artifacts loaded successfully.")
    except Exception as e:
        print(f"Error loading model artifacts: {e}")
        exit(1)

try:
    load_artifacts()
except Exception as e:
    logging.error(f"Failed to load artifacts: {e}", exc_info=True)
    exit(1)


# --- Shared Logic ---
def perform_prediction(ab42, tau, ptau, apoe):
    # Ensure numeric types and handle None
    try:
        ab42 = float(ab42) if ab42 is not None else 0.0
        tau = float(tau) if tau is not None else 0.0
        ptau = float(ptau) if ptau is not None else 0.0
        apoe = int(apoe) if apoe is not None else 0
    except (ValueError, TypeError):
        # Fallback to defaults to prevent system crash
        ab42, tau, ptau, apoe = 0.0, 0.0, 0.0, 0
        
    # Feature Engineering (SYNCED WITH 9-FEATURE Training)
    tau_ab42_ratio = tau / ab42 if ab42 != 0 else 0
    ptau_ab42_ratio = ptau / ab42 if ab42 != 0 else 0 
    total_tau = tau + ptau
    ab42_tau_index = ab42 / (tau + ptau + 1)
    biomarker_intensity = np.log1p(max(0, tau)) * np.log1p(max(0, ptau))
    
    input_features = np.array([[
        ab42, tau, ptau, apoe, 
        tau_ab42_ratio, ptau_ab42_ratio, 
        total_tau, ab42_tau_index, biomarker_intensity
    ]]) 
    scaled_features = scaler.transform(input_features)
    cnn_input = scaled_features.reshape(scaled_features.shape[0], scaled_features.shape[1], 1)

    cnn_output_features = feature_extractor.predict(cnn_input, verbose=0)
    final_ensemble_input = np.hstack([scaled_features, cnn_output_features])

    proba_prediction = ensemble_model.predict_proba(final_ensemble_input)[0]
    predicted_class_idx = np.argmax(proba_prediction)
    confidence = proba_prediction[predicted_class_idx] * 100
    prediction_stage = label_encoder.inverse_transform([predicted_class_idx])[0]
    
    # Standardize terminology (Mapping MCI -> Mild Demented as per user requirement)
    if prediction_stage == 'Mild Cognitive Impairment' or prediction_stage == 'MCI':
        prediction_stage = 'Mild Demented'
    
    ars_value, ars_category = calculate_ars(ab42, tau, ptau, apoe, tau_ab42_ratio, ptau_ab42_ratio)
    progression = estimate_progression(proba_prediction, prediction_stage)
    
    feature_names = [
        'Aβ42', 'Tau', 'pTau', 'ApoE', 
        'Tau/Aβ42', 'pTau/Aβ42', 
        'Total Tau', 'Aβ42 Index', 'Intensity'
    ] + [f"CNN_F{i}" for i in range(cnn_output_features.shape[1])]
    
    shap_result = None
    try:
        shap_result = generate_shap_explanation(final_ensemble_input, feature_names)
    except Exception as e:
        logging.error(f"SHAP explanation failed: {e}")

    clinical_narrative = generate_interpretation(prediction_stage, ars_value, shap_result['top_contributors'] if shap_result else ["N/A"])
    clinical_recs = generate_recommendations(prediction_stage, ars_value)
    ratio_stats = get_ratio_status(tau_ab42_ratio, ptau_ab42_ratio)
    
    biomarker_metadata = get_biomarker_ranges()
    range_positions = {}
    for key in ['Aβ42', 'Tau', 'pTau']:
        try:
            meta = biomarker_metadata[key]
            val = float([ab42, tau, ptau][['Aβ42', 'Tau', 'pTau'].index(key)])
            div = (meta['max'] - meta['min'])
            pos = ((val - meta['min']) / div * 100) if div != 0 else 50
            range_positions[key] = max(0, min(100, pos))
        except:
            range_positions[key] = 0.0

    return {
        "stage": prediction_stage,
        "confidence": f"{confidence:.2f}%",
        "ars_score": f"{ars_value:.1f}",
        "ars_cat": ars_category,
        "progression": {k: float(v) for k, v in progression.items()},
        "top_contrib": [str(c) for c in shap_result['top_contributors']] if shap_result else [],
        "shap_values": [float(v) for v in shap_result['shap_values']] if shap_result else [],
        "feature_names": [str(n) for n in feature_names],
        "interpretation": clinical_narrative,
        "range_pos": {k: float(v) for k, v in range_positions.items()},
        "recommendations": clinical_recs,
        "ratio_stats": ratio_stats,
        "shap_result": shap_result
    }

# --- Shared Logic ---
def check_db_connection():
    """Helper to check if MongoDB is accessible."""
    try:
        from database import get_mongo
        get_mongo().client.admin.command('ping')
        return True
    except Exception as e:
        logging.error(f"Database connection check failed: {e}")
        return False

@app.errorhandler(Exception)
def handle_exception(e):
    """Global error handler for unhandled exceptions."""
    logging.error(f"Unhandled exception: {e}", exc_info=True)
    return jsonify({"success": False, "error": "Internal Server Error. Check backend.log for details.", "message": str(e)}), 500

# --- API Endpoints ---
@app.route('/api/login', methods=['POST'])
def api_login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    user = User.get_by_identity(username)
    if user and user.check_password(password):
        return jsonify({
            "success": True, 
            "token": "mock-jwt-token", 
            "user": {
                "username": user.username,
                "name": user.name, 
                "email": user.email,
                "role": user.role
            }
        })
    return jsonify({"success": False, "message": "Invalid credentials"}), 401

@app.route('/api/profile/update', methods=['POST'])
def update_profile():
    data = request.json
    print(f"DEBUG: Profile Update Request Received: {data}")
    username = data.get('username')
    current_password = data.get('current_password')
    new_name = data.get('name')
    new_email = data.get('email')
    new_password = data.get('new_password')
    
    user = User.get_by_identity(username)
    if not user:
        print(f"DEBUG: Profile update failed - identity '{username}' not found in database.")
        return jsonify({"success": False, "message": f"User '{username}' not found"}), 404
        
    if not user.check_password(current_password):
        print(f"DEBUG: Password verification failed for {username}")
        return jsonify({"success": False, "message": "Verification failed: Current password incorrect"}), 401
    
    # Update fields
    try:
        user.name = new_name
        user.email = new_email
        if new_password:
            user.update_password(new_password)
        else:
            user.save()
        print(f"DEBUG: Profile updated successfully for {username}")
    except Exception as e:
        print(f"DEBUG: Error saving user profile: {str(e)}")
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500
        
    return jsonify({
        "success": True, 
        "message": "Profile updated successfully.",
        "user": {
            "username": user.username,
            "name": user.name, 
            "email": user.email,
            "role": user.role
        }
    })

@app.route('/api/biomarker-metadata', methods=['GET'])
def api_metadata():
    return jsonify(get_biomarker_ranges())

@app.route('/api/predict', methods=['POST'])
def api_predict():
    if not check_db_connection():
        return jsonify({"success": False, "error": "Database Connection Failed. Please ensure the local PostgreSQL service is running."}), 503
    
    try:
        data = request.json
        if not data:
            return jsonify({"success": False, "error": "Empty request payload."}), 400
            
        # Extract patient info
        name = data.get('patient_name', 'Unknown')
        phone = data.get('phone', 'N/A')
        
        try:
            age = int(data.get('age', 0))
        except (ValueError, TypeError):
            age = 0
            
        gender = data.get('gender', 'N/A')
        
        # Validating critical biomarkers exist
        for field in ['ab42', 'tau', 'ptau', 'apoe']:
            val = data.get(field)
            if val is None or str(val).strip() == '':
                return jsonify({"success": False, "error": f"Missing or invalid biomarker: {field.upper()}"}), 400
        
        # ML Prediction
        res = perform_prediction(data['ab42'], data['tau'], data['ptau'], data['apoe'])
        
        # Save to Database
        # Reuse existing patient_id if provided by the frontend autocomplete, else generate new
        p_id = data.get('patient_id')
        if not p_id:
            p_id = f"P-{datetime.now().strftime('%Y%m%d%H%M%S')}"
            
        new_record = PatientRecord(
            patient_id=p_id,
            name=name,
            phone=phone,
            age=age,
            gender=gender,
            ab42=float(data['ab42']),
            tau=float(data['tau']),
            ptau=float(data['ptau']),
            apoe=int(data['apoe']),
            risk_score=float(res['ars_score']),
            ars_cat=res['ars_cat'],
            clinical_stage=res['stage']
        )
        new_record.save()
        
        # Remove shap_result object as it's for internal use (PDF)
        res.pop('shap_result', None)
        res['patient_id'] = p_id
        return jsonify(res)
    except Exception as e:
        logging.error(f"API Predict Error: {e}", exc_info=True)
        return jsonify({"success": False, "error": f"System error: {str(e)}"}), 400

@app.route('/api/dashboard-stats', methods=['GET'])
def api_dashboard_stats():
    if not check_db_connection():
        return jsonify({"error": "Database Connection Failed."}), 503
    
    try:
        from database import get_mongo
        col = get_mongo()['patient_records']
        records = list(col.find())
        total = len(records)
        stages = {"Non-Demented": 0, "Mild Demented": 0, "Moderate Demented": 0, "Severe Demented": 0}
        for r in records:
            if r.get('clinical_stage') in stages:
                stages[r['clinical_stage']] += 1

        # Age Analysis
        age_groups = {"Under 40": 0, "40-50": 0, "50-60": 0, "60-70": 0, "70-80": 0, "80+": 0}
        for r in records:
            age = r.get('age') or 0
            if age < 40: age_groups["Under 40"] += 1
            elif age < 50: age_groups["40-50"] += 1
            elif age < 60: age_groups["50-60"] += 1
            elif age < 70: age_groups["60-70"] += 1
            elif age < 80: age_groups["70-80"] += 1
            else: age_groups["80+"] += 1

        # Gender
        gender = {"Male": 0, "Female": 0}
        for r in records:
            if r.get('gender') in gender:
                gender[r['gender']] += 1

        # Biomarker trends (averages)
        avg_ab42 = sum(r.get('ab42') or 0 for r in records) / total if total > 0 else 0
        avg_tau  = sum(r.get('tau')  or 0 for r in records) / total if total > 0 else 0
        avg_ptau = sum(r.get('ptau') or 0 for r in records) / total if total > 0 else 0

        # Unique patients count
        unique_patients_set = set((r.get('name'), r.get('phone')) for r in records)
        total_unique = len(unique_patients_set)

        # Risk breakdown
        high_risk = len([r for r in records if r.get('ars_cat') == "High Risk"])
        mod_risk  = len([r for r in records if r.get('ars_cat') == "Moderate Risk"])
        low_risk  = len([r for r in records if r.get('ars_cat') in ["Low Risk", "Healthy"]])

        return jsonify({
            "total_patients": total_unique,
            "high_risk": high_risk,
            "moderate_risk": mod_risk,
            "low_risk": low_risk,
            "stage_dist": stages,
            "age_dist": age_groups,
            "gender_dist": gender,
            "avg_biomarkers": {
                "ab42": f"{avg_ab42:.1f}",
                "tau": f"{avg_tau:.1f}",
                "ptau": f"{avg_ptau:.1f}"
            }
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/patients', methods=['GET'])
def api_patients():
    if not check_db_connection():
        return jsonify({"error": "Database Connection Failed."}), 503
    
    try:
        from database import get_mongo
        import re as _re
        search = request.args.get('search', '')
        page = int(request.args.get('page', 1))
        limit = int(request.args.get('limit', 10))
        skip = (page - 1) * limit

        col = get_mongo()['patient_records']
        query = {}
        if search:
            pattern = _re.compile(search, _re.IGNORECASE)
            query = {'$or': [{'name': pattern}, {'phone': pattern}, {'patient_id': pattern}]}

        all_records = list(col.find(query).sort('prediction_date', -1))

        unique_patients = {}
        for r in all_records:
            key = (r.get('name'), r.get('phone'))
            if key not in unique_patients:
                unique_patients[key] = r

        patients_list = list(unique_patients.values())
        total_unique = len(patients_list)

        # Manual paging
        paged_records = patients_list[skip : skip + limit]

        # Format for API
        records = [PatientRecord.format_for_api(PatientRecord._from_doc(r)) for r in paged_records]
        
        return jsonify({
            "data": records,
            "total": total_unique,
            "page": page,
            "limit": limit,
            "total_pages": (total_unique + limit - 1) // limit
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/patients/<patient_id>', methods=['DELETE'])
def api_delete_patient(patient_id):
    if not check_db_connection():
        return jsonify({"error": "Database Connection Failed."}), 503
    
    try:
        from database import get_mongo
        from bson import ObjectId
        col = get_mongo()['patient_records']
        doc = col.find_one({'patient_id': patient_id})
        if not doc:
            try:
                doc = col.find_one({'_id': ObjectId(patient_id)})
            except Exception:
                pass

        if not doc:
            return jsonify({"error": "Patient not found."}), 404

        col.delete_many({'$or': [
            {'patient_id': doc['patient_id']},
            {'$and': [{'name': doc['name']}, {'phone': doc['phone']}]}
        ]})

        return jsonify({
            "message": "Patient and all linked history deleted successfully.",
            "deleted_count": "All history cleared"
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/patient/<id>', methods=['GET'])
def api_patient_detail(id):
    if not check_db_connection():
        return jsonify({"error": "Database Offline"}), 503
        
    try:
        from database import get_mongo
        from bson import ObjectId
        col = get_mongo()['patient_records']
        doc = col.find_one({'patient_id': id})
        if not doc:
            try:
                doc = col.find_one({'_id': ObjectId(id)})
            except Exception:
                pass

        if not doc:
            return jsonify({"error": "Patient record not found in central registry."}), 404

        p_id = doc['patient_id']
        phone = doc.get('phone', '')

        history_docs = list(col.find({
            '$or': [{'patient_id': p_id}, {'phone': phone}]
        }).sort('prediction_date', 1))

        history = []
        for h in history_docs:
            pd_val = h.get('prediction_date')
            history.append({
                "date": pd_val.strftime('%Y-%m-%d %H:%M:%S') if isinstance(pd_val, datetime) else str(pd_val),
                "risk_score": float(h.get('risk_score') or 0),
                "stage": h.get('clinical_stage') or 'Unknown',
                "ab42": h.get('ab42') or 0,
                "tau": h.get('tau') or 0,
                "ptau": h.get('ptau') or 0,
                "apoe": h.get('apoe') or 0
            })

        record = PatientRecord._from_doc(doc)
        res = perform_prediction(record.ab42, record.tau, record.ptau, record.apoe)
        res.pop('shap_result', None)
        res['patient_info'] = PatientRecord.format_for_api(record)
        res['history'] = history

        return jsonify(res)
    except Exception as e:
        logging.error(f"Patient Detail Error for ID {id}: {e}", exc_info=True)
        return jsonify({"error": f"Internal Diagnostic Failure: {str(e)}"}), 500

@app.route('/api/export-csv', methods=['GET'])
def api_export_csv():
    try:
        from database import get_mongo
        col = get_mongo()['patient_records']
        records = [PatientRecord.format_for_api(PatientRecord._from_doc(d))
                   for d in col.find().sort('prediction_date', -1)]
        si = io.StringIO()
        cw = csv.writer(si)
        cw.writerow(['Name', 'Phone', 'Age', 'Gender', 'Aβ42', 'Tau', 'pTau', 'APOE', 'Risk Score', 'Stage', 'Date'])
        for r in records:
            cw.writerow([
                r.get('name'), r.get('phone'), r.get('age'), r.get('gender'), 
                r.get('ab42'), r.get('tau'), r.get('ptau'), r.get('apoe'), 
                r.get('risk_score'), r.get('clinical_stage'), 
                r.get('prediction_date')
            ])
        
        output = io.BytesIO()
        output.write(si.getvalue().encode('utf-8'))
        output.seek(0)
        return send_file(output, mimetype='text/csv', as_attachment=True, download_name='AlzDetect_Patient_Records.csv')
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/report', methods=['POST'])
def api_report():
    try:
        from_data = request.form
        name = from_data.get('patient_name', 'Patient')
        age = from_data.get('age', 'N/A')
        gender = from_data.get('gender', 'N/A')
        phone = from_data.get('phone', 'N/A')
        p_id = from_data.get('patient_id', f"AD-{datetime.now().strftime('%m%d%H%M')}")
        
        ab42 = float(from_data.get('ab42', 0))
        tau = float(from_data.get('tau', 0))
        ptau = float(from_data.get('ptau', 0))
        apoe = int(from_data.get('apoe', 0))
        
        res = perform_prediction(ab42, tau, ptau, apoe)
        
        buffer = io.BytesIO()
        # Increased margins for more breathable layout
        doc = SimpleDocTemplate(buffer, pagesize=letter, leftMargin=0.75*inch, rightMargin=0.75*inch, topMargin=0.6*inch, bottomMargin=0.6*inch)
        styles = getSampleStyleSheet()
        
        # Define Premium Styles
        title_style = styles['h1']
        title_style.alignment = 1 
        title_style.textColor = colors.HexColor('#1e1b4b') 
        title_style.fontSize = 28
        title_style.spaceAfter = 6

        section_style = styles['h3']
        section_style.textColor = colors.HexColor('#4338ca')
        section_style.fontSize = 13
        section_style.spaceBefore = 20
        section_style.spaceAfter = 12
        section_style.fontName = 'Helvetica-Bold'

        label_style = styles['Normal']
        label_style.fontSize = 11
        label_style.fontName = 'Helvetica-Bold'
        label_style.textColor = colors.HexColor('#4b5563')
        
        val_style = styles['Normal']
        val_style.fontSize = 11
        val_style.textColor = colors.black

        Story = []
        
        # --- Institutional Header ---
        Story.append(Paragraph("ALZDETECT AI", title_style))
        Story.append(Paragraph("<font color='#6366f1' size=10><b>NEUROLOGICAL DIAGNOSTIC INTELLIGENCE REPORT</b></font>", styles['Normal']))
        Story.append(Spacer(1, 0.1 * inch))
        Story.append(Table([[ "" ]], colWidths=[7*inch], rowHeights=[2], style=[('LINEBELOW', (0,0), (-1,0), 2, colors.HexColor('#6366f1'))]))
        Story.append(Spacer(1, 0.5 * inch))
        
        # --- I. Patient Identification (Spacious Layout) ---
        Story.append(Paragraph("I. PATIENT IDENTIFICATION", section_style))
        demographics = [
            [Paragraph("Full Legal Name", label_style), Paragraph(name, val_style), Paragraph("Patient ID", label_style), Paragraph(p_id, val_style)],
            [Paragraph("Clinical Age", label_style), Paragraph(f"{age} Years", val_style), Paragraph("Biological Gender", label_style), Paragraph(gender, val_style)],
            [Paragraph("Contact Number", label_style), Paragraph(phone, val_style), Paragraph("Report Issued", label_style), Paragraph(datetime.now().strftime('%d %B %Y'), val_style)]
        ]
        demo_table = Table(demographics, colWidths=[1.6*inch, 1.9*inch, 1.6*inch, 1.9*inch])
        demo_table.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
            ('TOPPADDING', (0, 0), (-1, -1), 12),
            ('LINEBELOW', (0, 0), (-1, 1), 0.5, colors.HexColor('#f1f5f9')),
        ]))
        Story.append(demo_table)
        Story.append(Spacer(1, 0.6 * inch))
        
        # --- II. Core Diagnostic Assessment (High Focus) ---
        Story.append(Paragraph("II. CORE DIAGNOSTIC ASSESSMENT", section_style))
        
        result_content = [
            [Paragraph("<font size=12 color='#475569'><b>Projected Clinical Stage</b></font>", styles['Normal']), 
             Paragraph(f"<font size=22 color='#4f46e5'><b>{res['stage']}</b></font>", styles['Normal'])],
            [Paragraph("Analysis Confidence", label_style), Paragraph(f"<b>{res['confidence']}</b> Statistical Precision", val_style)],
            [Paragraph("Risk Score (ARS)", label_style), 
             Paragraph(f"<font color='#059669' size=14><b>{res['ars_score']} / 100</b></font> <font size=11>(Clinical Status: <b>{res['ars_cat']}</b>)</font>", val_style)]
        ]
        res_table = Table(result_content, colWidths=[2.2*inch, 4.8*inch])
        res_table.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 15),
            ('TOPPADDING', (0, 0), (-1, -1), 15),
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#fafaff')),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#e2e8f0')),
            ('LEFTPADDING', (0,0), (-1,-1), 20),
        ]))
        Story.append(res_table)
        Story.append(Spacer(1, 0.6 * inch))
        
        # --- III. Progression Trajectory ---
        Story.append(Paragraph("III. DISEASE PROGRESSION FORECAST (5-YEAR)", section_style))
        prog = res['progression']
        prog_header_style = ParagraphStyle('ProgHeader', parent=styles['Normal'], textColor=colors.white, fontName='Helvetica-Bold', alignment=1, fontSize=10)
        
        prog_data = [
            [Paragraph("Time Horizon", prog_header_style), Paragraph("Probability Index", prog_header_style), Paragraph("Clinical Outlook", prog_header_style)],
            ["Year 1 (Short-term)", f"{prog['1_year']:.1f}%", "Early Pathological Manifestation"],
            ["Year 3 (Mid-term)", f"{prog['3_year']:.1f}%", "Progressive Shift Threshold"],
            ["Year 5 (Long-term)", f"{prog['5_year']:.1f}%", "Advanced Disease State Probability"]
        ]
        prog_table = Table(prog_data, colWidths=[1.8*inch, 1.7*inch, 3.5*inch])
        prog_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1e1b4b')),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('INNERGRID', (0, 0), (-1, -1), 0.25, colors.lightgrey),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.grey),
            ('TOPPADDING', (0, 0), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
        ]))
        Story.append(prog_table)
        Story.append(Spacer(1, 0.6 * inch))
        
        # --- IV. Biomarker Table (Spacious) ---
        Story.append(Paragraph("IV. QUANTITATIVE BIOMARKER PROFILE", section_style))
        
        tau_ab42 = tau / ab42 if ab42 != 0 else 0
        ptau_ab42 = ptau / ab42 if ab42 != 0 else 0
        rstats = res['ratio_stats']
        
        # Biomarker header style
        bio_header_style = ParagraphStyle('BioHeader', parent=styles['Normal'], textColor=colors.white, fontName='Helvetica-Bold', alignment=1, fontSize=10)
        
        biomarker_data = [
            [Paragraph('Target Analyte', bio_header_style), Paragraph('Value', bio_header_style), Paragraph('Unit', bio_header_style), Paragraph('Medical Status', bio_header_style)],
            ['Amyloid-beta (Aβ42)', f"{ab42:.2f}", 'pg/mL', '-'],
            ['Total Tau (T-Tau)', f"{tau:.2f}", 'pg/mL', '-'],
            ['Phospho-Tau (p-Tau)', f"{ptau:.2f}", 'pg/mL', '-'],
            ['Tau / Aβ42 Ratio', f"{tau_ab42:.3f}", 'Index', f"<b>{rstats['tau_ab42']['label']}</b>"],
            ['p-Tau / Aβ42 Ratio', f"{ptau_ab42:.3f}", 'Index', f"<b>{rstats['ptau_ab42']['label']}</b>"]
        ]
        
        bio_table = Table(biomarker_data, colWidths=[2.2*inch, 1.4*inch, 1.4*inch, 2.0*inch])
        bio_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4f46e5')),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
            ('TOPPADDING', (0, 0), (-1, -1), 12),
            ('INNERGRID', (0, 0), (-1, -1), 0.25, colors.HexColor('#e2e8f0')),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f8faff')])
        ]))
        Story.append(bio_table)
        Story.append(Spacer(1, 0.6 * inch))
        
        # --- V. SHAP Plot (Watermark Style) ---
        if res.get('shap_result') and os.path.exists(res['shap_result']['summary_plot']):
            Story.append(Paragraph("V. EXPLAINABLE AI CONTRIBUTION MAPPING", section_style))
            img = Image(res['shap_result']['summary_plot'], width=6.5*inch, height=3.5*inch)
            Story.append(img)
            Story.append(Spacer(1, 0.4 * inch))

        # --- VI. Directives ---
        Story.append(Paragraph("VI. CLINICAL DIRECTIVES & PROTOCOLS", section_style))
        Story.append(Spacer(1, 0.1 * inch))
        
        # Define a special style for recommendations
        rec_style = ParagraphStyle('RecStyle', parent=styles['Normal'], fontSize=11, leading=16, textColor=colors.HexColor('#334155'), leftIndent=20, firstLineIndent=-10)
        
        for rec in res['recommendations']:
            Story.append(Paragraph(f"<font color='#4f46e5'>•</font> &nbsp; {rec}", rec_style))
            Story.append(Spacer(1, 0.15 * inch))
        
        # --- Signature Block (Formal) ---
        Story.append(Spacer(1, 1.0 * inch))
        sig_data = [
            [Paragraph("____________________________<br/><b>Medical Officer Authorization</b>", styles['Normal']), 
             Paragraph("____________________________<br/><b>Clinical Stamp / Validation Date</b>", styles['Normal'])]
        ]
        sig_table = Table(sig_data, colWidths=[3.5*inch, 3.5*inch])
        sig_table.setStyle(TableStyle([('ALIGN', (0, 0), (-1, -1), 'CENTER')]))
        Story.append(sig_table)
        
        Story.append(Spacer(1, 0.5 * inch))
        footer_text = "Disclaimer: Generated by AlzDetect Intelligence Framework v3.1. Clinical decision support only."
        Story.append(Paragraph(f"<font color='grey' size=8>{footer_text}</font>", styles['Normal']))
        
        doc.build(Story)
        buffer.seek(0)
        return send_file(buffer, mimetype='application/pdf', as_attachment=True, download_name=f'AlzDetect_Institutional_Report_{name}.pdf')
    except Exception as e:
        import traceback
        logging.error(f"Report Error: {str(e)}\n{traceback.format_exc()}")
        return f"Diagnostic Report Logic Failure: {e}", 500

# Legacy route for direct form interaction (optional fallback)
@app.route('/', methods=['GET', 'POST'])
def index():
    if request.method == 'POST':
        # This handles the legacy form submission if needed
        pass
    return render_template('index.html', datetime=datetime)

if __name__ == '__main__':
    app.run(debug=True, port=5000)