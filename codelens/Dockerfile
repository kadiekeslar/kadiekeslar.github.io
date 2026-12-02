FROM node:24 AS frontend
WORKDIR /build
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.11-slim
WORKDIR /app/backend
COPY backend/ ./
RUN pip install --no-cache-dir . gunicorn
COPY --from=frontend /build/dist /app/frontend/dist
RUN useradd --create-home codelens && chown -R codelens:codelens /app
USER codelens
ENV PYTHONUNBUFFERED=1
CMD ["sh","-c","exec gunicorn --bind 0.0.0.0:${PORT:-10000} --workers 1 --threads 2 --timeout 110 production:app"]
