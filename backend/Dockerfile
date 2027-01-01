FROM python:3.12-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 OPENBLAS_NUM_THREADS=1
COPY . .
# Keep the serving image small. Training uses the full requirements file on the host.
RUN pip install --no-cache-dir -r backend/runtime.txt
CMD ["sh","-c","python -m pipelines.load && exec uvicorn backend.main:app --host 0.0.0.0 --port 8590"]
