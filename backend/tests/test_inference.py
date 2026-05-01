import unittest
import pandas as pd
from inference import predict_stage

class TestInference(unittest.TestCase):
    def test_prediction(self):
        # FIX: Only provide the 4 base features; the function calculates the 5th (Tau_Aβ42_ratio)
        raw_sample = {'Aβ42': 150, 'Tau': 250, 'pTau': 45, 'ApoE': 1}
        # Create the DataFrame and calculate the ratio manually like app.py does
        sample_df = pd.DataFrame([raw_sample])
        sample_df['Tau_Aβ42_ratio'] = sample_df['Tau'] / sample_df['Aβ42']
        # The column filter here ensures we pass the 5 features in the right order
        sample_df = sample_df[['Aβ42', 'Tau', 'pTau', 'ApoE', 'Tau_Aβ42_ratio']]

        stage, conf, _ = predict_stage(sample_df)
        self.assertIn(stage, ['Non-Demented', 'Mild Demented', 'Moderate Demented', 'Severe Demented'])
        self.assertGreater(conf, 0)

if __name__ == "__main__":
    unittest.main()