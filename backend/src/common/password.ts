// ACC-01 / ACC-08: at least 8 characters (max 64), with at least one letter
// and one digit.
// Changed by Mohamed Hesham: ACC-01
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;
export const PASSWORD_MESSAGE =
  "Password must be 8-64 characters and include at least one letter and one digit";
