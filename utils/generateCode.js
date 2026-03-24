/**
 * Generate a secure 6-digit numeric code for attendance sessions
 * Uses cryptographic randomness (not Math.random) to prevent brute forcing
 */
const crypto = require('crypto');

const generateCode = () => {
  // Generate 3 random bytes (24 bits), then mod 999999 to get 0-999999
  // This gives us a 6-digit code (with leading zeros maintained)
  const randomBytes = crypto.randomBytes(3);
  const randomNum = randomBytes.readUIntBE(0, 3); // unsigned int from 3 bytes
  const code = randomNum % 1000000;

  // Pad to 6 digits
  return code.toString().padStart(6, '0');
};

module.exports = generateCode;
