import pandas as pd
from sklearn.preprocessing import LabelEncoder 
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from xgboost import XGBClassifier
import pickle

df = pd.read_csv("RT_IOT2022.csv")

print(df.shape)



le = LabelEncoder()
df["attack_encoded"] = le.fit_transform(df["Attack_type"])

df = df.drop(["Attack_type"], axis=1)

df = pd.get_dummies(df, drop_first=True)

X = df.drop(["attack_encoded"], axis=1)
y = df["attack_encoded"]

feature_names = X.columns.tolist()
pickle.dump(feature_names, open("features.pkl", "wb"))
pickle.dump(le, open("label_encoder.pkl", "wb"))

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=43
)


model = XGBClassifier(
    n_estimators=200,
    learning_rate=0.1,
    max_depth=10,
    subsample=0.8,
    colsample_bytree=0.8,
    objective='multi:softmax',
    num_class=len(df["attack_encoded"].unique())
)

model.fit(X_train, y_train)


y_pred = model.predict(X_test)

print("Accuracy:", accuracy_score(y_test, y_pred))
print(classification_report(y_test, y_pred))
print(confusion_matrix(y_test, y_pred))


pickle.dump(model, open("xgb_model.pkl", "wb"))

print("\n✔ Model saved!")
print("✔ Features saved!")
print("✔ Label Encoder saved!")
