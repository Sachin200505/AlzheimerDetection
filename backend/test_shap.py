import joblib
import os
import numpy as np
import shap
import matplotlib.pyplot as plt

model_path = os.path.join('model', 'final_ensemble_model.pkl')
model = joblib.load(model_path)
print(f"Model type: {type(model)}")

# Mock input (70 features)
input_features = np.random.rand(1, 70)
feature_names = [f"F{i}" for i in range(70)]

try:
    explainer = shap.TreeExplainer(model)
    shap_values = explainer.shap_values(input_features)
    print("SHAP successful")
    print(f"SHAP values shape: {np.array(shap_values).shape}")
except Exception as e:
    print(f"SHAP failed: {e}")
    import traceback
    traceback.print_exc()
