FROM python:3.12-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=2
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && rm -rf /var/lib/apt/lists/*
COPY requirements.lock .
RUN pip install --no-cache-dir -r requirements.lock && useradd --create-home insight && chown insight /app
COPY --chown=insight . .
USER insight
EXPOSE 8501
CMD ["streamlit","run","streamlit_app.py","--server.address=0.0.0.0","--server.headless=true"]
