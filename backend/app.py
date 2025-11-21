from flask import Flask, request, jsonify, send_from_directory
from werkzeug.utils import secure_filename
from flask_cors import CORS
from datetime import datetime
import os
from ultralytics import YOLO
import cv2
from PIL import Image
import numpy as np
from collections import defaultdict

# --- Updated relative path ---
MODEL_PATH = '../runs/detect/fruit_quality_v1/weights/best.pt'  # relative to backend/

app = Flask(__name__)
CORS(app)

app.config['UPLOAD_FOLDER'] = 'uploads/'
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Load the model
if not os.path.exists(MODEL_PATH):
    raise FileNotFoundError(f"Model file not found: {MODEL_PATH}")

try:
    model = YOLO(MODEL_PATH)
except Exception as e:
    raise RuntimeError(f"Failed to load model: {e}")

# Store results in memory
database = []

# --- Helpers ---
def get_fruit_and_condition(cls_name):
    cls_name = cls_name.strip().lower()
    if 'fresh apple' in cls_name:
        return 'Apple', 'Good'
    elif 'spoiled apple' in cls_name:
        return 'Apple', 'Bad'
    elif 'fresh banana' in cls_name:
        return 'Banana', 'Good'
    elif 'spoiled banana' in cls_name:
        return 'Banana', 'Bad'
    else:
        return cls_name.title(), 'Unknown'

def process_image(image_path):
    try:
        image = Image.open(image_path).convert('RGB')
    except Exception:
        raise ValueError("Invalid image file")

    img_np = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
    results = model(img_np)

    fruit_data = defaultdict(lambda: {'count': 0, 'condition': 'Unknown'})
    bad_found = False

    for result in results:
        names = result.names
        classes = result.boxes.cls.cpu().numpy().astype(int)

        for cls_id in classes:
            cls_name = names.get(cls_id, "unknown")
            fruit, condition = get_fruit_and_condition(cls_name)

            key = f"{fruit}_{condition}"
            fruit_data[key]['count'] += 1
            fruit_data[key]['condition'] = condition

            if condition == 'Bad':
                bad_found = True

    items = [{
        "name": key.split("_")[0],
        "count": data["count"],
        "condition": data["condition"]
    } for key, data in fruit_data.items()]

    return items, bad_found

# --- Routes ---
@app.route('/upload', methods=['POST'])
def upload_file():
    if 'file' not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "Empty filename"}), 400

    filename = secure_filename(file.filename)
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)

    # Automatically analyze the image right after upload
    try:
        items, alert = process_image(filepath)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    record = {
        "timestamp": timestamp,
        "filename": filename,
        "items": items,
        "alert": alert
    }
    database.append(record)

    return jsonify({
        **record,
        "message": "⚠️ Warning: Some fruits are in bad condition!" if alert else "✅ All fruits are good."
    })

@app.route('/results', methods=['GET'])
def get_results():
    return jsonify(database)

@app.route('/uploads/<filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

if __name__ == '__main__':
    app.run(debug=True)
