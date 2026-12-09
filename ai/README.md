# RoadGuard AI — YOLO Training & Inference Module

This folder contains the isolated computer-vision and model-training layer for **RoadGuard AI** (`AI-Powered Road Damage Detection and Monitoring System`).

## Structure

```text
ai/
├── colab/
│   └── RoadGuard_RDD2022_YOLO.ipynb   # Google Colab training & evaluation notebook (RDD2022, class D40)
├── weights/
│   └── .gitkeep                       # Place downloaded best.pt weights here after Colab training
├── inference.py                       # Standalone YOLO inference + OpenCV bounding-box renderer
├── .gitignore
└── README.md
```

## Storage & Safety Design

- **Dataset and training stay in Google Colab:** Do **not** download or extract the RDD2022 dataset on your local `C:` drive. All dataset conversion, splitting, training, and test evaluation run inside Google Colab (`/content/`).
- **Only `best.pt` is stored locally:** After training completes in Colab, download only `best.pt` and place it at `ai/weights/best.pt`.
- **No fabricated detections:** `ai/inference.py` gracefully checks whether `ultralytics`, `cv2`, and `ai/weights/best.pt` are available. If any are missing, it reports unavailable status instead of generating synthetic bounding boxes or fake confidence values.

## How to Open and Run the Training Notebook in Google Colab

1. Open [Google Colab](https://colab.research.google.com/).
2. Choose **File → Upload notebook** and select `ai/colab/RoadGuard_RDD2022_YOLO.ipynb`.
3. Enable GPU acceleration: **Runtime → Change runtime type → T4 GPU → Save**.
4. Run the cells sequentially from top to bottom:
   - Mount Google Drive (optional, recommended for saving checkpoints) or upload/download the RDD2022 archive into Colab `/content/`.
   - Parse Pascal VOC XML annotations and filter **only** the `D40` (pothole) class (`0` in YOLO format), excluding `D00`, `D10`, `D20`, and other damage classes.
   - Split images into **70% Train / 15% Validation / 15% Test** sets.
   - Fine-tune pretrained YOLO (`yolov8n.pt`) and evaluate **Precision**, **Recall**, **mAP50**, and **mAP50-95** on the held-out test set.
   - Download `best.pt` from Colab and place it at `RoadGuard-AI/ai/weights/best.pt`.
