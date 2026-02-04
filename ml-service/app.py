from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import pandas as pd
import os

app = Flask(__name__)

# ✅ FIX CORS COMPLETELY
CORS(app, resources={r"/*": {"origins": "*"}})

# ----------------------------------------------------
# LOAD MODEL + FEATURES
# ----------------------------------------------------
try:
    model = joblib.load('safety_model.pkl')
    area_features = joblib.load('area_features.pkl')
    print("Model and data loaded successfully.")
except Exception as e:
    print("Error loading model:", e)
    exit()

# ----------------------------------------------------
# SAFETY PREDICTION ENDPOINT
# ----------------------------------------------------
@app.route('/predict_safety', methods=['POST'])
def predict_safety():
    try:
        data = request.json
        area = data.get('area')

        if not area:
            return jsonify({'error': 'Area name is required'}), 400

        # ✅ CASE-INSENSITIVE SEARCH
        features = None
        for key in area_features.keys():
            if key.lower() == area.lower():
                features = area_features[key]
                area = key   # Fix display
                break

        if not features:
            return jsonify({'error': 'Area not found in database'}), 404

        # Default safety time = Night
        time_num = 3  # 1=Morning, 2=Evening, 3=Night

        # Create input
        input_data = pd.DataFrame([{
            'Total_Crimes': features['Total_Crimes'],
            'Streetlight_Score': features['Streetlight_Score'],
            'Police_Station_Score': features['Police_Station_Score'],
            'Commercial_Score': features['Commercial_Score'],
            'Time_Num': time_num
        }])

        # Predict score
        predicted_score = float(model.predict(input_data)[0])

        # Clamp score 1–10
        final_score = max(1, min(10, predicted_score))

        return jsonify({
            'area': area,
            'safety_score': round(final_score, 1),
            'message': get_safety_message(final_score),
            'details': features
        })

    except Exception as e:
        print("❌ Internal Error:", e)
        return jsonify({'error': 'Internal Server Error', 'details': str(e)}), 500


# ----------------------------------------------------
# SAFETY MESSAGE
# ----------------------------------------------------
def get_safety_message(score):
    if score >= 8:
        return "High Safety. Low risk detected."
    if score >= 5:
        return "Moderate Safety. Exercise caution."
    return "Low Safety. High risk factors detected. Be alert."


# ----------------------------------------------------
# RUN SERVER
# ----------------------------------------------------
if __name__ == '__main__':
    app.run(port=5001, debug=True)



# from flask import Flask, request, jsonify
# from flask_cors import CORS
# import joblib
# import pandas as pd
# import os

# app = Flask(__name__)
# CORS(app) # Allow React frontend to call this API

# # Load the trained model and area features
# try:
#     model = joblib.load('safety_model.pkl')
#     area_features = joblib.load('area_features.pkl')
#     print("Model and data loaded successfully.")
# except FileNotFoundError:
#     print("Error: Model files not found. Run train_model.py first.")
#     exit()

# @app.route('/predict_safety', methods=['POST'])
# def predict_safety():
#     data = request.json
#     area = data.get('area')
    
#     if not area:
#         return jsonify({'error': 'Area name is required'}), 400
    
#     # Look up the features for the selected area
#     features = area_features.get(area)
    
#     if not features:
#         return jsonify({'error': 'Area not found in database'}), 404
    
#     # Prepare input for the model
#     # We need to know the current time of day to make a prediction
#     # For this demo, we'll assume "Night" (worst case) or let the user pass it
#     # Let's start simple: Predict for 'Night' as it's critical for safety
    
#     # 1 = Morning, 2 = Evening, 3 = Night (as per our training mapping)
#     time_num = 3 
    
#     input_data = pd.DataFrame([{
#         'Total_Crimes': features['Total_Crimes'],
#         'Streetlight_Score': features['Streetlight_Score'],
#         'Police_Station_Score': features['Police_Station_Score'],
#         'Commercial_Score': features['Commercial_Score'],
#         'Time_Num': time_num
#     }])
    
#     # Make prediction
#     predicted_score = model.predict(input_data)[0]
    
#     # Clamp the score between 1-10 just in case
#     final_score = max(1, min(10, predicted_score))
    
#     return jsonify({
#         'area': area,
#         'safety_score': round(final_score, 1),
#         'message': get_safety_message(final_score),
#         'details': features # Return the raw stats too so we can show them!
#     })

# def get_safety_message(score):
#     if score >= 8: return "High Safety. Low risk detected."
#     if score >= 5: return "Moderate Safety. Exercise caution."
#     return "Low Safety. High risk factors detected. Be alert."

# if __name__ == '__main__':
#     # Run on port 5001 to avoid conflict with React (3000) and Node (5000)
#     app.run(port=5001, debug=True)