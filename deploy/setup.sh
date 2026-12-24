#!/usr/bin/env bash
# Prepares a new Ubuntu 24.04 server. Safe to run again.
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v docker >/dev/null; then
  sudo apt-get update
  sudo apt-get install -y docker.io docker-compose-v2 docker-buildx
  sudo usermod -aG docker "$USER"
  echo "Docker is installed. Log out and in again, then run this script once more."
  exit 0
fi

# Building an image can need more memory than a small server has
if [ ! -f /swapfile ]; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile >/dev/null
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

if [ ! -f .env ]; then
  (umask 077 && cp .env.example .env)
fi
chmod 600 .env

# Fill only the secrets that are still empty, so running this again changes nothing
for name in SPLITPAY_DB_PASSWORD ACCESS_TOKEN_SECRET REFRESH_TOKEN_SECRET; do
  if grep -q "^$name=$" .env; then
    sed -i "s/^$name=$/$name=$(openssl rand -hex 32)/" .env
  fi
done

echo "Ready. Now edit deploy/.env and follow the README."
