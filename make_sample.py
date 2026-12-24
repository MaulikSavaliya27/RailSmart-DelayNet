"""
Makes data/delay_sample.csv from the full 2.3 GB delays file.

The sample is already in the data folder, so you only need this script
if you want a different sample. Run it from the project folder.
"""
import pandas as pd

columns = ["train_number", "category", "start_date", "seq", "station_code",
           "scheduled_arrival", "scheduled_departure",
           "arrival_delay_min", "departure_delay_min"]

full = pd.read_csv("../RailSmart/indian_railways_delays.csv", usecols=columns, engine="pyarrow")

# One journey = one train on one date. Pick 30,000 journeys and keep all their stops.
journeys = full[["train_number", "start_date"]].drop_duplicates().sample(30000, random_state=42)
sample = full.merge(journeys, on=["train_number", "start_date"])

# Write the times in Indian time
for column in ["scheduled_arrival", "scheduled_departure"]:
    sample[column] = sample[column].dt.tz_convert("Asia/Kolkata").dt.tz_localize(None)

sample.to_csv("data/delay_sample.csv", index=False)
print("Saved", len(sample), "rows from", sample["train_number"].nunique(), "trains")
