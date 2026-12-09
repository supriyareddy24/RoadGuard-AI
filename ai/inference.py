from pathlib import Path
from typing import Any

try:
    import cv2
except ImportError:
    cv2 = None

try:
    from ultralytics import YOLO
except ImportError:
    YOLO = None


AI_DIR = Path(__file__).resolve().parent
DEFAULT_WEIGHTS_PATH = AI_DIR / "weights" / "best.pt"
DEFAULT_CONFIDENCE_THRESHOLD = 0.25

# RoadGuard AI road-safety green (#36C98F) and dark navy (#0B1220) in BGR for OpenCV
BOX_COLOR_BGR = (143, 201, 54)
TEXT_COLOR_BGR = (32, 18, 11)


class ModelUnavailableError(RuntimeError):
    """Raised when YOLO dependencies or trained model weights are unavailable."""


def get_detector_status(weights_path: str | Path | None = None) -> dict[str, Any]:
    """Report whether Ultralytics, OpenCV, and trained best.pt weights are available."""
    resolved_weights = Path(weights_path) if weights_path else DEFAULT_WEIGHTS_PATH
    ultralytics_installed = YOLO is not None
    cv2_installed = cv2 is not None
    weights_exists = resolved_weights.is_file()

    reason = None
    if not ultralytics_installed:
        reason = "Ultralytics/PyTorch packages are not installed in the Python environment."
    elif not cv2_installed:
        reason = "OpenCV (cv2) is not installed in the Python environment."
    elif not weights_exists:
        reason = f"Trained YOLO model weights not found at {resolved_weights}."

    model_ready = ultralytics_installed and cv2_installed and weights_exists
    return {
        "ultralytics_installed": ultralytics_installed,
        "cv2_installed": cv2_installed,
        "weights_exists": weights_exists,
        "weights_path": str(resolved_weights),
        "model_ready": model_ready,
        "reason": reason,
    }


def _draw_detections(image_bgr, detections: list[dict[str, Any]]):
    """Draw bounding boxes and confidence labels on a copy of the BGR road image."""
    annotated = image_bgr.copy()
    height, width = annotated.shape[:2]
    scale_base = max(width, height)
    thickness = max(2, int(round(scale_base / 400)))
    font_scale = max(0.5, min(1.1, scale_base / 1200))
    font_thickness = max(1, thickness - 1)

    for det in detections:
        x1, y1, x2, y2 = det["bbox"]
        confidence = det["confidence"]
        label = f"{det['class_name']} {confidence * 100:.1f}%"

        cv2.rectangle(annotated, (x1, y1), (x2, y2), BOX_COLOR_BGR, thickness)

        (text_w, text_h), baseline = cv2.getTextSize(
            label, cv2.FONT_HERSHEY_SIMPLEX, font_scale, font_thickness
        )
        label_top = max(0, y1 - text_h - baseline - 8)
        label_bottom = label_top + text_h + baseline + 8
        label_right = min(width, x1 + text_w + 10)

        cv2.rectangle(
            annotated,
            (x1, label_top),
            (label_right, label_bottom),
            BOX_COLOR_BGR,
            -1,
        )
        cv2.putText(
            annotated,
            label,
            (x1 + 5, label_bottom - baseline - 4),
            cv2.FONT_HERSHEY_SIMPLEX,
            font_scale,
            TEXT_COLOR_BGR,
            font_thickness,
            cv2.LINE_AA,
        )

    return annotated


class PotholeDetector:
    """Lazy-loading wrapper around Ultralytics YOLO for real pothole detection."""

    def __init__(
        self,
        weights_path: str | Path | None = None,
        conf_threshold: float = DEFAULT_CONFIDENCE_THRESHOLD,
    ) -> None:
        self.weights_path = Path(weights_path) if weights_path else DEFAULT_WEIGHTS_PATH
        self.conf_threshold = float(conf_threshold)
        self._model = None

    def status(self) -> dict[str, Any]:
        info = get_detector_status(self.weights_path)
        info["model_loaded"] = self._model is not None or info["model_ready"]
        return info

    def load_model(self):
        """Load the trained YOLO model weights if dependencies and best.pt exist."""
        if self._model is not None:
            return self._model

        status = get_detector_status(self.weights_path)
        if not status["model_ready"]:
            raise ModelUnavailableError(status["reason"] or "YOLO model is unavailable.")

        self._model = YOLO(str(self.weights_path))
        return self._model

    def predict(
        self,
        image_path: str | Path,
        output_annotated_path: str | Path | None = None,
        conf_threshold: float | None = None,
    ) -> dict[str, Any]:
        """Run genuine YOLO pothole inference on an image and optionally save an annotated copy."""
        model = self.load_model()

        source_path = Path(image_path)
        if not source_path.is_file():
            raise FileNotFoundError(f"Input image not found: {source_path}")

        image_bgr = cv2.imread(str(source_path))
        if image_bgr is None:
            raise ValueError(f"OpenCV could not decode image: {source_path}")

        height, width = image_bgr.shape[:2]
        threshold = float(conf_threshold) if conf_threshold is not None else self.conf_threshold

        results = model.predict(source=str(source_path), conf=threshold, verbose=False)
        detections: list[dict[str, Any]] = []

        if results:
            result = results[0]
            names = getattr(result, "names", None) or getattr(model, "names", {}) or {}
            boxes = getattr(result, "boxes", None)

            if boxes is not None and len(boxes) > 0:
                xyxy_list = boxes.xyxy.tolist()
                conf_list = boxes.conf.tolist()
                cls_list = boxes.cls.tolist()

                for coords, conf_val, cls_val in zip(xyxy_list, conf_list, cls_list):
                    x1 = max(0, min(width, int(round(coords[0]))))
                    y1 = max(0, min(height, int(round(coords[1]))))
                    x2 = max(0, min(width, int(round(coords[2]))))
                    y2 = max(0, min(height, int(round(coords[3]))))
                    cls_id = int(cls_val)
                    class_name = str(names.get(cls_id, "pothole"))

                    detections.append(
                        {
                            "class_id": cls_id,
                            "class_name": class_name,
                            "confidence": round(float(conf_val), 4),
                            "bbox": [x1, y1, x2, y2],
                        }
                    )

        pothole_count = len(detections)
        average_confidence = (
            round(sum(item["confidence"] for item in detections) / pothole_count, 4)
            if pothole_count > 0
            else None
        )

        saved_annotated_path = None
        if output_annotated_path is not None:
            target_path = Path(output_annotated_path)
            target_path.parent.mkdir(parents=True, exist_ok=True)
            annotated_bgr = _draw_detections(image_bgr, detections)
            written = cv2.imwrite(str(target_path), annotated_bgr)
            if not written:
                raise IOError(f"Failed to write annotated image to {target_path}")
            saved_annotated_path = str(target_path)

        return {
            "pothole_count": pothole_count,
            "average_confidence": average_confidence,
            "detections": detections,
            "annotated_image_path": saved_annotated_path,
            "image_width": width,
            "image_height": height,
        }
