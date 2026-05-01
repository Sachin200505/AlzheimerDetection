import numpy as np
import joblib
from tensorflow.keras.models import load_model, Model
from tensorflow.keras import Input
import pandas as pd
import os

# Paths (Consistent with app.py)
MODEL_DIR = 'model'
FINAL_ENSEMBLE_MODEL_PATH = os.path.join(MODEL_DIR, 'final_ensemble_model.pkl')
CNN_MODEL_PATH = os.path.join(MODEL_DIR, 'cnn_model.h5')
SCALER_PATH = os.path.join(MODEL_DIR, 'new_scaler.pkl')
LABEL_ENCODER_PATH = os.path.join(MODEL_DIR, 'new_label_encoder.pkl')

def load_models_ext():
    """
    Loads all model artifacts for inference and extension features.
    """
    try:
        ensemble_model = joblib.load(FINAL_ENSEMBLE_MODEL_PATH)
        cnn_model = load_model(CNN_MODEL_PATH)
        scaler = joblib.load(SCALER_PATH)
        label_encoder = joblib.load(LABEL_ENCODER_PATH)
        
        # Create feature extractor from CNN using named layer for stability
        feature_extractor = Model(inputs=cnn_model.inputs, outputs=cnn_model.get_layer('dense_1').output)
        
        return ensemble_model, cnn_model, feature_extractor, scaler, label_encoder
    except Exception as e:
        raise FileNotFoundError(f"Error loading model artifacts: {e}")

def calculate_ars(ab42, tau, ptau, apoe, tau_ab42, ptau_ab42):
    """
    Calculates the Alzheimer Risk Score (ARS).
    Formula: 0.35*(Tau/Aβ42 ratio) + 0.25*(pTau/Aβ42 ratio) + 0.20*(norm pTau) + 0.10*(norm Tau) + 0.10*(ApoE)
    """
    # Normalization (using approximate clinical ranges for blood biomarkers if original scaler stats aren't available)
    # Higher values of Tau/pTau and lower Aβ42 increase risk.
    
    # Simple normalization to 0-1 scale for ARS calculation (assuming reasonable clinical bounds)
    norm_ptau = min(max(ptau / 150.0, 0), 1)  # Scale pTau (typical high around 150)
    norm_tau = min(max(tau / 500.0, 0), 1)    # Scale Tau (typical high around 500)
    
    # Weights
    w_ratio1 = 0.35 # Tau/Aβ42
    w_ratio2 = 0.25 # pTau/Aβ42
    w_norm_ptau = 0.20
    w_norm_tau = 0.10
    w_apoe = 0.10
    
    # Scale ratios to 0-1 for scoring
    # Typical high ratios: Tau/Aβ42 > 1.0, pTau/Aβ42 > 0.5
    s_ratio1 = min(tau_ab42 / 1.5, 1.0)
    s_ratio2 = min(ptau_ab42 / 1.0, 1.0)
    
    ars_value = (w_ratio1 * s_ratio1 + 
                 w_ratio2 * s_ratio2 + 
                 w_norm_ptau * norm_ptau + 
                 w_norm_tau * norm_tau + 
                 w_apoe * apoe) * 100
    
    ars_value = min(max(ars_value, 0), 100)
    
    if ars_value <= 30: category = "Healthy"
    elif ars_value <= 50: category = "Low Risk"
    elif ars_value <= 70: category = "Moderate Risk"
    else: category = "High Risk"
    
    return ars_value, category

def estimate_progression(proba_prediction, current_stage):
    """
    Estimates disease progression probability over 1, 3, and 5 years.
    Uses predicted class probabilities as a proxy for disease stability/worsening.
    Classes: Non-Demented (0), MCI (1), Moderate (2), Severe (3)
    """
    # proba_prediction: array of probabilities for [Non-Demented, MCI, Moderate, Severe]
    # higher probability for advanced stages increases progression risk
    
    p_mci = proba_prediction[1]
    p_mod = proba_prediction[2]
    p_sev = proba_prediction[3]
    
    # Base risk factor
    risk_factor = (p_mci * 0.5 + p_mod * 0.8 + p_sev * 1.0)
    
    # Time-based estimation (logistic-like growth)
    prob_1yr = risk_factor * 0.15 # e.g. 15% of annual risk
    prob_3yr = risk_factor * 0.40
    prob_5yr = risk_factor * 0.65
    
    # Cap at 100%
    progression = {
        '1_year': min(prob_1yr * 100, 100),
        '3_year': min(prob_3yr * 100, 100),
        '5_year': min(prob_5yr * 100, 100)
    }
    
    return progression

def predict_full(input_data):
    """
    Complete inference pipeline including new modules.
    input_data: list or dict of raw features
    """
    ensemble_model, cnn_model, feature_extractor, scaler, label_encoder = load_models_ext()
    
    # Feature extraction/formatting logic (similar to app.py)
    # Expected order: Aβ42, Tau, pTau, ApoE, Tau_Aβ42_ratio, pTau_Aβ42_ratio
    # ... (integration handled in app.py)
    pass

