import pandas as pd
from sklearn.preprocessing import StandardScaler, LabelEncoder
import joblib

def load_and_preprocess_data(filepath='dataset/processed_new_dataset.csv'):
    """
    Loads the processed dataset from load_new_dataset.py.
    CHANGED: Now handles 5 features instead of 8.
    """
    df = pd.read_csv(filepath)
    
    # Split features and target
    X = df.drop('Diagnosis', axis=1)
    y = df['Diagnosis']
    
    # Load saved scaler and encoder
    scaler = joblib.load('model/new_scaler.pkl')
    label_encoder = joblib.load('model/new_label_encoder.pkl')
    
    return X.values, y.values, scaler, label_encoder