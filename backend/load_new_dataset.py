import pandas as pd
from sklearn.preprocessing import StandardScaler, LabelEncoder
from imblearn.over_sampling import SMOTE
import numpy as np
import os
import joblib 

def load_and_normalize_new_dataset(filepath='dataset/new_dataset.csv', output_path='dataset/processed_new_dataset.csv'):
    """
    Loads, preprocesses, and normalizes the provided dataset for Alzheimer's staging.
    Includes robust handling for all missing values (NaN) and critical feature engineering.
    """
    
    # --- 1. Path Check ---
    if not os.path.exists(filepath):
        raise FileNotFoundError(f"Dataset not found at {filepath}. Please verify the path and filename.")
    
    df = pd.read_csv(filepath).copy()
    
    # --- 2. Correct Column Mapping & Selection ---
    column_mapping = {
        'csf_amyloid_(pg/ml)': 'Aβ42',
        'csf_total_tau_(pg/ml)': 'Tau',
        'csf_phosphorylated_tau_(pg/ml)': 'pTau',
        'apoe4': 'ApoE',
        'Stage': 'Diagnosis'
    }

    df.rename(columns=column_mapping, inplace=True)
    
    relevant_cols = ['Aβ42', 'Tau', 'pTau', 'ApoE', 'Diagnosis']
    df = df[relevant_cols].copy()
    
    print(f"Loaded dataset with {len(df)} rows.")

    # --- 3. Data Cleaning: Handling Missing Values (NaN) ---
    
    # a) Encode ApoE (Yes/No to 1/0)
    df['ApoE'] = df['ApoE'].map({'No': 0, 'Yes': 1})
    df['ApoE'].fillna(df['ApoE'].mode()[0], inplace=True) 

    # b) Fill missing CSF values (Aβ42, Tau, pTau) with the mean
    df['Aβ42'].fillna(df['Aβ42'].mean(), inplace=True)
    df['Tau'].fillna(df['Tau'].mean(), inplace=True)
    df['pTau'].fillna(df['pTau'].mean(), inplace=True)
    
    # --- 4. Feature Engineering (EXPANDED TO 9 FEATURES for 90%+ Accuracy) ---
    
    df['Tau_Aβ42_ratio'] = df['Tau'] / df['Aβ42']
    df['pTau_Aβ42_ratio'] = df['pTau'] / df['Aβ42']
    
    # NEW: Clinical Interaction Features
    df['Total_Tau'] = df['Tau'] + df['pTau']
    df['Aβ42_Tau_Index'] = df['Aβ42'] / (df['Tau'] + df['pTau'] + 1)
    df['Biomarker_Intensity'] = np.log1p(df['Tau']) * np.log1p(df['pTau'])
    
    # Handle infinite values (from division by zero) for all ratios
    feature_cols = ['Tau_Aβ42_ratio', 'pTau_Aβ42_ratio', 'Total_Tau', 'Aβ42_Tau_Index', 'Biomarker_Intensity']
    for col in feature_cols:
        df[col].replace([np.inf, -np.inf], np.nan, inplace=True)
        df[col].fillna(df[col].mean(), inplace=True)
    
    # c) Standardize Diagnosis names
    df['Diagnosis'] = df['Diagnosis'].replace({
        'Mild': 'Mild Demented', 
        'Moderate': 'Moderate Demented', 
        'Severe': 'Severe Demented',
        'Demented': 'Severe Demented' 
    })
    
    valid_stages = ['Non-Demented', 'Mild Cognitive Impairment', 'Moderate Demented', 'Severe Demented']
    df['Diagnosis'] = df['Diagnosis'].replace({
        'Mild Demented': 'Mild Cognitive Impairment' 
    })
    df = df[df['Diagnosis'].isin(valid_stages)].copy() 
    
    # --- 5. Final Check and Encoding ---
    
    numerical_cols = ['Aβ42', 'Tau', 'pTau', 'ApoE', 'Tau_Aβ42_ratio', 'pTau_Aβ42_ratio', 'Total_Tau', 'Aβ42_Tau_Index', 'Biomarker_Intensity']
    if df[numerical_cols].isnull().values.any():
        df.fillna(df.mean(numeric_only=True), inplace=True)

    print(f"Class distribution BEFORE imbalance handling:\n{df['Diagnosis'].value_counts()}")
    
    # Label Encoding (Target)
    label_encoder = LabelEncoder()
    df['Diagnosis'] = label_encoder.fit_transform(df['Diagnosis'])
    
    # Split features and target (X now has 6 features)
    X = df.drop('Diagnosis', axis=1) 
    y = df['Diagnosis']
    
    # --- 6. Normalize Features & SMOTE ---
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    
    min_class_size = y.value_counts().min()
    k_neighbors_val = max(1, min(5, min_class_size - 1)) 
    
    smote = SMOTE(random_state=42, k_neighbors=k_neighbors_val)
    X_resampled, y_resampled = smote.fit_resample(X_scaled, y)
    
    # --- 7. Save Processed Data and Artifacts ---
    os.makedirs('model/', exist_ok=True)
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    
    processed_df = pd.DataFrame(X_resampled, columns=X.columns)
    processed_df['Diagnosis'] = y_resampled
    processed_df.to_csv(output_path, index=False)
    
    joblib.dump(scaler, 'model/new_scaler.pkl')
    joblib.dump(label_encoder, 'model/new_label_encoder.pkl')
    
    print(f"\nProcessed dataset saved to {output_path} with {len(processed_df)} rows after SMOTE.")
    
    return X_resampled, y_resampled, scaler, label_encoder

if __name__ == "__main__":
    try:
        load_and_normalize_new_dataset()
    except Exception as e:
        print(f"\n--- SCRIPT FAILED ---")
        print(f"Error: {e}")