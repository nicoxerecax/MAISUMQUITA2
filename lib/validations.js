// lib/validations.js
// Funções de validação e sanitização reutilizáveis.
// Usadas tanto no servidor (API Routes) quanto no cliente.

/**
 * Sanitiza string contra XSS.
 */
export function sanitizar(texto) {
  if (typeof texto !== 'string') return '';
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .trim();
}

/**
 * Valida CPF com dígitos verificadores.
 */
export function validarCPF(cpf) {
  cpf = cpf.replace(/\D/g, '');
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  let soma = 0;
  for (let i = 0; i < 9; i++) soma += parseInt(cpf[i]) * (10 - i);
  let r = (soma * 10) % 11;
  if (r === 10 || r === 11) r = 0;
  if (r !== parseInt(cpf[9])) return false;
  soma = 0;
  for (let i = 0; i < 10; i++) soma += parseInt(cpf[i]) * (11 - i);
  r = (soma * 10) % 11;
  if (r === 10 || r === 11) r = 0;
  return r === parseInt(cpf[10]);
}

/**
 * Valida senha: mín. 8 chars, 1 maiúscula, 1 número, 1 especial.
 */
export function validarSenha(senha) {
  return /^(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*]).{8,}$/.test(senha);
}

/**
 * Valida formato de e-mail.
 */
export function validarEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Calcula score de força da senha (1=fraca, 2=média, 3=forte).
 */
export function forca(senha) {
  const score = [
    /[A-Z]/.test(senha),
    /[0-9]/.test(senha),
    /[!@#$%^&*]/.test(senha),
    senha.length >= 8,
  ].filter(Boolean).length;
  if (!senha) return 0;
  if (score <= 2) return 1; // fraca
  if (score === 3) return 2; // média
  return 3; // forte
}

/**
 * Converte string monetária pt-BR para float.
 * Ex.: "1.234,56" → 1234.56
 */
export function parseCurrency(str) {
  if (!str) return 0;
  return parseFloat(str.replace(/\./g, '').replace(',', '.')) || 0;
}
