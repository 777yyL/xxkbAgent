FROM python:3.13-slim
RUN apt-get update && apt-get install -y --no-install-recommends libreoffice-writer libreoffice-impress libreoffice-calc fonts-noto-cjk poppler-utils && rm -rf /var/lib/apt/lists/*
WORKDIR /srv
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && pip check
COPY alembic.ini .
COPY migrations migrations
COPY app app
COPY tests tests
CMD ["uvicorn","app.main:app","--host","0.0.0.0","--no-proxy-headers"]
