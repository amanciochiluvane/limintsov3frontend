import parsePhoneNumber, { getCountryCallingCode, parsePhoneNumberFromString } from 'libphonenumber-js';

export const normalizePhoneNumber = (phone, defaultCountry = 'MZ') => {
  if (!phone) return null;

  let cleaned = phone.toString().trim();

  // Já tem código internacional
  if (cleaned.startsWith('+')) {
    try {
      const parsed = parsePhoneNumber(cleaned);
      if (parsed?.isValid()) {
        return parsed.formatInternational(); // ou parsed.number
      }
    } catch (e) {}
  }

  // Remove tudo que não é dígito
  const digitsOnly = cleaned.replace(/\D/g, '');

  // Tenta detectar país automaticamente (muito poderoso)
  let parsed = parsePhoneNumberFromString(digitsOnly);

  if (parsed?.isValid()) {
    return parsed.formatInternational();
  }

  // Fallback: tenta com país default
  try {
    parsed = parsePhoneNumberFromString(digitsOnly, defaultCountry);
    if (parsed?.isValid()) {
      return parsed.formatInternational();
    }
  } catch (e) {}

  // Último recurso: força o país default
  try {
    const countryCode = getCountryCallingCode(defaultCountry);
    const fullNumber = `+${countryCode}${digitsOnly}`;
    parsed = parsePhoneNumber(fullNumber);

    if (parsed?.isValid()) {
      return parsed.formatInternational();
    }
  } catch (e) {}

  // Se nada funcionar, retorna o original com aviso
  console.warn(`Não foi possível normalizar o número: ${phone}`);
  return `+${digitsOnly}`; // ou null
};

// Função para detectar país (útil para mostrar bandeira)
export const getPhoneCountry = (phone) => {
  try {
    const parsed = parsePhoneNumberFromString(phone);
    return parsed?.country || null;
  } catch {
    return null;
  }
};