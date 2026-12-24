#!/bin/sh
set -e

echo "=== React Dashboard Setup ==="
echo ""

echo "Cleaning old dependencies..."
rm -rf node_modules package-lock.json

echo ""
echo "Installing dependencies..."
npm install

echo ""
echo "=== Setup Complete! ==="
echo ""
echo "Starting dev server..."
echo "Open http://localhost:5173 in your browser"
echo ""

npm run dev -- --host
