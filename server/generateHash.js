import bcrypt from 'bcryptjs';
import readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('🔐 Password Hash Generator');
console.log('═══════════════════════════\n');

rl.question('Enter your admin password: ', async (password) => {
  if (!password || password.length < 8) {
    console.error('❌ Password must be at least 8 characters long');
    rl.close();
    process.exit(1);
  }

  console.log('\n⏳ Generating secure hash...\n');

  try {
    // Generate salt and hash (10 rounds is secure and fast enough)
    const hash = await bcrypt.hash(password, 10);

    console.log('✅ Hash generated successfully!\n');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('Add this to your .env file:');
    console.log('═══════════════════════════════════════════════════════════\n');
    console.log(`ADMIN_PASSWORD_HASH=${hash}\n`);
    console.log('═══════════════════════════════════════════════════════════');
    console.log('\n⚠️  IMPORTANT:');
    console.log('1. Copy the hash above to your .env file');
    console.log('2. Never commit .env to git (it\'s in .gitignore)');
    console.log('3. Keep this password secure - write it down offline');
    console.log('4. Delete this terminal history after copying\n');

  } catch (error) {
    console.error('❌ Error generating hash:', error);
  }

  rl.close();
});
