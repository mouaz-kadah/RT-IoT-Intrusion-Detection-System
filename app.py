from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import pickle
import pandas as pd
import random


model = pickle.load(open("xgb_model.pkl", "rb"))
le = pickle.load(open("label_encoder.pkl", "rb"))
feature_names = pickle.load(open("features.pkl", "rb"))


DATA_FILE = "RT_IOT2022.csv"
db = pd.read_csv(DATA_FILE)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



@app.post("/predict")
def predict(data: dict):

    df = pd.DataFrame([data])

    df = df.reindex(columns=feature_names, fill_value=0)

    pred = int(model.predict(df)[0])

    attack_name = le.inverse_transform([pred])[0]

    return {
        "attack_type_id": pred,
        "attack_name": attack_name
    }



df_raw = pd.read_csv("RT_IOT2022.csv")

@app.get("/random-sample")
def random_sample():

    row = df_raw.sample(1).iloc[0].to_dict()

    row.pop("Attack_type", None)
    row.pop("attack_encoded", None)

    return row





@app.get("/records")
def get_all_records():
    return db.to_dict(orient="records")


@app.get("/records/{row_id}")
def get_record(row_id: int):

    if row_id < 0 or row_id >= len(db):
        return {"error": "Record not found"}

    return db.iloc[row_id].to_dict()


@app.post("/records")
def add_record(record: dict):
    global db

    db = db.append(record, ignore_index=True)
    db.to_csv(DATA_FILE, index=False)

    return {"message": "Record added successfully"}


@app.put("/records/{row_id}")
def update_record(row_id: int, new_data: dict):
    global db

    if row_id < 0 or row_id >= len(db):
        return {"error": "Record not found"}

    for key, value in new_data.items():
        if key in db.columns:
            db.at[row_id, key] = value

    db.to_csv(DATA_FILE, index=False)
    return {"message": "Record updated successfully"}


@app.delete("/records/{row_id}")
def delete_record(row_id: int):
    global db

    if row_id < 0 or row_id >= len(db):
        return {"error": "Record not found"}

    db = db.drop(row_id).reset_index(drop=True)
    db.to_csv(DATA_FILE, index=False)

    return {"message": "Record deleted successfully"}
