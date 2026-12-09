# RoadGuard AI – Project Requirements

## 1. Project Overview
RoadGuard AI is an AI-powered road damage detection and monitoring web application. It identifies potholes from uploaded road images using computer vision and deep learning.

The initial focus is Kurnool, Andhra Pradesh, India.

## 2. Main Objectives
- Detect potholes from road images.
- Display bounding boxes around detected potholes.
- Show confidence scores for each detection.
- Maintain detection history.
- Allow users to submit road damage reports.
- Display road damage statistics and analytics.
- Provide a simple, responsive and professional interface.

## 3. Target Users
- Daily commuters
- Two-wheeler riders
- Pedestrians
- Delivery workers
- Local communities
- Road maintenance authorities

## 4. Technology Stack

Frontend:
- React.js
- Vite
- JavaScript
- Tailwind CSS
- React Router
- Recharts
- Lucide React

Backend:
- Python
- Flask
- Flask-CORS

AI and Machine Learning:
- YOLO object detection
- Ultralytics
- PyTorch
- OpenCV
- NumPy

Database:
- SQLite

Model Training:
- Google Colab
- RDD2022 road damage dataset

## 5. Main Application Modules

### A. Landing Page
- Project introduction
- Navigation bar
- Hero section
- Features
- How it works
- About section

### B. Dashboard
- Total images analyzed
- Total potholes detected
- Total road reports
- Average detection confidence
- Recent activity
- Charts and statistics

### C. Pothole Detection
- Upload JPG, JPEG and PNG images.
- Drag-and-drop image upload.
- Preview uploaded image.
- Validate image format and size.
- Send image to Flask backend.
- Run actual YOLO detection.
- Display annotated image with bounding boxes.
- Display pothole count and confidence scores.
- Allow downloading the annotated result.

### D. Detection History
- Save detection records in SQLite.
- Display uploaded image and annotated result.
- Show date, pothole count and confidence.
- Search and filter records.
- View and delete individual records.

### E. Road Reporting
- Road location or area
- Damage description
- Image upload
- Report date
- Report status: Pending, Under Review, Resolved

Reports are prototype records only. Do not claim they are automatically submitted to government authorities.

### F. Analytics
- Daily detection statistics
- Pothole detection trends
- Road report statistics
- Confidence distribution
- Charts using actual database records

### G. About Page
- Project purpose
- Problem statement
- Proposed solution
- Technologies used
- Future enhancements

## 6. AI Model Requirements
- Use the RDD2022 dataset.
- Identify the correct pothole class and annotations.
- Prepare the dataset in YOLO format.
- Split the dataset into training, validation and testing sets.
- Fine-tune a suitable pretrained YOLO model.
- Evaluate using precision, recall, mAP50 and mAP50-95.
- Save the trained model as best.pt.
- Use the trained model for actual image predictions.

Never display fake predictions or invented accuracy values. Clearly identify demo mode if a trained model is not available.

## 7. Backend API Requirements
- POST /api/detect
- GET /api/history
- GET /api/history/{id}
- DELETE /api/history/{id}
- GET /api/analytics
- POST /api/reports
- GET /api/reports

Include input validation, error handling, secure file handling and CORS configuration.

## 8. Design Requirements
Theme: Professional AI SaaS dashboard.

Colors:
- Dark Navy: #0B1220
- Secondary Navy: #111C2E
- Green: #36C98F
- White
- Neutral Grey

Fonts:
- Space Grotesk
- DM Sans

Design should include:
- Responsive layout
- Sidebar navigation
- Clean dashboard cards
- Consistent icons
- Rounded corners
- Subtle shadows
- Smooth transitions
- Clear typography
- Professional spacing

Avoid excessive gradients and unnecessary animations.

## 9. Development Rules
- Build the project in small, manageable stages.
- Keep frontend, backend and AI model separate.
- Use reusable React components.
- Maintain clean folder organization.
- Do not overwrite working code unnecessarily.
- Test every module before integration.
- Explain terminal commands before executing them.
- Do not claim a feature works until it has been tested.
- Do not invent model performance results.
- Use environment variables for configuration.
- Keep secrets and credentials out of source code.

## 10. Final Deliverables
- Complete React frontend
- Flask backend
- SQLite database
- Trained YOLO model
- Working pothole detection
- Detection history
- Road reporting
- Analytics dashboard
- Testing documentation
- Project README
- Final-year project report
- Architecture diagrams and flowcharts