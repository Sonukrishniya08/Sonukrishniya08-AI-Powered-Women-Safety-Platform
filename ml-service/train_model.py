import pandas as pd
import numpy as np
import random
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error
import joblib
import os

# 1. LOAD REAL DATA
# This filename must match your file exactly
filename = 'Women crime dataset-Pune city.xlsx - Sheet1.csv'

print(f"Looking for dataset at: {os.getcwd()}/{filename}")

try:
    df = pd.read_csv(filename)
    print(f"Loaded dataset successfully.")
except FileNotFoundError:
    print("Error: Dataset file not found. Make sure the CSV file is in the 'ml_service' folder.")
    exit()

# 2. PREPROCESS DATA
# Filter for the most recent year (2019) to get the latest stats
df_recent = df[df['year'] == 2019].copy()

# Columns to sum up for "Total Crime"
crime_cols = [
    'Assault on Women with Intent to Outrage her Modesty (Total)-354',
    'Rape (376/511)',
    'Kidnapping and abduction of woman (336&364)',
    'Cruelty by husband and relatives-498-A'
]

# Ensure columns are numeric
for col in crime_cols:
    if col in df_recent.columns:
        df_recent[col] = pd.to_numeric(df_recent[col], errors='coerce').fillna(0)
    else:
        df_recent[col] = 0

# Create a 'Total_Crimes' column
df_recent['Total_Crimes'] = df_recent[crime_cols].sum(axis=1)

# Create a simpler dataframe with just Area and Total Crimes
dataset = df_recent[['Location', 'Total_Crimes']].rename(columns={'Location': 'Area'}).reset_index(drop=True)

# 3. AUGMENT DATA (Generate Synthetic Features)
# We will create multiple rows per area (Morning, Evening, Night) with varied features
augmented_rows = []
times_of_day = ['Morning', 'Evening', 'Night']

print("Augmenting data with synthetic features...")

for index, row in dataset.iterrows():
    area = row['Area']
    crime_count = row['Total_Crimes']
    
    # Base infrastructure scores (randomized but influenced by crime slightly)
    # High crime -> slightly higher chance of lower lighting/police score
    crime_factor = min(crime_count / 100, 1.0) 
    
    base_lighting = max(1, min(10, random.normalvariate(7 - (2 * crime_factor), 2)))
    base_police = max(1, min(10, random.normalvariate(6 - (1 * crime_factor), 2.5)))
    base_commercial = max(1, min(10, random.normalvariate(5, 3)))

    for time in times_of_day:
        lighting = base_lighting
        commercial = base_commercial
        
        # Adjust for time of day
        if time == 'Night':
            commercial *= 0.3
            lighting *= 0.9
        elif time == 'Evening':
            commercial *= 1.2
        
        # Calculate "Ground Truth" Target Score for Training
        # (This is the formula the model will try to LEARN)
        crime_penalty = (crime_count / 150) * 10 
        if time == 'Night': crime_penalty *= 1.2
        
        target_score = 10 - (crime_penalty * 0.5) + (lighting * 0.2) + (base_police * 0.2) + (commercial * 0.1)
        target_score += random.uniform(-0.5, 0.5) # Add noise to make it realistic
        target_score = max(1, min(10, target_score))
        
        augmented_rows.append({
            'Area': area,
            'Total_Crimes': crime_count,
            'Streetlight_Score': round(lighting, 1),
            'Police_Station_Score': round(base_police, 1),
            'Commercial_Score': round(commercial, 1),
            'Time_of_Day': time,
            'Target_Safety_Score': round(target_score, 1)
        })

train_df = pd.DataFrame(augmented_rows)
# Save this so you can see what the data looks like
train_df.to_csv('training_data_debug.csv', index=False) 
print("Created augmented dataset for training.")

# 4. TRAIN XGBOOST MODEL
print("Training XGBoost Model...")

# Prepare Inputs (X) and Output (y)
# We need to convert 'Time_of_Day' to a number
time_mapping = {'Morning': 1, 'Evening': 2, 'Night': 3}
train_df['Time_Num'] = train_df['Time_of_Day'].map(time_mapping)

features = ['Total_Crimes', 'Streetlight_Score', 'Police_Station_Score', 'Commercial_Score', 'Time_Num']
X = train_df[features]
y = train_df['Target_Safety_Score']

# Split data for training and testing
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# Initialize and Train
model = xgb.XGBRegressor(objective='reg:squarederror', n_estimators=100, learning_rate=0.1)
model.fit(X_train, y_train)

# Evaluate
predictions = model.predict(X_test)
rmse = np.sqrt(mean_squared_error(y_test, predictions))
print(f"Model Trained successfully. RMSE: {rmse}")

# 5. SAVE MODEL & DATA MAPPING
# Save the model
joblib.dump(model, 'safety_model.pkl')

# We also need to save the "Area Features" so the API knows the stats for each area
# (e.g., API needs to know "Kothrud" has 50 crimes and 8.5 lighting score)
area_features = {}
for index, row in dataset.iterrows():
    area = row['Area']
    crime_count = row['Total_Crimes']
    
    # We regenerate the base scores deterministically here or take average
    # For simplicity, we will just store the crime count and generate random static infra scores
    # so the API returns consistent results for the demo.
    crime_factor = min(crime_count / 100, 1.0)
    area_features[area] = {
        'Total_Crimes': crime_count,
        'Streetlight_Score': round(max(1, min(10, random.normalvariate(7 - (2 * crime_factor), 2))), 1),
        'Police_Station_Score': round(max(1, min(10, random.normalvariate(6 - (1 * crime_factor), 2.5))), 1),
        'Commercial_Score': round(max(1, min(10, random.normalvariate(5, 3))), 1)
    }

joblib.dump(area_features, 'area_features.pkl')
print("Model (safety_model.pkl) and Data (area_features.pkl) saved successfully!")