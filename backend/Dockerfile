FROM python:3.12-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 OPENBLAS_NUM_THREADS=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY sql sql
COPY backend backend
COPY pipelines pipelines
COPY data/analytical data/analytical
CMD ["sh","-c","python -m pipelines.load && exec uvicorn backend.main:app --host 0.0.0.0 --port 8590"]
