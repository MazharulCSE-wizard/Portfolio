# Portfolio Secure Setup Script
Write-Host "🔒 Portfolio Secure Setup" -ForegroundColor Cyan
Write-Host "=========================" -ForegroundColor Cyan
Write-Host ""

# Check if .env exists
if (Test-Path ".env") {
    Write-Host "⚠️  .env file already exists!" -ForegroundColor Yellow
    $overwrite = Read-Host "Do you want to overwrite it? (y/N)"
    if ($overwrite -ne "y") {
        Write-Host "Setup cancelled." -ForegroundColor Red
        exit
    }
}

# Generate JWT Secret
Write-Host "🔑 Generating JWT Secret..." -ForegroundColor Green
$jwtSecret = node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Create .env file
Write-Host "📝 Creating .env file..." -ForegroundColor Green
$envContent = @"
# Server Configuration
PORT=3001
FRONTEND_URL=http://localhost:5173

# Security
JWT_SECRET=$jwtSecret
ADMIN_PASSWORD_HASH=temp-hash-run-generate-hash-script

# Production (uncomment when deploying)
# NODE_ENV=production
# FRONTEND_URL=https://yourdomain.com
"@

$envContent | Out-File -FilePath ".env" -Encoding utf8

# Create .env.local for Vite
Write-Host "📝 Creating .env.local file..." -ForegroundColor Green
$viteEnvContent = "VITE_API_URL=http://localhost:3001"
$viteEnvContent | Out-File -FilePath ".env.local" -Encoding utf8

Write-Host ""
Write-Host "✅ Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "⚡ Next steps:" -ForegroundColor Cyan
Write-Host "1. Run: npm run generate-hash" -ForegroundColor White
Write-Host "2. Copy the hash to .env file (replace 'temp-hash-run-generate-hash-script')" -ForegroundColor White
Write-Host "3. Run: npm run dev:all" -ForegroundColor White
Write-Host ""
Write-Host "📚 See SECURE_SETUP.md for detailed instructions" -ForegroundColor Yellow
