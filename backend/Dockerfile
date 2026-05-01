# Use a light Python image
FROM python:3.10-slim

WORKDIR /app

# Copy dependency list
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy entire project into the container
COPY . .

# Port for Hugging Face (default 7860)
EXPOSE 7860

# Command to run Flask via Gunicorn
CMD ["gunicorn", "--bind", "0.0.0.0:7860", "app:app", "--workers", "2", "--timeout", "120"]
