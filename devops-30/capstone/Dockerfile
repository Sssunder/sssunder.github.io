FROM python:3.13-slim AS test
WORKDIR /code
COPY app.py test_app.py ./
RUN python -B test_app.py

FROM python:3.13-slim
WORKDIR /srv
COPY --from=test --chown=10001:10001 /code/app.py ./
USER 10001:10001
ENV HOST=0.0.0.0 PORT=8000 READY_FILE=/tmp/ready.flag
EXPOSE 8000
HEALTHCHECK --interval=5s --timeout=3s --retries=3 CMD ["python", "-c", "from urllib.request import urlopen; urlopen('http://127.0.0.1:8000/ready',timeout=2).close()"]
CMD ["python", "-B", "app.py"]
