// lib/crypto.js
// ⚠️  Somente importar em API Routes (server-side).
// Usa AES-256-CBC com IV aleatório por operação.
// CRYPTO_KEY deve ter 32+ caracteres aleatórios no .env.local

import CryptoJS from 'crypto-js';

function getKey() {
  const key = process.env.CRYPTO_KEY;
  if (!key || key.length < 32)
    throw new Error('CRYPTO_KEY inválida — use mínimo 32 caracteres aleatórios.');
  // Derivar chave de 256 bits via SHA-256 da key env
  return CryptoJS.SHA256(key);
}

/**
 * Criptografa CPF com AES-256-CBC + IV aleatório.
 * Formato output: IV_HEX:CIPHERTEXT_BASE64
 */
export function criptografarCPF(cpf) {
  const key = getKey();
  const iv = CryptoJS.lib.WordArray.random(16); // IV aleatório por operação
  const encrypted = CryptoJS.AES.encrypt(cpf, key, {
    iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });
  // Guardar IV junto com o ciphertext para descriptografar depois
  return iv.toString(CryptoJS.enc.Hex) + ':' + encrypted.toString();
}

/**
 * Descriptografa CPF.
 * Suporta o formato legado (sem IV) para migração gradual.
 */
export function descriptografarCPF(cpfCriptografado) {
  try {
    const key = getKey();

    if (cpfCriptografado.includes(':')) {
      // Novo formato: IV:CIPHERTEXT
      const [ivHex, ciphertext] = cpfCriptografado.split(':');
      const iv = CryptoJS.enc.Hex.parse(ivHex);
      const bytes = CryptoJS.AES.decrypt(ciphertext, key, {
        iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7,
      });
      return bytes.toString(CryptoJS.enc.Utf8);
    } else {
      // Formato legado (sem IV) — manter compatibilidade
      const bytes = CryptoJS.AES.decrypt(cpfCriptografado, key);
      return bytes.toString(CryptoJS.enc.Utf8);
    }
  } catch {
    return '';
  }
}
