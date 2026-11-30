FROM python:3.11-slim
WORKDIR /voice
RUN pip install --no-cache-dir piper-tts==1.3.0
RUN python -m piper.download_voices en_US-lessac-medium hi_IN-priyamvada-medium
COPY server.py .
CMD ["python", "server.py"]
