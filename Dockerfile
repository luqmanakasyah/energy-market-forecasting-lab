FROM python:3.11-slim AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PORT=8080
WORKDIR /app
RUN addgroup --system app && adduser --system --ingroup app app
COPY pyproject.toml ./
COPY gridsight ./gridsight
COPY sql ./sql
RUN pip install --no-cache-dir .
COPY artifacts ./artifacts
USER app
EXPOSE 8080
CMD ["sh", "-c", "uvicorn gridsight.api:app --host 0.0.0.0 --port ${PORT}"]