def get_biomarker_ranges():
    """
    Returns clinical reference ranges for biomarkers to be used in the UI indicators.
    Ranges are simplified for visualization purposes.
    """
    return {
        'Aβ42': {'min': 200, 'low_abnormal': 500, 'normal': 1000, 'max': 2000, 'unit': 'pg/mL', 
                'desc': 'Amyloid-beta 42: Lower levels indicate plaque accumulation in the brain.'},
        'Tau': {'min': 0, 'normal': 300, 'high_abnormal': 450, 'max': 1000, 'unit': 'pg/mL',
               'desc': 'Total Tau: Higher levels indicate neurodegeneration and axonal damage.'},
        'pTau': {'min': 0, 'normal': 60, 'high_abnormal': 90, 'max': 250, 'unit': 'pg/mL',
                'desc': 'Phosphorylated Tau: Specific marker for Alzheimer\'s tau pathology.'},
        'ApoE': {'desc': 'Apolipoprotein E ε4: The strongest genetic risk factor for late-onset Alzheimer\'s.'},
        'Tau_Aβ42_ratio': {'normal': 0.3, 'high_abnormal': 0.5, 'max': 2.0,
                           'desc': 'Ratio of Tau to Aβ42: A highly sensitive diagnostic indicator.'},
        'pTau_Aβ42_ratio': {'normal': 0.1, 'high_abnormal': 0.16, 'max': 0.5,
                            'desc': 'Ratio of pTau to Aβ42: Reflects both amyloid and tau pathologies.'}
    }

def generate_interpretation(stage, ars_score, top_contributors):
    """
    Generates a clinical narrative based on the predicted stage and risk profile.
    """
    interpretations = {
        "Non-Demented": "The biomarker profile suggests a stable neurological state with no significant evidence of amyloid or tau pathology. Continued monitoring is recommended.",
        "Mild Demented": "Mild Demented (previously MCI). Biomarkers indicate early-stage neurodegenerative changes. This stage often precedes moderate dementia and warrants close neurological follow-up.",
        "Moderate Demented": "Biomarker levels are consistent with Moderate Alzheimer's Disease. Significant tau pathology and amyloid plaque signatures are present.",
        "Severe Demented": "Advanced stage biomarker profile. Clinical markers indicate extensive neurodegeneration and widespread pathological changes."
    }
    
    narrative = interpretations.get(stage, "Inconclusive profile.")
    
    if ars_score > 70:
        narrative += f" The Alzheimer Risk Score of {ars_score:.1f} indicates a high clinical risk, primarily driven by {', '.join(top_contributors[:2])}."
    elif ars_score > 40:
        narrative += f" The moderate Risk Score suggests early pathological shifts."
        
    return narrative

def get_ratio_status(tau_ab42, ptau_ab42):
    """
    Returns clinical status for biomarker ratios.
    Reference thresholds based on standard clinical research.
    """
    status = {}
    
    # Tau/Aβ42 ratio
    if tau_ab42 > 0.5:
        status['tau_ab42'] = {'label': 'Abnormal', 'color': 'danger'}
    elif tau_ab42 > 0.35:
        status['tau_ab42'] = {'label': 'Borderline', 'color': 'warning'}
    else:
        status['tau_ab42'] = {'label': 'Normal', 'color': 'success'}
        
    # pTau/Aβ42 ratio
    if ptau_ab42 > 0.16:
        status['ptau_ab42'] = {'label': 'Abnormal', 'color': 'danger'}
    elif ptau_ab42 > 0.11:
        status['ptau_ab42'] = {'label': 'Borderline', 'color': 'warning'}
    else:
        status['ptau_ab42'] = {'label': 'Normal', 'color': 'success'}
        
    return status

def generate_recommendations(stage, ars_score):
    """
    Provides clinical next steps based on AD stage and risk profile.
    Recommendations are dynamic according to the predicted clinical stage.
    """
    recs = []
    
    if stage == "Non-Demented":
        # STAGE 1 — Non-Demented / Healthy Profile
        recs = [
            "Maintain brain-healthy lifestyle habits including regular physical exercise and cognitive engagement.",
            "Balanced diet recommended (Mediterranean-style diet rich in fruits, vegetables, and omega-3).",
            "Annual cognitive wellness screening for early detection.",
            "Monitor vascular risk factors such as blood pressure and cholesterol.",
            "Repeat biomarker testing every 18–24 months if clinically indicated."
        ]
    elif stage == "Mild Demented":
        # STAGE 2 — Mild Demented
        recs = [
            "Neurological evaluation recommended within 3–6 months.",
            "Neuropsychological testing to assess memory, executive function, and attention.",
            "MRI or additional imaging may be considered for structural assessment if symptoms progress.",
            "Lifestyle modification including physical activity, cognitive stimulation, and diet optimization.",
            "Family education and early planning for cognitive support strategies."
        ]
    elif stage == "Moderate Demented":
        # STAGE 3 — Moderate Dementia
        recs = [
            "Comprehensive neurological assessment and ongoing specialist management.",
            "Medication review and evaluation for cognitive symptom management therapies.",
            "Functional assessment of daily living activities and caregiver support planning.",
            "Monitoring for behavioral and psychological symptoms of dementia.",
            "Multidisciplinary care approach involving neurologists, psychologists, and social support services."
        ]
    elif stage == "Severe Demented":
        # STAGE 4 — Severe Dementia
        recs = [
            "Immediate neurological and geriatric specialist supervision recommended.",
            "Full functional assessment for activities of daily living and long-term care planning.",
            "Evaluation for assisted living or specialized dementia care facilities if necessary.",
            "Caregiver support programs and structured daily supervision strongly advised.",
            "Monitoring for complications such as malnutrition, mobility decline, and behavioral disturbances.",
            "Multidisciplinary management involving neurologists, geriatricians, psychiatrists, and social care services."
        ]
    else:
        # Fallback for unexpected stages
        recs = [
            "Standard clinical monitoring (Annual wellness check).",
            "Maintain brain-healthy lifestyle habits.",
            "Repeat biomarker profile in 12-24 months if cognitive symptoms emerge."
        ]
        
    return recs

if __name__ == "__main__":
    print("Inference & Clinical Logic Extensions Loaded.")