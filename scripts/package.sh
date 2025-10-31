#!/bin/bash
set -e

# Dieses Skript packt die Anwendung für die Veröffentlichung.

# Setze die Umgebungsvariable für die Build-Konfiguration
export NODE_ENV=production

# Installiere Abhängigkeiten (production)
npm install --production

# Baue die Renderer- und Main-Teile
npm run build

# Verwende Electron Builder, um die Anwendung zu paketieren
npx electron-builder --config config/electron-builder.json

echo "Die Anwendung wurde erfolgreich gepackt."