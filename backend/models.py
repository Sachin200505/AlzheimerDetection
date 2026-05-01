from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Conv1D, MaxPooling1D, Flatten, Dense, Dropout, BatchNormalization
from sklearn.ensemble import RandomForestClassifier, StackingClassifier
from sklearn.linear_model import LogisticRegression
from xgboost import XGBClassifier
import joblib

def build_cnn_model(input_shape):
    """
    Builds a 1D CNN.
    CHANGED: Input shape now (5, 1) instead of (8, 1) due to fewer features.
    """
    model = Sequential([
        Conv1D(64, kernel_size=2, activation='relu', input_shape=input_shape),
        BatchNormalization(),
        MaxPooling1D(pool_size=2),
        Dropout(0.3),
        Conv1D(128, kernel_size=2, activation='relu'),
        Flatten(),
        Dense(128, activation='relu'),
        Dropout(0.3),
        Dense(4, activation='softmax')  # 4 classes
    ])
    model.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy'])
    return model

# Rest of the file remains the same...

def build_ensemble_model(X_train, y_train):
    """
    Builds an ensemble model combining CNN predictions with XGBoost/RandomForest.
    Uses stacking with Logistic Regression as meta-learner.
    """
    # Base models (using RandomForest and XGBoost as proxies for CNN features)
    base_models = [
        ('rf', RandomForestClassifier(n_estimators=100, random_state=42)),
        ('xgb', XGBClassifier(n_estimators=100, random_state=42))
    ]
    # Meta-learner
    meta_model = LogisticRegression()
    ensemble = StackingClassifier(estimators=base_models, final_estimator=meta_model, cv=5)
    ensemble.fit(X_train, y_train)
    return ensemble