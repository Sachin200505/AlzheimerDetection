import pandas as pd
import numpy as np
import shap
import matplotlib
matplotlib.use('Agg') # Non-interactive backend
import matplotlib.pyplot as plt
import os
import joblib
import time

# Ensure static directory exists for saving plots
STATIC_DIR = os.path.join('static', 'shap_plots')
os.makedirs(STATIC_DIR, exist_ok=True)

def generate_shap_explanation(input_features, feature_names):
    """
    Generates SHAP explanation for the ensemble model.
    input_features: np.array of shape (1, num_features)
    feature_names: list of feature names
    """
    try:
        # Load the final ensemble model (XGBoost)
        model_path = os.path.join('model', 'final_ensemble_model.pkl')
        if not os.path.exists(model_path):
            print(f"SHAP: Model not found at {model_path}")
            return None
            
        model = joblib.load(model_path)
        
        # Create a TreeExplainer for the XGBoost model
        explainer = shap.TreeExplainer(model)
        
        # Calculate SHAP values for the input
        shap_values = explainer.shap_values(input_features)
        
        # --- Handle Multiclass SHAP values ---
        # For a single sample, if it's multiclass, shap_values might be (1, 70, 4) or a list of 4 (1, 70) arrays
        if isinstance(shap_values, list):
            # List of arrays (one per class), take mean absolute SHAP value across all classes
            sv = np.mean([np.abs(v[0]) for v in shap_values], axis=0)
            print(f"SHAP: Extracted sv from list, shape {sv.shape}")
        else:
            # Single array, likely (1, 70, 4)
            sv = shap_values[0] # (70, 4)
            if len(sv.shape) > 1:
                # Aggregate across classes: take mean of absolute feature importance
                sv = np.mean(np.abs(sv), axis=1)
            print(f"SHAP: Extracted sv from array, shape {sv.shape}")

        # 1. Summary Plot (Local bar plot for the single prediction)
        plt.figure(figsize=(10, 6))
        
        # Sort features by absolute SHAP value
        abs_sv = np.abs(sv)
        indices = np.argsort(abs_sv)
        
        # Plot top 10 or all
        top_k = min(10, len(feature_names))
        plt.barh(np.array(feature_names)[indices][-top_k:], sv[indices][-top_k:])
        plt.xlabel('SHAP value (impact on model output)')
        plt.title('Feature Impact on Individual Prediction')
        
        # Generate unique filename to avoid caching
        ts = int(time.time())
        summary_plot_filename = f'summary_plot_{ts}.png'
        summary_plot_path = os.path.join(STATIC_DIR, summary_plot_filename)
        
        print(f"SHAP: Saving plot to {summary_plot_path}")
        plt.savefig(summary_plot_path, bbox_inches='tight')
        plt.close()
        
        # Identify top contributors
        top_indices = np.argsort(abs_sv)[::-1][:3]
        top_contributors = [feature_names[i] for i in top_indices]
        
        # Return path with forward slashes for web compatibility
        web_plot_path = f"static/shap_plots/{summary_plot_filename}"
        print(f"SHAP: Returning web path: {web_plot_path}")
        
        return {
            'summary_plot': web_plot_path,
            'top_contributors': top_contributors,
            'shap_values': sv.tolist()
        }
    except Exception as e:
        print(f"SHAP: Error generating explanation: {e}")
        import traceback
        traceback.print_exc()
        return None

if __name__ == "__main__":
    print("SHAP Module Initialized.")