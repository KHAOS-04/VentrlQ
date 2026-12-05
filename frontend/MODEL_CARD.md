# model_card.json: what the website expects

Put the notebook's export at `src/data/model_card.json`. The site validates it on load; if a field is missing or wrong, the affected sections show the exact problem instead of numbers. Types live in `src/types/modelCard.ts`. All numbers are shown exactly as given (metrics to 3 decimals).

```jsonc
{
  "selected_model": "string — must match one models[].name",
  "selection_reason": "two sentences based on validation results",
  "models": [
    {
      "name": "Logistic Regression",
      "is_baseline": true,
      "cv_f1_macro_mean": 0.0,          // stratified 5-fold CV, macro F1
      "cv_f1_macro_std": 0.0,
      "tuning": {                        // optional
        "method": "GridSearchCV",
        "params_searched": { "C": [0.01, 0.1, 1, 10] },
        "best_params": { "C": 1 }
      }
    }
  ],
  "validation": { "method": "Stratified 5-fold CV on the training set, then one held-out test evaluation", "n_splits": 5, "test_size": 0.2, "random_state": 42 },
  "test_metrics": {
    "accuracy": 0.0,
    "roc_auc": 0.0,
    "n_test": 0,
    "per_class": {
      "0": { "precision": 0.0, "recall": 0.0, "f1": 0.0, "support": 0 },
      "1": { "precision": 0.0, "recall": 0.0, "f1": 0.0, "support": 0 }
    },
    "macro": { "precision": 0.0, "recall": 0.0, "f1": 0.0 }
  },
  "confusion_matrix": [[0, 0], [0, 0]],   // [[TN, FP], [FN, TP]] — rows actual, columns predicted
  "roc_curve": { "fpr": [0, 1], "tpr": [0, 1] },
  "global_importance": [ { "feature": "ca", "mean_abs_shap": 0.0 } ],   // the 13 original feature names
  "dataset": { "n_records_raw": 303, "n_records_clean": 0, "n_train": 0, "n_test": 0 },
  "preprocessing": { "steps": ["SimpleImputer(most_frequent) on ca, thal", "OneHotEncoder on cp, restecg, slope, ca, thal", "StandardScaler on numeric features"], "missing_values": "one or two sentences" },
  "coverage": {                            // min/max of each numeric feature in the TRAINING data (soft warning only;
                                           // hard input limits are separate, see README "Input limits")
    "age": { "min": 0, "max": 0 }, "trestbps": { "min": 0, "max": 0 }, "chol": { "min": 0, "max": 0 },
    "thalach": { "min": 0, "max": 0 }, "oldpeak": { "min": 0, "max": 0 }
  },
  "samples": [                             // three records from the held-out test set
    { "id": 1, "label": 0, "values": { "age": 0, "sex": 1, "cp": 1, "trestbps": 0, "chol": 0, "fbs": 0, "restecg": 0, "thalach": 0, "exang": 0, "oldpeak": 0.0, "slope": 1, "ca": 0, "thal": 3 } }
  ]
}
```

Sample values must use the codes in briefer B.2.2 (cp 1–4, restecg 0–2, slope 1–3, ca 0–3, thal 3/6/7, binary 0/1).
