
import joblib
import tensorflow as tf
import os

model_path = 'model/cnn_model.h5'
scaler_path = 'model/new_scaler.pkl'
ensemble_path = 'model/final_ensemble_model.pkl'

print(f"Checking {model_path}...")
model = tf.keras.models.load_model(model_path)
print(f"Model input shape: {model.input_shape}")

print(f"Checking {scaler_path}...")
scaler = joblib.load(scaler_path)
try:
    print(f"Scaler expected features: {scaler.n_features_in_}")
except:
    print("Scaler n_features_in_ not found")

print(f"Checking {ensemble_path}...")
ensemble = joblib.load(ensemble_path)
try:
    print(f"Ensemble expected features: {ensemble.n_features_in_}")
except:
    print("Ensemble n_features_in_ not found")
