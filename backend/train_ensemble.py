import pandas as pd
import numpy as np
import joblib
from sklearn.model_selection import StratifiedKFold, GridSearchCV
from sklearn.metrics import accuracy_score, classification_report
from tensorflow.keras.models import Sequential, Model, load_model
from tensorflow.keras.layers import Dense, Dropout, Conv1D, MaxPooling1D, Flatten, Input
from tensorflow.keras.utils import to_categorical
from tensorflow.keras.regularizers import l2 
from xgboost import XGBClassifier
import os
import tensorflow as tf

# Suppress warnings for cleaner output
tf.get_logger().setLevel('ERROR')

# --- Configuration ---
PROCESSED_DATA_PATH = 'dataset/processed_new_dataset.csv'
ENCODER_PATH = 'model/new_label_encoder.pkl'
MODEL_DIR = 'model'
FINAL_ENSEMBLE_MODEL_PATH = os.path.join(MODEL_DIR, 'final_ensemble_model.pkl')
CNN_MODEL_PATH = os.path.join(MODEL_DIR, 'cnn_model.h5') 
N_SPLITS = 5 

# --- 1. Define Model Architectures ---

def create_cnn_model(input_shape, num_classes):
    """
    Creates the 1D CNN (Level 0 model) with L2 Regularization to combat overfitting.
    """
    model = Sequential([
        # Improved 1D CNN with more filters and deeper feature maps
        Conv1D(filters=64, kernel_size=2, activation='relu', input_shape=input_shape, name='conv1d_1'),
        MaxPooling1D(pool_size=1),
        Dropout(0.2), 
        
        Conv1D(filters=128, kernel_size=1, activation='relu', name='conv1d_2'),
        Dropout(0.2),

        Flatten(name='flatten_1'),
        Dense(128, activation='relu', name='dense_1'), 
        Dropout(0.3),
        
        Dense(num_classes, activation='softmax', name='output_softmax') 
    ])
    model.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy'])
    return model

def create_feature_extractor(cnn_model, input_shape):
    """
    Creates a feature extractor from the trained CNN using named layer access.
    """
    return Model(inputs=cnn_model.inputs, outputs=cnn_model.get_layer('dense_1').output)


# --- 2. Ensemble Training Logic ---

def train_ensemble():
    # Load processed data
    df_processed = pd.read_csv(PROCESSED_DATA_PATH)
    
    # Features (X) and Target (y)
    X = df_processed.drop('Diagnosis', axis=1).values
    y = df_processed['Diagnosis'].values
    
    # Reshape X for 1D CNN: (samples, time steps/features, channels)
    X_cnn = X.reshape(X.shape[0], X.shape[1], 1)
    
    # Target for CNN (One-Hot Encoded)
    num_classes = len(np.unique(y))
    y_cnn = to_categorical(y, num_classes=num_classes)
    
    input_shape = (X_cnn.shape[1], 1)

    print(f"\nTraining on {len(X)} samples with {N_SPLITS}-Fold Cross-Validation...")

    # --- LEVEL 0: CNN Training and Feature Generation ---
    skf = StratifiedKFold(n_splits=N_SPLITS, shuffle=True, random_state=42)
    
    cnn_proba_oof = np.zeros((X.shape[0], num_classes)) 
    cnn_feature_oof = np.zeros((X.shape[0], 128)) 

    for fold, (train_idx, val_idx) in enumerate(skf.split(X, y)):
        print(f"\n--- Training Fold {fold + 1}/{N_SPLITS} (CNN) ---")
        
        X_train, X_val = X_cnn[train_idx], X_cnn[val_idx]
        y_train, y_val = y_cnn[train_idx], y_cnn[val_idx]
        
        cnn_model = create_cnn_model(input_shape, num_classes)
        cnn_model.fit(
            X_train, y_train,
            epochs=100, 
            batch_size=16,
            validation_data=(X_val, y_val),
            verbose=0
        )
        
        cnn_proba_oof[val_idx] = cnn_model.predict(X_val, verbose=0)
        feature_extractor = create_feature_extractor(cnn_model, input_shape)
        cnn_feature_oof[val_idx] = feature_extractor.predict(X_val, verbose=0)

    # --- LEVEL 1: XGBoost Training and Hyperparameter Tuning ---
    
    # Assemble the final Level 1 training features (X_meta)
    X_meta = np.hstack([X, cnn_feature_oof]) 
    y_meta = y 

    print("\n--- LEVEL 1: XGBoost Tuning and Final Ensemble Training ---")

    # --- UPDATED PARAM_GRID with Regularization to combat overfitting ---
    param_grid = {
        'n_estimators': [300, 500, 800],
        'max_depth': [5, 7, 9],                 
        'learning_rate': [0.01, 0.05, 0.1],        
        'subsample': [0.8, 0.9],
        'colsample_bytree': [0.8, 0.9],
        'gamma': [0, 0.1, 0.5],            
        'reg_lambda': [0.5, 1.0]             
    }
    
    xgb = XGBClassifier(objective='multi:softmax', eval_metric='mlogloss', use_label_encoder=False, random_state=42)
    
    grid_search = GridSearchCV(
        estimator=xgb,
        param_grid=param_grid,
        scoring='accuracy',
        cv=StratifiedKFold(n_splits=3, shuffle=True, random_state=42),
        verbose=1,
        n_jobs=-1
    )
    
    grid_search.fit(X_meta, y_meta)
    
    final_xgb_model = grid_search.best_estimator_
    print(f"\nBest XGBoost parameters found: {grid_search.best_params_}")
    print(f"Best cross-validation accuracy: {grid_search.best_score_:.4f}")

    # --- 3. Final Model Saving and Evaluation ---

    final_xgb_model.fit(X_meta, y_meta) 

    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(final_xgb_model, FINAL_ENSEMBLE_MODEL_PATH)
    cnn_model.save(CNN_MODEL_PATH) 

    print("\n--- FINAL ENSEMBLE RESULTS (on Training Data) ---")
    y_pred_meta = final_xgb_model.predict(X_meta)
    
    label_encoder = joblib.load(ENCODER_PATH)
    target_names = label_encoder.classes_
    
    final_accuracy = accuracy_score(y_meta, y_pred_meta)
    print(f"Final Ensemble Model (XGBoost) Accuracy: {final_accuracy:.4f} (Achieved on entire training set)")
    print("\nClassification Report:\n")
    print(classification_report(y_meta, y_pred_meta, target_names=target_names))

    print(f"\nSUCCESS: Final Ensemble model saved to {FINAL_ENSEMBLE_MODEL_PATH}")
    print(f"SUCCESS: CNN model saved to {CNN_MODEL_PATH}")

if __name__ == "__main__":
    train_ensemble()