const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseNameParts(fullName = '') {
  const cleaned = String(fullName || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return { firstName: '', lastName: '' };
  }
  const parts = cleaned.split(' ');
  return {
    firstName: parts[0] || '',
    lastName: parts.slice(1).join(' '),
  };
}

export function validateProfileForm({ firstName, lastName, email, phone }) {
  const errors = {};
  const f = String(firstName || '').trim();
  const l = String(lastName || '').trim();
  const em = String(email || '').trim();
  const ph = String(phone || '').trim();

  if (!f) errors.firstName = 'First name is required.';
  if (!l) errors.lastName = 'Last name is required.';
  if (!em) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_PATTERN.test(em)) {
    errors.email = 'Enter a valid email address.';
  }

  const digits = ph.replace(/\D/g, '');
  if (ph && (digits.length < 10 || digits.length > 15)) {
    errors.phone = 'Enter a valid 10 to 15 digit phone number.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    message: Object.values(errors)[0] || '',
  };
}

export function validateAddressForm({
  firstName,
  lastName,
  streetAddress,
  city,
  state,
  zipCode,
  phone,
}) {
  const errors = {};
  if (!String(firstName || '').trim()) errors.firstName = 'First name is required.';
  if (!String(lastName || '').trim()) errors.lastName = 'Last name is required.';
  if (!String(streetAddress || '').trim() || String(streetAddress).trim().length < 5) {
    errors.streetAddress = 'Enter a complete street address.';
  }
  if (!String(city || '').trim()) errors.city = 'City is required.';
  if (!String(state || '').trim()) errors.state = 'Select a state.';
  const zipDigits = String(zipCode || '').replace(/\D/g, '');
  if (zipDigits.length !== 6) errors.zipCode = 'Enter a 6-digit PIN/Postal code.';

  const phoneDigits = String(phone || '').replace(/\D/g, '');
  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    errors.phone = 'Enter a valid 10 to 15 digit contact number.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    message: Object.values(errors)[0] || '',
  };
}

export function validateCardForm(
  { nameOnCard, cardNumber, expiryDate, cvv },
  existingCount = 0
) {
  const errors = {};
  if (existingCount >= 2) {
    errors.limit = 'Maximum 2 payment methods saved. Remove one to add another.';
  }
  if (!String(nameOnCard || '').trim()) errors.nameOnCard = 'Cardholder name is required.';

  const digits = String(cardNumber || '').replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) {
    errors.cardNumber = 'Enter a valid 13 to 19 digit card number.';
  }

  const expiry = String(expiryDate || '').trim();
  const expMatch = expiry.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
  if (!expMatch) {
    errors.expiryDate = 'Use MM/YY format.';
  } else {
    const expMonth = Number(expMatch[1]);
    const expYear = 2000 + Number(expMatch[2]);
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    if (expYear < curYear || (expYear === curYear && expMonth < curMonth)) {
      errors.expiryDate = 'This card has expired.';
    }
  }

  const cvvDigits = String(cvv || '').replace(/\D/g, '');
  if (cvvDigits.length < 3 || cvvDigits.length > 4) {
    errors.cvv = 'Enter a 3 or 4 digit CVV.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    message: Object.values(errors)[0] || '',
  };
}

export function validatePasswordForm({ currentPassword, newPassword, confirmPassword }) {
  const errors = {};
  if (!String(currentPassword || '')) {
    errors.currentPassword = 'Enter your current password.';
  }
  if (!String(newPassword || '')) {
    errors.newPassword = 'Create a new password.';
  } else if (String(newPassword).length < 6) {
    errors.newPassword = 'New password must be at least 6 characters.';
  } else if (newPassword === currentPassword) {
    errors.newPassword = 'New password must differ from your current password.';
  }

  if (!String(confirmPassword || '')) {
    errors.confirmPassword = 'Confirm your new password.';
  } else if (newPassword !== confirmPassword) {
    errors.confirmPassword = 'New passwords do not match.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    message: Object.values(errors)[0] || '',
  };
}

export async function parseApiJson(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {
      message: response.ok
        ? 'Unexpected response from server.'
        : `Request failed with status ${response.status}`,
    };
  }
}
