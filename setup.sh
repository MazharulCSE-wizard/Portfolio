#!/bin/bash

# Portfolio Secure Setup Script
echo "🔒 Portfolio Secure Setup"
echo "========================="
echo ""

# Check if .env exists
if [ -f ".env" ]; then
    echo "⚠️  .env file already exists!"
    read -p "Do you want to overwrite it? (y/N): " overwrite
    if [ "$overwrite" != "y" ]; then
        echo "Setup cancelled."
        exit 1
    fi
fi

# Generate JWT Secret
echo "🔑 Generating JWT Secret..."
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")

# Create .env file
echo "📝 Creating .env file..."
cat > .env << EOF
# Server Configuration
PORT=3001
FRONTEND_URL=http://localhost:5173

# Security
JWT_SECRET=$JWT_SECRET
ADMIN_PASSWORD_HASH=temp-hash-run-generate-hash-script

# Production (uncomment when deploying)
# NODE_ENV=production
# FRONTEND_URL=https://yourdomain.com
EOF

# Create .env.local for Vite
echo "📝 Creating .env.local file..."
echo "VITE_API_URL=http://localhost:3001" > .env.local

echo ""
echo "✅ Setup complete!"
echo ""
echo "⚡ Next steps:"
echo "1. Run: npm run generate-hash"
echo "2. Copy the hash to .env file (replace 'temp-hash-run-generate-hash-script')"
echo "3. Run: npm run dev:all"
echo ""
echo "📚 See SECURE_SETUP.md for detailed instructions"

chmod +x setup.sh
