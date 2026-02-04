import pandas as pd
import random
import numpy as np
import os

# 1. Load your REAL dataset (Supports both CSV and Excel)
filename_xlsx = 'Women crime dataset-Pune city.xlsx'
filename_csv = 'Women crime dataset-Pune city.xlsx - Sheet1.csv'

try:
    if os.path.exists(filename_xlsx):
        print(f"Reading Excel file: {filename_xlsx}")
        df = pd.read_excel(filename_xlsx)
    elif os.path.exists(filename_csv):
        print(f"Reading CSV file: {filename_csv}")
        df = pd.read_csv(filename_csv)
    else:
        raise FileNotFoundError("Could not find the dataset file.")
        
    print("Loaded crime dataset successfully.")
    print("Columns found:", df.columns.tolist())

except Exception as e:
    print(f"Error: {e}")
    exit()

# 2. Clean and Aggregate Data
# We want one row per Area (Location). 
# We'll sum up the crimes from the most recent year (2019) to get a 'Crime Score'.
df_2019 = df[df['year'] == 2019].copy()

# Calculate Total Crime for each area
# We'll sum the 4 specific crime columns
crime_cols = [
    'Assault on Women with Intent to Outrage her Modesty (Total)-354',
    'Rape (376/511)',
    'Kidnapping and abduction of woman (336&364)',
    'Cruelty by husband and relatives-498-A'
]

# Ensure columns are numeric (just in case)
for col in crime_cols:
    # Check if column exists first to prevent errors
    if col in df_2019.columns:
        df_2019[col] = pd.to_numeric(df_2019[col], errors='coerce').fillna(0)
    else:
        print(f"Warning: Column '{col}' not found in dataset. Treating as 0.")
        df_2019[col] = 0

df_2019['Total_Crimes'] = df_2019[crime_cols].sum(axis=1)

# Create our base dataset with just Area and Crime Count
dataset = df_2019[['Location', 'Total_Crimes']].rename(columns={'Location': 'Area'}).reset_index(drop=True)

# 3. Augment Data (The "Hybrid" Step)
augmented_rows = []
times_of_day = ['Morning', 'Evening', 'Night']

print(f"Processing {len(dataset)} areas...")

for index, row in dataset.iterrows():
    area = row['Area']
    crime_count = row['Total_Crimes']
    
    # Base infrastructure scores
    crime_factor = min(crime_count / 100, 1.0) 
    
    base_lighting = random.normalvariate(7 - (2 * crime_factor), 2)
    base_lighting = max(1, min(10, base_lighting))
    
    base_police = random.normalvariate(6 - (1 * crime_factor), 2.5)
    base_police = max(1, min(10, base_police))
    
    base_commercial = random.normalvariate(5, 3)
    base_commercial = max(1, min(10, base_commercial))

    for time in times_of_day:
        lighting = base_lighting
        commercial = base_commercial
        
        if time == 'Night':
            commercial *= 0.3
            lighting *= 0.9
        elif time == 'Evening':
            commercial *= 1.2
        
        # "Ground Truth" Formula
        crime_penalty = (crime_count / 150) * 10 
        if time == 'Night': crime_penalty *= 1.2
        
        raw_score = 10 - (crime_penalty * 0.5) + (lighting * 0.2) + (base_police * 0.2) + (commercial * 0.1)
        raw_score += random.uniform(-0.5, 0.5)
        final_score = max(1, min(10, raw_score))
        
        augmented_rows.append({
            'Area': area,
            'Total_Crimes': crime_count,
            'Streetlight_Score': round(lighting, 1),
            'Police_Station_Score': round(base_police, 1),
            'Commercial_Score': round(commercial, 1),
            'Time_of_Day': time,
            'Safety_Score': round(final_score, 1)
        })

# 4. Save the new dataset
new_df = pd.DataFrame(augmented_rows)
new_df.to_csv('pune_safety_augmented.csv', index=False)

print("------------------------------------------------")
print("SUCCESS! Generated 'pune_safety_augmented.csv'")
print(f"Created {len(new_df)} data points for training.")