#!/bin/bash

# TinypngGo - Docker Run Script
# This script provides an alternative way to run the app using volume mounts
# For standard deployment, use the Dockerfile instead

# Container configuration
CONTAINER_NAME="tinypnggo"
IMAGE="python:3.12-slim"
PORT=8009

# Get current directory
CURRENT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Stop and remove existing container
docker stop $CONTAINER_NAME >/dev/null 2>&1
docker rm $CONTAINER_NAME >/dev/null 2>&1

echo "Starting TinypngGo container..."

# Start container with volume mounts
docker run -d \
  --name $CONTAINER_NAME \
  --restart unless-stopped \
  -p $PORT:$PORT \
  -v "$CURRENT_DIR:/app" \
  -w /app \
  "$IMAGE" \
  bash -c "pip install -q -r requirements.txt && python -m uvicorn app.main:app --host 0.0.0.0 --port $PORT"

echo "Container '$CONTAINER_NAME' started successfully!"
echo "Access the application at: http://localhost:$PORT"
echo "View logs: docker logs -f $CONTAINER_NAME"
